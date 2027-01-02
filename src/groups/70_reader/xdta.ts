import {
    type BasicSoundBank,
    GeneratorTypes as G,
    ModulatorSource
} from "spessasynth_core";
import { type BankBuilder, mod } from "../../framework/bank_builder";
import { sevenBitX } from "../../framework/spec_math";
import { defineTest, type Group } from "../../framework/types";
import {
    EXTENDED_FLAG,
    INST_SIZE,
    NAME_SIZE,
    PHDR_SIZE,
    readCurves,
    setDword,
    SHDR_SIZE,
    withoutLastRecord,
    writeCurves,
    XMOD_SIZE
} from "../../framework/records";
import {
    curved,
    editMods,
    pitchPreset,
    plain,
    readerGroup,
    statementTest,
    viaCC11
} from "./common";

const CON_09 = statementTest({
    id: "CON-09",
    rejected: true,
    title: "No xdta",
    section: "5.5",
    description: "The bank has no `xdta` list.",
    pass: "The bank is rejected: an SFe file without `xdta` is not valid. There is no reference render.",
    // The bank is rejected, so the statement only builds it and its pitch never plays
    statements: [
        {
            label: "a constant modulator",
            cents: plain(190).cents,
            build: (b) => pitchPreset(b, "plain", [plain(190).modulator])
        }
    ]
});

/**
 * The CON-10 test, shared by two banks whose `xdta` is unsound in two ways.
 */
function unsoundTest(part: string, what: string) {
    return statementTest({
        id: "CON-10",
        rejected: true,
        title: `A structurally unsound xdta (${part})`,
        section: "5.5",
        description: `The \`xdta\` list ${what}, so it is structurally unsound.`,
        pass: "The bank is rejected: an SFe file with a structurally unsound `xdta` is not valid. There is no reference render.",
        // The bank is rejected, so the statement only builds it and its pitch never plays
        statements: [
            {
                label: "a custom curve modulator",
                cents: (440 * 4096) / 16_384,
                build: (b) =>
                    pitchPreset(b, "curve", [curved(b, 4096, 440).modulator])
            }
        ]
    });
}

/**
 * The CON-11 test, played by three banks whose `xdta` `imod` can't be matched in three ways.
 */
const conElevenTest = (part: string, what: string) =>
    statementTest({
        id: "CON-11",
        title: `Extended records that can't be matched at one level (${part})`,
        section: "5.5.1",
        description: `The \`imod\` of \`xdta\` ${what}, and its \`pmod\` is intact. Two zones each with a custom curve modulator and a constant one, and a preset whose preset zone has a custom curve modulator of 230 cents.`,
        pass: "Both custom curve modulators of the instrument zones are ignored, also the first, whose record is still there: the records of `imod` can't be matched. The one of the preset zone acts.",
        statements: [
            {
                label: "an instrument custom curve modulator",
                cents: plain(220).cents,
                build: (b) =>
                    pitchPreset(b, "instrument curve", [
                        curved(b, 4096, 1240).modulator,
                        plain(220).modulator
                    ])
            },
            {
                label: "another instrument custom curve modulator",
                cents: plain(225).cents,
                build: (b) =>
                    pitchPreset(b, "instrument curve 2", [
                        curved(b, 12_288, 1245).modulator,
                        plain(225).modulator
                    ])
            },
            {
                label: "a preset custom curve modulator",
                cents: plain(230).cents + 230,
                build: (b) =>
                    pitchPreset(
                        b,
                        "preset curve",
                        [plain(230).modulator],
                        [curved(b, 8192, 460).modulator]
                    )
            }
        ]
    });

/**
 * The amounts of the CON-12 modulators the patch changes, each followed in its zone by a normal custom curve
 * modulator.
 */
const CON_12_AMOUNTS = {
    reserved: 1250,
    flagOnly: 360,
    curveNoFlag: 1280,
    transform: 1300,
    amountIndex: 1320,
    supersede: 1000
};

/**
 * The amount of the CON-12 default modulator, CC 16 through a linear custom curve. The zone modulator identical to
 * it has the amount `CON_12_AMOUNTS.supersede`.
 */
