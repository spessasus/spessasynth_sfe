import { GeneratorTypes as G } from "spessasynth_core";
import { envelopeDb } from "../../framework/measure";
import { hzToAbsoluteCents } from "../../framework/spec_math";
import { defineTest, type Group } from "../../framework/types";
import { readerGroup } from "./common";

/**
 * The CON-17 pairs: a stored value outside the enumeration, and the default it must play as.
 */
const ENUM_PAIRS: {
    label: string;
    generator:
        | typeof G.filterType
        | typeof G.modLfoWaveform
        | typeof G.ignoreNoteOff
        | typeof G.sampleModes;
    stored: number;
    base: Record<number, number>;
    /**
     * The note length. The `sampleModes` pair plays longer than its sample, so a loop would show.
     */
    length: number;
}[] = [
    {
        label: "filterType 9",
        length: 0.6,
        generator: G.filterType,
        stored: 9,
        base: { [G.initialFilterFc]: 5700, [G.initialFilterQ]: 200 }
    },
    {
        label: "modLfoWaveform 7",
        length: 0.6,
        generator: G.modLfoWaveform,
        stored: 7,
        base: {
            [G.freqModLFO]: hzToAbsoluteCents(2),
            [G.modLfoToAmplitude]: 500
        }
    },
    {
        label: "ignoreNoteOff 5",
        length: 0.6,
        generator: G.ignoreNoteOff,
        stored: 5,
        base: { [G.decayVolEnv]: 1200, [G.sustainVolEnv]: 1000 }
    },
    {
        label: "sampleModes 0x8001",
        length: 1.5,
        generator: G.sampleModes,
        // 0x8001 as the signed WORD it is stored in
        stored: 0x80_01 - 0x1_00_00,
        base: {}
    }
];

const CON_17 = defineTest({
    id: "CON-17",
    title: "Stored enumerations outside their values",
    section: "7.1",
    description:
        "Pairs of notes, each a stored value outside an enumeration next to the default: `filterType` 9 next to 0 (the `sine` an octave above a cutoff of 220 Hz with `initialFilterQ` 200, where each of the five types gives another level), `modLfoWaveform` 7 next to 0 (a tremolo at 2 Hz), `ignoreNoteOff` 5 next to 0 (a note that would decay over 2 s), and `sampleModes` 0x8001 next to 0 (the `sine` of 1.1 s played once, in notes of 1.5 s). The other notes last 0.6 s.",
    pass: "The two notes of each pair are the same: a stored value outside the defined values is the default. So the first pair is the lowpass, the second a triangle, the third ends at its note off and the fourth plays its sample once and is silent after 1.1 s.",
    length: ENUM_PAIRS.length * 4,
    bank: (b) =>
        ENUM_PAIRS.map((pair) =>
            [pair.stored, 0].map((value) =>
                b.preset({
                    name: `CON-17 ${pair.label} ${value}`,
                    zones: [
                        {
                            sample: b.sample("sine"),
                            generators: pair.base,
                            rawGenerators: { [pair.generator]: value }
                        }
                    ]
                })
            )
        ),
    midi: (m, pairs) =>
        pairs.map((pair, i) =>
            m.steps(pair, {
                start: i * 4,
                spacing: 2,
                length: ENUM_PAIRS[i].length
            })
        ),
    verify: (r, _pairs, times) => {
        for (const [i, pair] of ENUM_PAIRS.entries()) {
            const [a, b] = times[i].map((t) =>
                envelopeDb(r.at(t, t + 1.95), 2 / 440)
            );
            let worst = 0;
            for (let k = 0; k < Math.min(a.length, b.length); k++)
                if (a[k] > -80 || b[k] > -80)
                    worst = Math.max(worst, Math.abs(a[k] - b[k]));
            r.near(
                `${pair.label}: the pair, largest difference in dB`,
                worst,
                0,
                0.5
            );
        }
    }
});

/**
 * Stored enumerations out of range.
 */
export const PLAYBACK_GROUPS: Group[] = [
    readerGroup({
        number: 90,
        slug: "enums",
        title: "Stored enumerations out of range",
        sections: "7.1",
        intro: "A bank with stored values of the enumerations outside their values.",
        test: CON_17
    })
];
