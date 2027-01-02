import { defineTest } from "../../framework/types";
import {
    ccCents,
    testNote,
    testNotePitch,
    testPresets,
    sourceCents
} from "./test_presets";

/**
 * The 14-bit value of the Pitch Wheel Sensitivity for semitones and cents, rounded down (spec section 7.2).
 */
function sensitivity(semitones: number, cents: number) {
    return Math.min(16_383, Math.floor((semitones + cents / 100) * 128));
}

export const MID_07 = defineTest({
    id: "MID-07",
    title: "A data entry applies with either half",
    section: "11.4",
    description:
        "RPN 0 selected and only a data entry MSB of 4 sent, then the Pitch Wheel Sensitivity test note. Then RPN 0 selected again and only a data entry LSB of 50 sent, then the test note.",
    pass: "The first test note plays 100 cents up (4 semitones). The second plays 75 cents down (0 semitones and 50 cents): each half applies when it arrives, and selecting the parameter set the stored MSB to 0.",
    length: 1,
    bank: (b) => testPresets(b).source.get("sensitivity")!,
    midi: (m, preset) => {
        m.cc(0, 0, 101, 0);
        m.cc(0, 0, 100, 0);
        m.cc(0, 0, 6, 4);
        testNote(m, 0.05, preset);
        m.cc(0.5, 0, 101, 0);
        m.cc(0.5, 0, 100, 0);
        m.cc(0.5, 0, 38, 50);
        testNote(m, 0.55, preset);
    },
    verify: (r) => {
        r.cents(
            "MSB only, in cents",
            testNotePitch(r, 0.05),
            sourceCents("sensitivity", sensitivity(4, 0))
        );
        r.cents(
            "LSB only, in cents",
            testNotePitch(r, 0.55),
            sourceCents("sensitivity", sensitivity(0, 50))
        );
    }
});

const DEPTHS: [number, number][] = [
    [1, 64],
    [0, 32],
    [2, 0]
];

export const MID_08 = defineTest({
    id: "MID-08",
    title: "Modulation Depth Range",
    section: "11.4",
    description:
        "The Modulation Depth Range test note with RPN 5 at 1 semitone and LSB 64, 0 semitones and LSB 32, and 2 semitones.",
    pass: "400 cents up, 100 cents down and 600 cents up: the range is the MSB in semitones plus the LSB in 100/128 cents, read as `min(16383, 8 * v)`.",
    length: 1.5,
    bank: (b) => testPresets(b).source.get("depthRange")!,
    midi: (m, preset) =>
        DEPTHS.map(([msb, lsb], i) => {
            m.rpn(i * 0.5, 0, [0, 5], msb, lsb);
            return testNote(m, i * 0.5 + 0.05, preset);
        }),
    verify: (r, _preset, notes) => {
        for (const [i, [msb, lsb]] of DEPTHS.entries())
            r.cents(
                `RPN 5 at ${msb} and ${lsb} in cents`,
                testNotePitch(r, notes[i]),
                sourceCents(
                    "depthRange",
                    Math.min(16_383, 8 * (msb * 128 + lsb))
                )
            );
    }
});

export const MID_09 = defineTest({
    id: "MID-09",
    title: "The null parameter, and selecting resets the data entry",
    section: "11.4",
    description:
        "RPN 0 selected with a data entry of MSB 12 and LSB 64, then the Pitch Wheel Sensitivity test note. Then RPN null (127, 127) selected with a data entry MSB of 5, and the test note. Then RPN 0 selected again and only a data entry MSB of 2 sent, and the test note.",
    pass: "531.6 cents up twice: 12 semitones and 64 cents (12.64 times 128 is 1617.9, rounded down), and the data entry after the null parameter does nothing. Then 440 Hz: 2 semitones and 0 cents, since selecting RPN 0 set the stored LSB of 64 back to 0.",
    length: 1.5,
    bank: (b) => testPresets(b).source.get("sensitivity")!,
    midi: (m, preset) => {
        m.rpn(0, 0, [0, 0], 12, 64);
        testNote(m, 0.05, preset);
        m.rpn(0.5, 0, [0x7f, 0x7f], 5);
        testNote(m, 0.55, preset);
        m.rpn(1, 0, [0, 0], 2);
        testNote(m, 1.05, preset);
    },
    verify: (r) => {
        const twelveSixtyFour = sourceCents("sensitivity", sensitivity(12, 64));
        r.cents(
            "RPN 0 at 12 and 64, in cents",
            testNotePitch(r, 0.05),
            twelveSixtyFour
        );
        r.cents(
            "after a data entry to the null parameter, in cents",
            testNotePitch(r, 0.55),
            twelveSixtyFour
        );
        r.cents(
            "RPN 0 selected again with only an MSB of 2, in cents",
            testNotePitch(r, 1.05),
            0
        );
    }
});