const DEFAULT_AMOUNT = 600;

/**
 * A new CC 16 source through the linear curve of the CON-12 `DMOD`. CC 16 is 0 unless a statement sets it, so the
 * default modulator only acts on that statement.
 */
function supersedeSource(bank: BasicSoundBank) {
    const curve = bank.customCurves.find((c) => c.name === "CC 16");
    if (!curve) throw new Error("CON-12: the CC 16 curve of DMOD is missing");
    return new ModulatorSource(16, curve, true, false, false);
}

/**
 * The DMOD of CON-12: CC 16 through a linear custom curve to `fineTune`.
 */
function supersedeDefaults(bank: BasicSoundBank, b: BankBuilder) {
    b.curve(
        [
            [0, 0],
            [16_384, 16_384]
        ],
        "CC 16"
    );
    bank.defaultModulators = [
        mod(
            supersedeSource(bank),
            new ModulatorSource(),
            G.fineTune,
            DEFAULT_AMOUNT
        )
    ];
}

const CON_12 = statementTest({
    id: "CON-12",
    title: "Extended records that are taken but not used",
    section: "5.5.1, 7.4",
    description:
        "Six zones. In the first five, a modulator that has something wrong with its extended record is followed by a normal custom curve modulator with a curve of its own: a record with a non-zero reserved byte, a modulator with the flag and no custom curve (its record is zeros), a custom curve modulator without the flag (and without a record), a custom curve modulator with the transform 0x8001, and a custom curve modulator whose record also gives a curve index for its amount source, which is not of type 4. `DMOD` holds one modulator, CC 16 through a linear custom curve to `fineTune` with 600. The sixth zone has a modulator identical to it, with 1000, whose record has a non-zero reserved byte, and plays with CC 16 at 127.",
    pass: "The first four are ignored, and the fifth acts with its own curve. Every following modulator gets its own curve: each flagged modulator takes its record, also when it is ignored. The sixth zone plays the 600 of the default modulator: its ignored zone modulator supersedes nothing.",
    statements: [
        {
            label: "a non-zero reserved byte",
            cents: (1260 * 12_288) / 16_384,
            build: (b) =>
                pitchPreset(b, "reserved", [
                    curved(b, 4096, CON_12_AMOUNTS.reserved).modulator,
                    curved(b, 12_288, 1260).modulator
                ])
        },
        {
            label: "the flag without a custom curve",
            cents: (1270 * 8192) / 16_384,
            build: (b) =>
                pitchPreset(b, "flag only", [
                    viaCC11(CON_12_AMOUNTS.flagOnly).modulator,
                    curved(b, 8192, 1270).modulator
                ])
        },
        {
            label: "a custom curve without the flag",
            cents: (1290 * 12_288) / 16_384,
            build: (b) =>
                pitchPreset(b, "curve without flag", [
                    curved(b, 4096, CON_12_AMOUNTS.curveNoFlag).modulator,
                    curved(b, 12_288, 1290).modulator
                ])
        },
        {
            label: "the transform 0x8001",
            cents: (1310 * 4096) / 16_384,
            build: (b) =>
                pitchPreset(b, "transform 1", [
                    curved(b, 8192, CON_12_AMOUNTS.transform).modulator,
                    curved(b, 4096, 1310).modulator
                ])
        },
        {
            label: "a curve index for an amount source of another type",
            cents:
                (CON_12_AMOUNTS.amountIndex * 8192) / 16_384 +
                (1330 * 12_288) / 16_384,
            build: (b) =>
                pitchPreset(b, "amount index", [
                    curved(b, 8192, CON_12_AMOUNTS.amountIndex).modulator,
                    curved(b, 12_288, 1330).modulator
                ])
        },
        {
            label: "a default modulator, and an ignored zone modulator identical to it",
            cents: (DEFAULT_AMOUNT * sevenBitX(127)) / 16_384,
            cc: [16, 127],
            build: (b) =>
                pitchPreset(b, "supersede", [
                    mod(
                        supersedeSource(b.bank),
                        new ModulatorSource(),
                        G.fineTune,
                        CON_12_AMOUNTS.supersede
                    )
                ])
        }
    ]
});

