import type { RIFFFile } from "./patch";
import { NAME_SIZE, SHDR_SIZE } from "./records";

/**
 * The WAV formats of spec section 6.3, which a test can write.
 */
export type WAVFormat = "u8" | "s16" | "s24" | "f32";

const FORMATS: Record<WAVFormat, { tag: number; bits: number }> = {
    u8: { tag: 1, bits: 8 },
    s16: { tag: 1, bits: 16 },
    s24: { tag: 1, bits: 24 },
    f32: { tag: 3, bits: 32 }
};

/**
 * The end of a `SubFormat` GUID, after the two bytes of the format tag.
 */
const SUB_FORMAT = [
    0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x80, 0x00, 0x00, 0xaa, 0x00, 0x38,
    0x9b, 0x71
];

/**
 * A chunk with its pad byte. The header can give another size than the real one.
 */
function chunk(id: string, data: Uint8Array, size = data.length) {
    const out = new Uint8Array(8 + data.length + (data.length % 2));
    out.set(new TextEncoder().encode(id));
    new DataView(out.buffer).setUint32(4, size, true);
    out.set(data, 8);
    return out;
}

/**
 * Writes one value of -1 to 1 in the format.
 */
function writePoint(
    view: DataView,
    offset: number,
    format: WAVFormat,
    value: number
) {
    if (format === "f32") {
        view.setFloat32(offset, value, true);
        return;
    }
    const full = 2 ** (FORMATS[format].bits - 1);
    const v = Math.max(-full, Math.min(full - 1, Math.round(value * full)));
    switch (format) {
        case "u8": {
            view.setUint8(offset, v + 128);
            break;
        }
        case "s16": {
            view.setInt16(offset, v, true);
            break;
        }
        case "s24": {
            view.setUint8(offset, v & 0xff);
            view.setInt16(offset + 1, v >> 8, true);
            break;
        }
    }
}

/**
 * A WAV file of one or more channels.
 */
export function wavFile(
    channels: Float32Array[],
    sampleRate: number,
    format: WAVFormat,
    options: {
        extensible?: boolean;
        /**
         * Chunks written before `data`.
         */
        before?: { id: string; data: Uint8Array }[];
        /**
         * The size the `data` and `RIFF` headers give, when it is not the real one.
         */
        headerSize?: number;
    } = {}
) {
    const { tag, bits } = FORMATS[format];
    const frame = (channels.length * bits) / 8;
    const float = format === "f32";
    // A float file has the size of an extension (0) after the 16 bytes, and a `fact` chunk with its length
    const fmt = new Uint8Array(options.extensible ? 40 : float ? 18 : 16);
    const f = new DataView(fmt.buffer);
    f.setUint16(0, options.extensible ? 0xff_fe : tag, true);
    f.setUint16(2, channels.length, true);
    f.setUint32(4, sampleRate, true);
    f.setUint32(8, sampleRate * frame, true);
    f.setUint16(12, frame, true);
    f.setUint16(14, bits, true);
    if (options.extensible) {
        // The size of the extension, the valid bits and the speakers (none named)
        f.setUint16(16, 22, true);
        f.setUint16(18, bits, true);
        f.setUint16(24, tag, true);
        fmt.set(SUB_FORMAT, 26);
    }

    const data = new Uint8Array(channels[0].length * frame);
    const view = new DataView(data.buffer);
    for (const [c, points] of channels.entries())
        for (const [i, value] of points.entries())
            writePoint(view, i * frame + (c * bits) / 8, format, value);

    const fact = new Uint8Array(4);
    new DataView(fact.buffer).setUint32(0, channels[0].length, true);
    const body = [
        new TextEncoder().encode("WAVE"),
        chunk("fmt ", fmt),
        ...(float ? [chunk("fact", fact)] : []),
        ...(options.before ?? []).map((b) => chunk(b.id, b.data)),
        chunk("data", data, options.headerSize)
    ];
    const bytes = new Uint8Array(body.reduce((a, b) => a + b.length, 0));
    let offset = 0;
    for (const part of body) {
        bytes.set(part, offset);
        offset += part.length;
    }
    return chunk("RIFF", bytes, options.headerSize);
}

/**
 * Changes fields of one sample header. `startTop` and `endTop` are the top 32 bits of the addresses and `length` is the
 * length of the sample, all in `xdta`.
 */
export function setSampleHeader(
    riff: RIFFFile,
    sample: string,
    fields: {
        start?: number;
        end?: number;
        sampleRate?: number;
        /**
         * The `sfSampleType`, with any bits.
         */
        type?: number;
        startTop?: number;
        endTop?: number;
        length?: number;
    }
) {
    const shdr = riff.find("LIST:pdta/shdr").data;
    // Samples are found by their name of up to 20 characters
    let record = 0;
    while (
        record < shdr.length &&
        new TextDecoder()
            .decode(shdr.subarray(record, record + NAME_SIZE))
            .replace(/\0.*$/, "") !== sample
    )
        record += SHDR_SIZE;
    if (record >= shdr.length)
        throw new Error(`No sample header is named "${sample}"`);
    const set = (data: Uint8Array, offset: number, value?: number) => {
        if (value === undefined) return;
        new DataView(data.buffer, data.byteOffset).setUint32(
            record + offset,
            value,
            true
        );
    };
    set(shdr, 20, fields.start);
    set(shdr, 24, fields.end);
    set(shdr, 36, fields.sampleRate);
    if (fields.type !== undefined)
        new DataView(shdr.buffer, shdr.byteOffset).setUint16(
            record + 44,
            fields.type,
            true
        );
    if (
        fields.startTop !== undefined ||
        fields.endTop !== undefined ||
        fields.length !== undefined
    ) {
        const xdta = riff.find("LIST:INFO/LIST:xdta/shdr").data;
        set(xdta, 20, fields.startTop);
        set(xdta, 24, fields.endTop);
        set(xdta, 36, fields.length);
    }
}

/**
 * Adds a container to the end of `smpl`, at an even offset unless `odd` is set, and points the sample at it. The length
 * of the sample stays as core wrote it. Returns the place of the container, so another sample header can share it.
 */
export function replaceContainer(
    riff: RIFFFile,
    sample: string,
    container: Uint8Array,
    odd = false
) {
    const smpl = riff.find("LIST:sdta/smpl");
    const start = smpl.data.length + (smpl.data.length % 2) + (odd ? 1 : 0);
    const end = start + container.length;
    const data = new Uint8Array(end + (end % 2));
    data.set(smpl.data);
    data.set(container, start);
    smpl.setData(data);
    setSampleHeader(riff, sample, { start, end });
    return { start, end };
}