export const MID_10 = defineTest({
    id: "MID-10",
    title: "The last selected parameter gets the data entry",
    section: "11.4",
    description:
        "RPN 0 selected with a data entry MSB of 4. Then the NRPN for CC 74 (1, 32) selected with a data entry MSB of 100. Then the CC 74 test note and the Pitch Wheel Sensitivity test note.",
    pass: "The CC 74 test note plays 1800 cents up (should, CC 74 at 100) and the sensitivity test note 100 cents up (still 4 semitones): the NRPN got the second data entry and the RPN kept its value. A synthesizer without this NRPN plays the first note 440 Hz, and must still play the second one 100 cents up.",
    length: 1,
    bank: (b) => ({
        cc74: testPresets(b).cc.get(74)!,
        sensitivity: testPresets(b).source.get("sensitivity")!
    }),
    midi: (m, p) => {
        m.rpn(0, 0, [0, 0], 4);
        m.nrpn(0.02, 0, [0x01, 0x20], 100);
        testNote(m, 0.05, p.cc74);
        testNote(m, 0.55, p.sensitivity);
    },
    verify: (r) => {
        r.cents(
            "CC 74 test note in cents",
            testNotePitch(r, 0.05),
            ccCents(74, 100)
        );
        r.cents(
            "sensitivity test note in cents",
            testNotePitch(r, 0.55),
            sourceCents("sensitivity", sensitivity(4, 0))
        );
    }
});

/**
 * The non-registered parameters that set a controller (spec section 11.4).
 */
const NRPNS: [number, number][] = [
    [0x08, 76],
    [0x09, 77],
    [0x0a, 78],
    [0x20, 74],
    [0x21, 71],
    [0x63, 73],
    [0x64, 75],
    [0x66, 72]
];

export const MID_11 = defineTest({
    id: "MID-11",
    title: "The NRPNs that set a controller",
    section: "11.4",
    description:
        "For each of the eight NRPNs (1, 8), (1, 9), (1, 10), (1, 32), (1, 33), (1, 99), (1, 100) and (1, 102): the NRPN with a data entry MSB of 90 and the test note of its controller. Then the controller set back to 64, the controller itself sent at 90, and the test note.",
    pass: "Each pair plays the same pitch, 1300 cents up (90) (should): the NRPN sets CC 76, 77, 78, 74, 71, 73, 75 and 72 to its data MSB.",
    length: 8,
    bank: (b) =>
        NRPNS.map(([, controller]) => testPresets(b).cc.get(controller)!),
    midi: (m, presets) => {
        for (const [i, [lsb, controller]] of NRPNS.entries()) {
            const t = i;
            m.nrpn(t, 0, [0x01, lsb], 90);
            testNote(m, t + 0.05, presets[i]);
            m.cc(t + 0.4, 0, controller, 64);
            m.cc(t + 0.45, 0, controller, 90);
            testNote(m, t + 0.5, presets[i]);
            m.cc(t + 0.9, 0, controller, 64);
        }
    },
    verify: (r) => {
        for (const [i, [lsb, controller]] of NRPNS.entries()) {
            r.cents(
                `NRPN (1, ${lsb}) in cents`,
                testNotePitch(r, i + 0.05),
                ccCents(controller, 90)
            );
            r.cents(
                `CC ${controller} in cents`,
                testNotePitch(r, i + 0.5),
                ccCents(controller, 90)
            );
        }
    }
});

export const MID_25 = defineTest({
    id: "MID-25",
    title: "The data entry LSB does not set a controller",
    section: "11.4",
    description:
        "CC 74 at 80. Then the NRPN for CC 74 (1, 32) selected with only a data entry LSB (CC 38) of 50, and the CC 74 test note. Then a data entry MSB (CC 6) of 100, without selecting the NRPN again, and the test note.",
    pass: "The first test note plays 800 cents up (CC 74 still at 80) and the second 1800 cents up (should, CC 74 at 100): only the data entry MSB sets the controller. A synthesizer that applies the LSB with the stored MSB of 0 plays the first note 3200 cents down.",
    length: 1,
    bank: (b) => testPresets(b).cc.get(74)!,
    midi: (m, preset) => {
        m.cc(0, 0, 74, 80);
        m.cc(0.02, 0, 99, 0x01);
        m.cc(0.02, 0, 98, 0x20);
        m.cc(0.02, 0, 38, 50);
        testNote(m, 0.05, preset);
        m.cc(0.5, 0, 6, 100);
        testNote(m, 0.55, preset);
    },
    verify: (r) => {
        r.cents(
            "after the LSB alone, in cents",
            testNotePitch(r, 0.05),
            ccCents(74, 80)
        );
        r.cents(
            "after the MSB, in cents",
            testNotePitch(r, 0.55),
            ccCents(74, 100)
        );
    }
});