/**
 * The names of CON-20: one that continues in `xdta`, and a short one whose `xdta` half the patch fills.
 */
const LONG_NAME = "CON-20 a preset name of 32 chars";
const SHORT_NAME = "CON-20 short";
const XDTA_GARBAGE = "not part of the name";

/**
 * The index of the record whose name field holds the text, in `phdr`, `inst` or `shdr`.
 */
function findName(data: Uint8Array, size: number, name: string) {
    for (let i = 0; i < data.length / size; i++) {
        const field = data.subarray(i * size, i * size + NAME_SIZE);
        const end = field.indexOf(0);
        const text = String.fromCodePoint(
            ...(end === -1 ? field : field.subarray(0, end))
        );
        if (text === name) return i;
    }
    throw new Error(`No record is named "${name}"`);
}

const CON_20 = defineTest({
    id: "CON-20",
    title: "Names continued in xdta",
    section: "5.5",
    description: `Two presets of the \`sine\`. One is named "${LONG_NAME}": its first 20 bytes fill the \`pdta\` name and the rest is in \`xdta\`. The other is named "${SHORT_NAME}", which ends with a zero byte in \`pdta\`, and its \`xdta\` name field holds "${XDTA_GARBAGE}" anyway. Both play 440 Hz.`,
    pass: `The preset list shows "${LONG_NAME}" and "${SHORT_NAME}": the \`xdta\` half is appended only when the \`pdta\` half fills all 20 bytes with no zero byte. A reader that always appends it shows "${SHORT_NAME}${XDTA_GARBAGE}", and one that ignores \`xdta\` shows "${LONG_NAME.slice(0, 20)}".`,
    length: 2,
    bank: (b) => [
        b.preset({ name: LONG_NAME, zones: [{ sample: b.sample("sine") }] }),
        b.preset({ name: SHORT_NAME, zones: [{ sample: b.sample("sine") }] })
    ],
    midi: (m, presets) => m.steps(presets)
});

/**
 * The names of CON-34. The bank is written with the placeholder, and the patch puts the UTF-8 bytes of the name into
 * both halves. The first name has a character that is divided between them, since its bytes are 20 to 22.
 */
const SPLIT_NAME = "CON-34 Grand piano ♪ für Flöte";
const FULL_NAME = "CON-34 forty bytes, no zero after it: é";
const UTF8_NAMES: {
    chunk: "phdr" | "inst" | "shdr";
    size: number;
    placeholder: string;
    name: string;
}[] = [
    {
        chunk: "phdr",
        size: PHDR_SIZE,
        placeholder: "CON-34 split",
        name: SPLIT_NAME
    },
    {
        chunk: "phdr",
        size: PHDR_SIZE,
        placeholder: "CON-34 full",
        name: FULL_NAME
    },
    {
        chunk: "inst",
        size: INST_SIZE,
        placeholder: "CON-34 inst",
        name: "Instrument für Flöte ♪"
    },
    {
        chunk: "shdr",
        size: SHDR_SIZE,
        placeholder: "sine",
        name: "Ton für Flöte, 440 Hz ♪"
    }
];
const UTF8_CURVE = "Kurve für Flöte ♪";

/**
 * A preset name with a Latin-1 "ö", which is not valid UTF-8, and what a reader shows for it.
 */
const INVALID_PLACEHOLDER = "CON-34 invalid";
const INVALID_NAME = "CON-34 Fl\u00F6te";
const INVALID_SHOWN = "CON-34 Fl\uFFFDte";

