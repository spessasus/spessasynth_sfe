import { GeneratorTypes as G } from "spessasynth_core";
import { defineTest } from "../../framework/types";
import {
    DEFAULT_TEST_NOTE_COUNT,
    checkTestNotes,
    defaultTestNotes,
    keyedCents,
    playTestNotes,
    TEST_NOTE_SPACING,
    testNotePitch,
    testPresets
} from "./test_presets";

export const MID_24 = defineTest({
    id: "MID-24",
    title: "The state a synthesizer starts in",
    section: "11.1, 11.2.2, 11.3",
    description:
        "No reset message at all. Every test note of MID-01 and MID-02, then a request of bank MSB 0, bank LSB 8 and program 112, then one of bank MSB 8, bank LSB 0 and program 112. The bank holds program 112 on bank 0 (100 cents up) and on bank MSB 8 (200 cents up), but nothing on LSB 8. At last, key 70 on channel 10, which has received no message at all. Program 0 is the keyed drum preset there.",
    pass: "Every test note plays 440 Hz. The first request plays the preset on bank 0, 100 cents up (should, a fallback of rule 3): the synthesizer starts in GS, where the request falls back to the same MSB (XG would pick bank MSB 8). The second plays the preset on bank MSB 8, 200 cents up (GM would ignore the bank select). Key 70 on channel 10 plays the drum preset, 50 cents up: channel 10 starts as a drum channel with program 0 selected, also in a synthesizer that receives no mode message.",
    length: DEFAULT_TEST_NOTE_COUNT * TEST_NOTE_SPACING + 2,
    channels: [0, 9],
    bank: (b) => {
        const tuned = (bankMSB: number, cents: number) =>
            b.preset({
                name: `MID-24 bank ${bankMSB}`,
                program: 112,
                bankMSB,
                zones: [
                    {
                        sample: b.sample("sine"),
                        generators: { [G.fineTune]: cents }
                    }
                ]
            });
        return {
            entries: defaultTestNotes(testPresets(b)),
            capital: tuned(0, 100),
            msb8: tuned(8, 200),
            drum: testPresets(b).drum
        };
    },
    midi: (m, p) => {
        const end = playTestNotes(m, 0, p.entries);
        m.cc(end, 0, 0, 0);
        m.cc(end, 0, 32, 8);
        m.programChange(end, 0, 112);
        m.note(end + 0.05, 0.15);
        m.cc(end + 0.4, 0, 0, 8);
        m.cc(end + 0.4, 0, 32, 0);
        m.programChange(end + 0.4, 0, 112);
        m.note(end + 0.45, 0.15);
        m.note(end + 0.85, 0.15, { ch: 9, key: 70 });
    },
    verify: (r, p) => {
        checkTestNotes(r, 0, p.entries, "");
        r.cents(
            "the GS fallback, in cents",
            testNotePitch(r, p.entries.length * TEST_NOTE_SPACING + 0.05),
            100
        );
        r.cents(
            "the bank select of GS, in cents",
            testNotePitch(r, p.entries.length * TEST_NOTE_SPACING + 0.45),
            200
        );
        r.cents(
            "channel 10 plays the drum preset, in cents",
            testNotePitch(r, p.entries.length * TEST_NOTE_SPACING + 0.85),
            keyedCents(70)
        );
    }
});
