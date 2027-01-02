import {
    EXTENDED_FLAG,
    GEN_SIZE,
    INST_SIZE,
    MOD_SIZE,
    PHDR_SIZE,
    readMods,
    SHDR_SIZE,
    XMOD_SIZE
} from "./records";
import type { BasicSoundBank } from "spessasynth_core";
import { fourCC, type RIFFChunk, RIFFFile } from "./patch";
import { loadBank } from "./render";

const PDTA_ORDER = [
    "phdr",
    "pbag",
    "pmod",
    "pgen",
    "inst",
    "ibag",
    "imod",
    "igen",
    "shdr"
];
const RECORD_SIZES: Record<string, number> = {
    phdr: PHDR_SIZE,
    pbag: 4,
    pmod: MOD_SIZE,
    pgen: GEN_SIZE,
    inst: INST_SIZE,
    ibag: 4,
    imod: MOD_SIZE,
    igen: GEN_SIZE,
    shdr: SHDR_SIZE
};

function view(data: Uint8Array) {
    return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

/**
 * Checks a list of modulator records: whole records, a terminal record of zeros, and the extended flag on every
 * modulator with a custom curve (spec sections 5.5.1 and 7.3).
 */
function checkModulators(name: string, records: Uint8Array, errors: string[]) {
    if (records.length % MOD_SIZE !== 0 || records.length === 0) {
        errors.push(
            `${name} is ${records.length} bytes, not whole records with a terminal record`
        );
        return;
    }
    if (records.subarray(-10).some((b) => b !== 0))
        errors.push(`${name} has no terminal record`);
    // Without the terminal record
    for (const [i, m] of readMods(records).slice(0, -1).entries())
        if (
            (m.source >> 10 === 4 || m.amountSource >> 10 === 4) &&
            !(m.transform & EXTENDED_FLAG)
        )
            errors.push(
                `${name} modulator ${i} uses a custom curve without the extended flag`
            );
}

/**
 * Checks extended records against their modulators: 16 bytes each, one per flagged modulator, curve indices 0
 * where the source is not a custom curve, reserved bytes 0 and a terminal record of zeros (spec section 5.5.1).
 */
function checkRecords(
    name: string,
    records: Uint8Array,
    modRecords: Uint8Array,
    curveCount: number,
    errors: string[]
) {
    if (records.length % XMOD_SIZE !== 0) {
        errors.push(`${name} is ${records.length} bytes, not a multiple of 16`);
        return;
    }
    const flagged = readMods(modRecords)
        .slice(0, -1)
        .filter((m) => m.transform & EXTENDED_FLAG);
    if (records.length / XMOD_SIZE !== flagged.length + 1) {
        errors.push(
            `${name} holds ${records.length / XMOD_SIZE} records, expected ${flagged.length + 1}`
        );
        return;
    }
    const v = view(records);
    for (const [i, m] of flagged.entries()) {
        const o = i * XMOD_SIZE;
        for (const [field, source, offset] of [
            ["source", m.source, 0],
            ["amount source", m.amountSource, 4]
        ] as const) {
            const index = v.getUint32(o + offset, true);
            if (source >> 10 === 4 && index >= curveCount)
                errors.push(
                    `${name} record ${i} names the ${field} curve ${index}, past the last curve`
                );
            if (source >> 10 !== 4 && index !== 0)
                errors.push(
                    `${name} record ${i} has a ${field} curve index without a custom curve`
                );
        }
        if (records.subarray(o + 8, o + XMOD_SIZE).some((b) => b !== 0))
            errors.push(`${name} record ${i} has a non-zero reserved byte`);
    }
    if (records.subarray(-16).some((b) => b !== 0))
        errors.push(`${name} has no terminal record`);
}

/**
 * The CURV rules of spec section 5.4. Returns the number of curves.
 */
function checkCurves(curv: RIFFChunk, errors: string[]) {
    const v = view(curv.data);
    if (curv.data.length < 4) {
        errors.push("CURV is shorter than its curve count");
        return 0;
    }
    const count = v.getUint32(0, true);
    let o = 4;
    for (let i = 0; i < count; i++) {
        if (o + 42 > curv.data.length) {
            errors.push(`CURV ends inside curve ${i}`);
            return i;
        }
        const points = v.getUint16(o + 40, true);
        if (o + 42 + 4 * points > curv.data.length) {
            errors.push(`CURV ends inside the points of curve ${i}`);
            return i;
        }
        o += 42;
        if (points < 2) errors.push(`Curve ${i} has ${points} points`);
        let lastX = 0;
        for (let p = 0; p < points; p++, o += 4) {
            const x = v.getUint16(o, true);
            const y = v.getUint16(o + 2, true);
            if (x > 16_384 || y > 16_384)
                errors.push(`Curve ${i} point ${p} is outside 0 to 16384`);
            if (x < lastX) errors.push(`Curve ${i} point ${p} goes back in x`);
            lastX = x;
        }
    }
    if (o !== curv.data.length)
        errors.push(`CURV has ${curv.data.length - o} bytes after its curves`);
    return count;
}

/**
 * Checks that a record of xdta only uses the fields the spec gives to it (names after 20 bytes, the top 16 bits
 * of indices, the top 32 bits of sample addresses and the length of a sample), given as byte ranges that may be
 * non-zero.
 */
function checkUnusedFields(
    name: string,
    data: Uint8Array,
    size: number,
    used: [number, number][],
    errors: string[]
) {
    for (let o = 0; o < data.length; o += size)
        for (let b = 0; b < size; b++)
            if (
                data[o + b] !== 0 &&
                !used.some(([from, to]) => b >= from && b < to)
            ) {
                errors.push(
                    `xdta ${name} record ${o / size} has a non-zero byte at ${b}, a field xdta does not use`
                );
                return;
            }
}

const TEXT_IDS = [
    "isng",
    "INAM",
    "ICRD",
    "IENG",
    "IPRD",
    "ICOP",
    "ICMT",
    "ISFT"
];

/**
 * The text sub-chunks of INFO: UTF-8 that ends with one or two zero bytes and has an even size (spec section 5.6).
 * Returns their texts.
 */
function checkTexts(riff: RIFFFile, errors: string[]) {
    const texts = new Map<string, string>();
    for (const id of TEXT_IDS) {
        const data = riff.tryFind(`LIST:INFO/${id}`)?.data;
        if (!data) continue;
        // A reader stops at the first zero byte, so anything after it is lost
        const zero = data.indexOf(0);
        const length = zero === -1 ? data.length : zero;
        const zeros = data.length - length;
        if (data.subarray(length).some((b) => b !== 0))
            errors.push(`${id} has a zero byte inside its text`);
        else if (data.length % 2 !== 0 || zeros < 1 || zeros > 2)
            errors.push(
                `${id} is ${data.length} bytes and ends with ${zeros} zeros`
            );
        try {
            const decoder = new TextDecoder("utf-8", { fatal: true });
            texts.set(id, decoder.decode(data.subarray(0, length)));
        } catch {
            errors.push(`${id} is not valid UTF-8`);
        }
    }
    return texts;
}

/**
 * A WAV container: one channel in a format of spec section 6.3, as format tag and bits, and the rate of the sample
 * header. Returns the number of sample data points in its `data` chunk. Like a reader, it walks the chunks up to
 * `dwEnd`, cuts a chunk that runs past `dwEnd` there and ignores the size of the `RIFF` chunk.
 */
function checkWAV(
    index: number,
    bytes: Uint8Array,
    rate: number,
    errors: string[]
) {
    if (bytes.length < 12 || fourCC(bytes, 8) !== "WAVE") {
        errors.push(`Sample ${index} is a RIFF file, but not a WAV file`);
        return;
    }
    const v = view(bytes);
    let fmt: DataView | undefined;
    let dataSize: number | undefined;
    let o = 12;
    while (o + 8 <= bytes.length) {
        const id = fourCC(bytes, o);
        // A chunk that runs past `dwEnd` ends there, as a reader reads it
        const size = Math.min(v.getUint32(o + 4, true), bytes.length - o - 8);
        // The first of each is the one a reader uses
        if (id === "fmt " && !fmt)
            fmt = view(bytes.subarray(o + 8, o + 8 + size));
        if (id === "data" && dataSize === undefined) dataSize = size;
        o += 8 + size + (size % 2);
    }
    if (!fmt || dataSize === undefined) {
        errors.push(
            `The WAV file of sample ${index} has no fmt or no data chunk`
        );
        return;
    }
    const tag = fmt.byteLength >= 16 ? fmt.getUint16(0, true) : 0;
    if (fmt.byteLength < (tag === 0xff_fe ? 26 : 16)) {
        errors.push(`The fmt chunk of sample ${index} is too short`);
        return;
    }
    const bits = fmt.getUint16(14, true);
    const channels = fmt.getUint16(2, true);
    const format = `${tag === 0xff_fe ? fmt.getUint16(24, true) : tag} ${bits}`;
    if (!["1 8", "1 16", "1 24", "3 32"].includes(format))
        errors.push(`Sample ${index} has the WAV format ${format}`);
    if (channels !== 1) errors.push(`Sample ${index} has ${channels} channels`);
    const own = fmt.getUint32(4, true);
    if (rate !== 0 && own !== rate)
        errors.push(
            `Sample ${index} has ${own} Hz in its fmt chunk, not the ${rate} Hz of its sample header`
        );
    return Math.floor(dataSize / Math.max(1, (channels * bits) / 8));
}

/**
 * An Ogg Vorbis container: one Vorbis stream of one channel, not chained or multiplexed, with the rate of the sample
 * header (spec section 6.3). Returns the granule position of its last page, which is the number of sample data
 * points it holds.
 */
function checkOgg(
    index: number,
    bytes: Uint8Array,
    rate: number,
    errors: string[]
) {
    const v = view(bytes);
    const name = `The Ogg stream of sample ${index}`;
    let o = 0;
    let granule = -1n;
    let serial: number | undefined;
    let first = true;
    while (o < bytes.length) {
        if (o + 27 > bytes.length || fourCC(bytes, o) !== "OggS") {
            errors.push(`${name} has no page at byte ${o}`);
            return;
        }
        const segments = bytes[o + 26];
        const body = o + 27 + segments;
        const size = bytes
            .subarray(o + 27, body)
            .reduce((sum, lacing) => sum + lacing, 0);
        if (body + size > bytes.length) {
            errors.push(`${name} is cut off`);
            return;
        }
        const flags = bytes[o + 5];
        const end = body + size;
        // Bit 1 begins a logical stream and bit 2 ends one, so they belong to the first and the last page only
        const last = end === bytes.length;
        if (first && !(flags & 0x02))
            errors.push(`${name} does not begin a logical stream`);
        if (!first && flags & 0x02)
            errors.push(`${name} begins a second logical stream at byte ${o}`);
        if (last && !(flags & 0x04))
            errors.push(`${name} does not end its logical stream`);
        if (!last && flags & 0x04)
            errors.push(`${name} ends its logical stream early, at byte ${o}`);
        if (serial !== undefined && v.getUint32(o + 14, true) !== serial)
            errors.push(`${name} has a second serial number at byte ${o}`);
        serial = v.getUint32(o + 14, true);
        if (first) {
            // The identification header: type 1, "vorbis", the version, the number of channels and the rate
            const own = v.getUint32(body + 12, true);
            if (bytes[body] !== 1 || fourCC(bytes, body + 1) !== "vorb")
                errors.push(`${name} is not Vorbis`);
            else if (bytes[body + 11] !== 1)
                errors.push(`${name} has ${bytes[body + 11]} channels`);
            else if (rate !== 0 && own !== rate)
                errors.push(
                    `${name} has ${own} Hz, not the ${rate} Hz of its sample header`
                );
        }
        granule = v.getBigInt64(o + 6, true);
        first = false;
        o = end;
    }
    if (granule < 0n) {
        errors.push(`${name} has no granule position on its last page`);
        return;
    }
    return Number(granule);
}

/**
 * Names as a reader gives them back: at most 40 bytes of UTF-8, cut between two characters, without trailing spaces.
 */
function names(list: readonly { name: string }[]) {
    return list.map((item) => {
        const buffer = new Uint8Array(40);
        // It only writes whole characters
        const { written } = new TextEncoder().encodeInto(item.name, buffer);
        return new TextDecoder().decode(buffer.subarray(0, written)).trimEnd();
    });
}

/**
 * The rules for writers, on a bank that core wrote. Returns the problems found.
 */
export function checkWrittenBank(bytes: Uint8Array, source: BasicSoundBank) {
    const errors = new Array<string>();
    const riff = RIFFFile.parse(bytes);
    if (riff.root.listType !== "SFe4")
        errors.push(`The form type is ${riff.root.listType}, not SFe4`);
    for (const path of ["LIST:INFO/irom", "LIST:INFO/iver", "LIST:sdta/sm24"])
        if (riff.tryFind(path)) errors.push(`${path} must not be written`);

    const ifil = view(riff.find("LIST:INFO/ifil").data);
    if (ifil.getUint16(0, true) !== 4 || ifil.getUint16(2, true) !== 0)
        errors.push(
            `ifil is ${ifil.getUint16(0, true)}.${ifil.getUint16(2, true)}, not 4.0`
        );
    const texts = checkTexts(riff, errors);
    const isng = texts.get("isng");
    if (isng !== "SFe 4") errors.push(`isng is "${isng}", not "SFe 4"`);
    const date = texts.get("ICRD");
    if (
        date !== undefined &&
        !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/.test(date)
    )
        errors.push(`ICRD is "${date}", not a date of section 5.6`);
    if (texts.get("ICMT") !== source.soundBankInfo.comment)
        errors.push(`ICMT is "${texts.get("ICMT")}"`);

    const curv = riff.tryFind("LIST:INFO/CURV");
    const curveCount = curv ? checkCurves(curv, errors) : 0;

    const dmod = riff.tryFind("LIST:INFO/DMOD");
    const xmod = riff.tryFind("LIST:INFO/XMOD");
    if (dmod) {
        // A DMOD of zero bytes would be allowed, but core writes a terminal record and should keep doing so
        checkModulators("DMOD", dmod.data, errors);
        const flagged = readMods(dmod.data)
            .slice(0, -1)
            .some((m) => m.transform & EXTENDED_FLAG);
        if (xmod)
            checkRecords("XMOD", xmod.data, dmod.data, curveCount, errors);
        else if (flagged)
            errors.push(
                "DMOD has modulators with the extended flag and XMOD is missing"
            );
    } else errors.push("DMOD is missing");

    for (const id of PDTA_ORDER) {
        const chunk = riff.find(`LIST:pdta/${id}`);
        if (chunk.data.length % RECORD_SIZES[id] !== 0)
            errors.push(
                `pdta ${id} is ${chunk.data.length} bytes, not whole records`
            );
    }
    checkModulators("pmod", riff.find("LIST:pdta/pmod").data, errors);
    checkModulators("imod", riff.find("LIST:pdta/imod").data, errors);

    const xdta = riff.tryFind("LIST:INFO/LIST:xdta");
    if (xdta) {
        const ids = xdta.children.map((c) => c.id);
        if (ids.join(" ") !== PDTA_ORDER.join(" "))
            errors.push(`xdta holds ${ids.join(" ")}`);
        const part = (id: string) =>
            xdta.children.find((c) => c.id === id)?.data;
        for (const id of ["phdr", "pbag", "inst", "ibag", "shdr"]) {
            const ext = part(id);
            const base = riff.find(`LIST:pdta/${id}`);
            if (ext && ext.length !== base.data.length)
                errors.push(
                    `xdta ${id} is ${ext.length} bytes, pdta ${id} is ${base.data.length}`
                );
        }
        for (const id of ["pgen", "igen"]) {
            const ext = part(id);
            if (
                ext &&
                (ext.length !== RECORD_SIZES[id] || ext.some((b) => b !== 0))
            )
                errors.push(`xdta ${id} is not only a terminal record`);
        }
        for (const id of ["pmod", "imod"]) {
            const ext = part(id);
            if (ext)
                checkRecords(
                    `xdta ${id}`,
                    ext,
                    riff.find(`LIST:pdta/${id}`).data,
                    curveCount,
                    errors
                );
        }
        // Names, the top 16 bits of the indices, the top 32 bits of the sample addresses and the length
        const used: Record<string, [number, number][]> = {
            phdr: [
                [0, 20],
                [24, 26]
            ],
            pbag: [[0, 4]],
            inst: [[0, 22]],
            ibag: [[0, 4]],
            shdr: [
                [0, 20],
                [20, 28],
                [36, 40],
                [42, 44]
            ]
        };
        for (const [id, ranges] of Object.entries(used)) {
            const ext = part(id);
            if (ext)
                checkUnusedFields(id, ext, RECORD_SIZES[id], ranges, errors);
        }
        const terminal = part("shdr")?.subarray(-RECORD_SIZES.shdr);
        if (terminal?.some((b) => b !== 0))
            errors.push("The terminal record of xdta shdr is not all zero");
    } else errors.push("xdta is missing");

    const phdr = view(riff.find("LIST:pdta/phdr").data);
    for (let o = 0; o < phdr.byteLength; o += PHDR_SIZE)
        if (phdr.getUint16(o + 22, true) & 0x80_00)
            errors.push(
                `Preset header ${o / PHDR_SIZE} has bit 15 of wBank set`
            );

    const shdr = view(riff.find("LIST:pdta/shdr").data);
    const smpl = riff.find("LIST:sdta/smpl").data;
    const ext = riff.tryFind("LIST:INFO/LIST:xdta/shdr")?.data;
    const top = ext?.length === shdr.byteLength ? view(ext) : undefined;
    for (let o = 0; o + SHDR_SIZE < shdr.byteLength; o += SHDR_SIZE) {
        if (shdr.getUint16(o + 44, true) & 0x80_10)
            errors.push(
                `Sample ${o / SHDR_SIZE} has bit 4 or 15 of its type set`
            );
        const start = shdr.getUint32(o + 20, true);
        const end = shdr.getUint32(o + 24, true);
        // The top 32 bits are in xdta, and the test banks are far below 4 GB
        if (top?.getUint32(o + 20, true) || top?.getUint32(o + 24, true))
            errors.push(`Sample ${o / SHDR_SIZE} has an address above 4 GB`);
        if (end <= start || end > smpl.length) {
            errors.push(
                `The container of sample ${o / SHDR_SIZE} is not in smpl`
            );
            continue;
        }
        const container = smpl.subarray(start, end);
        const id = fourCC(container, 0);
        // Spec section 6.3 recommends the same rate in the container. A rate of 0 plays as silence, so it has no match.
        const rate = shdr.getUint32(o + 36, true);
        const points =
            id === "RIFF"
                ? checkWAV(o / SHDR_SIZE, container, rate, errors)
                : id === "OggS"
                  ? checkOgg(o / SHDR_SIZE, container, rate, errors)
                  : undefined;
        if (id !== "RIFF" && id !== "OggS")
            errors.push(`Sample ${o / SHDR_SIZE} is not in a container`);
        const length = top?.getUint32(o + 36, true);
        const given = source.samples[o / SHDR_SIZE]?.sampleLength;
        if (length !== undefined && length !== given)
            errors.push(
                `Sample ${o / SHDR_SIZE} has the length ${length}, but it was given ${given} points`
            );
        if (length !== undefined && points !== undefined && length > points)
            errors.push(
                `Sample ${o / SHDR_SIZE} has the length ${length}, but its container holds ${points} points`
            );
        // The suite encodes each Vorbis stream from the whole sample.
        // Thus a stream that starts at granule position 0 ends at the length.
        if (id === "OggS" && points !== undefined && points !== given)
            errors.push(
                `The Ogg stream of sample ${o / SHDR_SIZE} ends at granule position ${points}, not at the ${given} points it was encoded from`
            );
        if (end % 2 !== 0 && end === smpl.length)
            errors.push(
                `The container of sample ${o / SHDR_SIZE} has no pad byte after it`
            );
        else if (end % 2 !== 0 && smpl[end] !== 0)
            errors.push(`The pad byte after sample ${o / SHDR_SIZE} is not 0`);
        if (start % 2 !== 0)
            errors.push(
                `The container of sample ${o / SHDR_SIZE} is at an odd byte`
            );
    }

    // Names of up to 40 bytes must come back whole. Readers trim trailing spaces, so they don't count.
    const loaded = loadBank(bytes);
    if (loaded.soundBankInfo.comment !== source.soundBankInfo.comment)
        errors.push("The comment did not come back");
    const pairs: [string, string[], string[]][] = [
        ["preset", names(source.presets), names(loaded.presets)],
        ["instrument", names(source.instruments), names(loaded.instruments)],
        ["sample", names(source.samples), names(loaded.samples)],
        ["curve", names(source.customCurves), names(loaded.customCurves)]
    ];
    for (const [kind, written, read] of pairs) {
        const missing = written.filter((n) => !read.includes(n));
        if (missing.length > 0)
            errors.push(
                `These ${kind} names did not come back: ${missing.join(", ")}`
            );
    }
    return errors;
}