const CON_34 = defineTest({
    id: "CON-34",
    title: "UTF-8 names",
    section: "5.4, 5.5, 5.6",
    description: `Three presets of the \`sine\`, which all play 440 Hz. The first is named "${SPLIT_NAME}". The three bytes of its "♪" are divided between \`pdta\` and \`xdta\`. The second is named "${FULL_NAME}", which fills all 40 bytes, so no zero byte follows it. In the third, the "ö" of "Flöte" is the single byte 0xF6, which is not valid UTF-8. An instrument is named "${UTF8_NAMES[2].name}", the sample "${UTF8_NAMES[3].name}" and a curve that no modulator uses "${UTF8_CURVE}".`,
    pass: `The first two presets, the instrument, the sample and the curve have the names above. The third preset is shown as "${INVALID_SHOWN}" (should), and the bank still loads. A reader that decodes the two halves separately shows wrong characters in place of the "♪" of the first preset. A reader that reads every byte as one character shows wrong characters in all names but the third. One that shows "${INVALID_NAME}" reads that name as Latin-1, which section 9.2 recommends only for SoundFont 2 files.`,
    length: 3,
    bank: (b) => {
        b.curve(
            [
                [0, 0],
                [16_384, 16_384]
            ],
            "CON-34 curve"
        );
        const inst = b.instrument("CON-34 inst", [
            { sample: b.sample("sine") }
        ]);
        return ["CON-34 split", "CON-34 full", INVALID_PLACEHOLDER].map(
            (name) => b.preset({ name, zones: inst })
        );
    },
    midi: (m, presets) => m.steps(presets)
});

/**
 * The `xdta` list and its extended modulator records.
 */
