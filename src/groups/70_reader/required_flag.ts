import { GeneratorTypes as G } from "spessasynth_core";
import { patchGen, setVersion } from "../../framework/records";
import { defineTest, type Group } from "../../framework/types";
import { checkSteps, moveBehindTerminal, readerGroup } from "./common";

/**
 * The required flag of a generator, which is no part of its number (spec section 7.1).
 */
const REQUIRED_FLAG = 0x80_00;

/**
 * A generator number that version 4.0 doesn't define.
 */
const UNKNOWN = 200;

/**
 * The CON-35 cases in play order. The bank writes a placeholder `fineTune` with a unique amount, and the patch turns it
 * into the generator of the case. `after` moves it behind `instrument` or `sampleID`.
 */
const CASES: {
    label: string;
    chunk: "pgen" | "igen";
    global?: boolean;
    placeholder: number;
    operator: number;
    value: number;
    after?: boolean;
    /**
     * Adds a second zone without the generator, which must still play. The first is then an octave up.
     */
    second?: boolean;
    /**
     * Adds the same generator without the flag behind this one.
     */
    repeated?: boolean;
    /**
     * The pitch of the step, or nothing if the zone is ignored.
     */
    cents?: number;
}[] = [
    {
        label: "0x80C8 in an instrument zone",
        chunk: "igen",
        placeholder: 3,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1
    },
    {
        label: "0x80C8 in a preset zone",
        chunk: "pgen",
        placeholder: 5,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1
    },
    {
        label: "0x80C8 in the global instrument zone",
        chunk: "igen",
        global: true,
        placeholder: 7,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1
    },
    {
        label: "0x80C8 in the global preset zone",
        chunk: "pgen",
        global: true,
        placeholder: 11,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1
    },
    {
        label: "0x8034 (`fineTune` with bit 15) in an instrument zone",
        chunk: "igen",
        placeholder: 13,
        operator: REQUIRED_FLAG | G.fineTune,
        value: 700,
        cents: 700
    },
    {
        label: "0x800E (`unused1` of SoundFont 2 with bit 15) in an instrument zone",
        chunk: "igen",
        placeholder: 41,
        operator: REQUIRED_FLAG | 14,
        value: 1
    },
    {
        label: "0x80C8 and then 200 in one instrument zone",
        chunk: "igen",
        placeholder: 43,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1,
        repeated: true
    },
    {
        label: "0x80C8 in the first of two instrument zones",
        chunk: "igen",
        placeholder: 17,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1,
        second: true,
        cents: 0
    },
    {
        label: "0x80C8 in the first of two preset zones",
        chunk: "pgen",
        placeholder: 19,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1,
        second: true,
        cents: 0
    },
    {
        label: "0x80C8 after `sampleID` in an instrument zone",
        chunk: "igen",
        placeholder: 23,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1,
        after: true,
        cents: 0
    },
    {
        label: "0x80C8 after `instrument` in a preset zone",
        chunk: "pgen",
        placeholder: 29,
        operator: REQUIRED_FLAG | UNKNOWN,
        value: 1,
        after: true,
        cents: 0
    },
    {
        label: "200 (without bit 15) in an instrument zone",
        chunk: "igen",
        placeholder: 31,
        operator: UNKNOWN,
        value: 1,
        cents: 0
    },
    {
        label: "200 (without bit 15) in a preset zone",
        chunk: "pgen",
        placeholder: 37,
        operator: UNKNOWN,
        value: 1,
        cents: 0
    }
];

const CON_35 = defineTest({
    id: "CON-35",
    title: "Generators with the required flag",
    section: "7.1, 7.1.1, 5.1",
    description: `\`ifil\` is 4.1. The reference tone, then a preset of the \`sine\` for each of these generators: ${CASES.map((c) => c.label).join(", ")}. Bit 15 is the required flag, and 0x80C8 is the unknown generator 200 with it. Where there are two zones, the first is an octave up.`,
    pass: `${CASES.map((c) => `${c.label}: ${c.cents === undefined ? "silent" : c.cents === 0 ? "plays 440 Hz" : `plays ${c.cents} cents up`}`).join(". ")}. An unknown generator with bit 15 makes the reader ignore its zone, and all zones of the instrument or preset if it is in the global zone. Without bit 15, and after \`instrument\` or \`sampleID\`, only the generator is ignored. The flag has no effect on a generator that the reader knows, so 0x8034 is a \`fineTune\` of 700 cents.`,
    length: CASES.length + 1,
    bank: (b) => [
        b.reference(),
        ...CASES.map((c) => {
            const name = `CON-35 ${c.placeholder}`;
            const sine = b.sample("sine");
            const first = {
                [G.fineTune]: c.placeholder,
                ...(c.second && { [G.coarseTune]: 12 }),
                ...(c.repeated && { [G.scaleTuning]: c.placeholder })
            };
            const local = c.global ? {} : first;
            const inst = b.instrument(name, [
                { sample: sine, generators: c.chunk === "igen" ? local : {} },
                ...(c.second && c.chunk === "igen" ? [{ sample: sine }] : [])
            ]);
            if (c.global && c.chunk === "igen")
                inst.globalZone.setGenerator(G.fineTune, c.placeholder);
            const preset = b.preset({
                name,
                zones: inst,
                presetGenerators: c.chunk === "pgen" ? local : undefined,
                extraPresetZones:
                    c.second && c.chunk === "pgen"
                        ? [{ zones: [{ sample: sine }] }]
                        : undefined
            });
            if (c.global && c.chunk === "pgen")
                b.bank.presets
                    .at(-1)!
                    .globalZone.setGenerator(G.fineTune, c.placeholder);
            return preset;
        })
    ],
    midi: (m, presets) => m.steps(presets, { length: 0.6 }),
    verify: (r) =>
        checkSteps(
            r,
            CASES.map((c) => ({
                label: c.label,
                cents: c.cents
            }))
        )
});

/**
 * The group of the required flag.
 */
export const REQUIRED_FLAG_GROUPS: Group[] = [
    readerGroup({
        number: 101,
        slug: "required-flag",
        title: "Generators with the required flag",
        sections: "7.1, 7.1.1, 5.1",
        intro: "A bank of version 4.1 whose zones hold generators that version 4.0 doesn't define, most of them with the required flag, and a `fineTune` with the flag.",
        test: CON_35,
        patch: (riff) => {
            setVersion(riff, 4, 1);
            for (const c of CASES) {
                // Comes after the fineTune in the file
                if (c.repeated)
                    patchGen(
                        riff.find(`LIST:pdta/${c.chunk}`),
                        G.scaleTuning,
                        c.placeholder,
                        (record) => {
                            record.operator = UNKNOWN;
                            record.amount = c.value;
                        }
                    );
                patchGen(
                    riff.find(`LIST:pdta/${c.chunk}`),
                    G.fineTune,
                    c.placeholder,
                    (record, index, records) => {
                        record.operator = c.operator;
                        record.amount = c.value;
                        if (c.after) moveBehindTerminal(records, index);
                    }
                );
            }
        }
    })
];