export const XDTA_GROUPS: Group[] = [
    readerGroup({
        number: 95,
        slug: "xdta-names",
        title: "Names continued in xdta",
        sections: "5.5",
        intro: "A bank with a preset name continued in `xdta`, and a short one whose `xdta` name field is not empty.",
        test: CON_20,
        patch: (riff) => {
            const pdta = riff.find("LIST:pdta/phdr").data;
            const xdta = riff.find("LIST:INFO/LIST:xdta/phdr");
            const data = new Uint8Array(xdta.data);
            const index = findName(pdta, PHDR_SIZE, SHORT_NAME);
            const bytes = [...XDTA_GARBAGE].map((c) => c.codePointAt(0) ?? 0);
            data.set(bytes.slice(0, NAME_SIZE), index * PHDR_SIZE);
            xdta.setData(data);
        },
        checkLoaded: (bank) => {
            const names = bank.presets.map((p) => p.name);
            const problems = new Array<string>();
            for (const name of [LONG_NAME, SHORT_NAME])
                if (!names.includes(name))
                    problems.push(
                        `CON-20: no preset named "${name}" (${names.join(", ")})`
                    );
            return problems;
        }
    }),
    readerGroup({
        number: 100,
        slug: "names-utf8",
        title: "UTF-8 names",
        sections: "5.4 to 5.6",
        intro: "A bank whose presets, instrument, sample and curve have names with characters outside ASCII.",
        test: CON_34,
        patch: (riff) => {
            const setName = (
                chunk: string,
                size: number,
                placeholder: string,
                bytes: Uint8Array
            ) => {
                const main = riff.find(`LIST:pdta/${chunk}`);
                const extended = riff.find(`LIST:INFO/LIST:xdta/${chunk}`);
                const offset = findName(main.data, size, placeholder) * size;
                for (const [i, half] of [main, extended].entries()) {
                    const field = new Uint8Array(NAME_SIZE);
                    field.set(
                        bytes.subarray(i * NAME_SIZE, (i + 1) * NAME_SIZE)
                    );
                    const data = new Uint8Array(half.data);
                    data.set(field, offset);
                    half.setData(data);
                }
            };
            for (const n of UTF8_NAMES)
                setName(
                    n.chunk,
                    n.size,
                    n.placeholder,
                    new TextEncoder().encode(n.name)
                );
            setName(
                "phdr",
                PHDR_SIZE,
                INVALID_PLACEHOLDER,
                Uint8Array.from(INVALID_NAME, (c) => c.codePointAt(0)!)
            );
            const curv = riff.find("LIST:INFO/CURV");
            const { curves } = readCurves(curv.data);
            curves[0].name = UTF8_CURVE;
            curv.setData(writeCurves(curves));
        },
        checkLoaded: (bank) => {
            const loaded = {
                phdr: bank.presets,
                inst: bank.instruments,
                shdr: bank.samples,
                curve: bank.customCurves
            };
            return [
                ...UTF8_NAMES,
                { chunk: "phdr" as const, name: INVALID_SHOWN },
                { chunk: "curve" as const, name: UTF8_CURVE }
            ]
                .filter((n) => loaded[n.chunk].every((e) => e.name !== n.name))
                .map((n) => `CON-34: no ${n.chunk} record named "${n.name}"`);
        }
    }),
    readerGroup({
        number: 81,
        slug: "xdta-missing",
        title: "No xdta",
        sections: "5.5",
        intro: "A bank without the `xdta` list.",
        test: CON_09,
        expect: "reject",
        patch: (riff) => riff.find("LIST:INFO/LIST:xdta").remove()
    }),
    readerGroup({
        number: 82,
        slug: "xdta-unsound",
        title: "An xdta without its pgen",
        sections: "5.5",
        intro: "A bank whose `xdta` list has no `pgen`.",
        test: unsoundTest("a sub-chunk missing", "has no `pgen` sub-chunk"),
        expect: "reject",
        patch: (riff) => {
            riff.find("LIST:INFO/LIST:xdta/pgen").remove();
        }
    }),
    readerGroup({
        number: 83,
        slug: "xdta-size",
        title: "An xdta with an ibag of another size",
        sections: "5.5",
        intro: "A bank whose `xdta` list has an `ibag` one record longer than the one of `pdta`.",
        test: unsoundTest(
            "an ibag of another size",
            "has an `ibag` one record longer than the `ibag` of `pdta`"
        ),
        expect: "reject",
        patch: (riff) => {
            const ibag = riff.find("LIST:INFO/LIST:xdta/ibag");
            ibag.setData(new Uint8Array([...ibag.data, 0, 0, 0, 0]));
        }
    }),
    readerGroup({
        number: 84,
        slug: "xrec-count",
        title: "Too few extended records",
        sections: "5.5.1",
        intro: "A bank whose `xdta` `imod` holds one record too few.",
        test: conElevenTest(
            "one too few",
            "holds one record too few (the last is missing)"
        ),
        patch: (riff) => {
            // The last record before the terminal one goes
            const imod = riff.find("LIST:INFO/LIST:xdta/imod");
            imod.setData(withoutLastRecord(imod.data, XMOD_SIZE));
        }
    }),
    readerGroup({
        number: 92,
        slug: "xrec-many",
        title: "One extended record too many",
        sections: "5.5.1",
        intro: "A bank whose `xdta` `imod` holds one record too many.",
        test: conElevenTest(
            "one too many",
            "holds one record of zeros too many, before the terminal one"
        ),
        patch: (riff) => {
            const imod = riff.find("LIST:INFO/LIST:xdta/imod");
            imod.setData(
                new Uint8Array([...new Uint8Array(XMOD_SIZE), ...imod.data])
            );
        }
    }),
    readerGroup({
        number: 93,
        slug: "xrec-size",
        title: "Extended records of a size that isn't a multiple of 16",
        sections: "5.5.1",
        intro: "A bank whose `xdta` `imod` is 5 bytes longer than its records.",
        test: conElevenTest(
            "not a multiple of 16",
            "is 5 bytes longer than its records, so its size is not a multiple of 16"
        ),
        patch: (riff) => {
            const imod = riff.find("LIST:INFO/LIST:xdta/imod");
            imod.setData(new Uint8Array([...imod.data, 0, 0, 0, 0, 0]));
        }
    }),
    readerGroup({
        number: 85,
        slug: "xrec",
        title: "Extended records that are taken but not used",
        sections: "5.5.1, 7.4",
        intro: "A bank with extended records that a reader must take and not use. Its `DMOD` holds one modulator, CC 16 through a linear custom curve to `fineTune`.",
        test: CON_12,
        dmod: supersedeDefaults,
        patch: (riff) =>
            editMods(riff, "imod", (find) => {
                const a = CON_12_AMOUNTS;
                find(a.reserved).extended![8] = 1;
                find(a.supersede).extended![8] = 1;
                find(a.flagOnly).record.transform |= EXTENDED_FLAG;
                const noFlag = find(a.curveNoFlag);
                noFlag.record.transform &= ~EXTENDED_FLAG;
                noFlag.extended = undefined;
                find(a.transform).record.transform = EXTENDED_FLAG | 1;
                setDword(find(a.amountIndex).extended!, 4, 1);
            })
    })
];
