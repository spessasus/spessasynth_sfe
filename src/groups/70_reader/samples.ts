import {
    BasicSample,
    GeneratorTypes as G,
    SampleTypes
} from "spessasynth_core";
import {
    replaceContainer,
    setSampleHeader,
    type WAVFormat,
    wavFile
} from "../../framework/containers";
import {
    bandEnergyDb,
    centsFrom440,
    envelopeDb,
    frequency,
    levelDb
} from "../../framework/measure";
import type { BankBuilder, Generators } from "../../framework/bank_builder";
import { encodeFLACSample, FLAC_BITS } from "../../framework/flac";
import type { RIFFFile } from "../../framework/patch";
import {
    createSample,
    SAMPLE_PEAK,
    SAMPLE_RATE,
    type SampleData,
    sampleData
} from "../../framework/samples";
import { defineTest, type Group } from "../../framework/types";
import { VORBIS_SAMPLE } from "../../framework/vorbis";
import { readerGroup } from "./common";

const SINE = sampleData("sine");
const TAIL = sampleData("tail");

/**
 * A preset of its own copy of a sample, the `sine` unless given, whose header or container the patch of the group
 * changes.
 */
function patchedPreset(
    b: BankBuilder,
    name: string,
    data: SampleData = SINE,
    generators: Generators = {}
) {
    const sample = b.addSample(createSample(name, data));
    return b.preset({ name, zones: [{ sample, generators }] });
}

const CON_16 = defineTest({
    id: "CON-16",
    title: "An Ogg Vorbis sample next to a WAV one",
    section: "6.2, 6.3",
    description:
        "The `vorbis` sample (the `tail` sample compressed as Ogg Vorbis: the looped 440 Hz with 880 Hz after the loop end, its loop given in decoded points) and the `sine` in a WAV file, in one bank, each for 1.8 s.",
    pass: "Both play 440 Hz for the whole note at the same level, also around the first wrap of the loop at 1.05 s: the loop points of the Vorbis sample are decoded points from its start. A reader that subtracts `dwStart` from them, as in SoundFont 2, has no loop, so it reaches the 880 Hz and then silence.",
    length: 4,
    bank: (b) => [
        b.preset({ name: "vorbis", zones: [{ sample: b.sample("vorbis") }] }),
        b.reference()
    ],
    midi: (m, presets) => m.steps(presets, { length: 1.8, spacing: 2 }),
    verify: (r) => {
        for (const [i, name] of ["vorbis", "WAV"].entries())
            // 0.98 s spans the first wrap of the loop, at 1.05 s
            for (const t of [0.2, 0.98, 1.6])
                r.cents(
                    `${name} at ${t} s, in cents`,
                    centsFrom440(frequency(r.at(i * 2 + t, i * 2 + t + 0.15))),
                    0
                );
        const vorbis = envelopeDb(r.at(0.2, 1.7), 0.05);
        const wav = envelopeDb(r.at(2.2, 3.7), 0.05);
        let worst = 0;
        for (let i = 0; i < Math.min(vorbis.length, wav.length); i++)
            worst = Math.max(worst, Math.abs(vorbis[i] - wav[i]));
        r.near("the levels, largest difference in dB", worst, 0, 0.5);
    }
});

/**
 * The WAV files of CON-24. The last one is 18 dB louder than the others, so its peaks are 6 dB above full scale, and
 * turned down by the same amount.
 */
const WAV_FORMATS: {
    name: string;
    format: WAVFormat;
    extensible?: boolean;
    /**
     * Decibels added to the sample and taken away by `initialAttenuation`.
     */
    boost?: number;
}[] = [
    { name: "WAV u8", format: "u8" },
    { name: "WAV s16", format: "s16" },
    { name: "WAV s24", format: "s24" },
    { name: "WAV f32", format: "f32" },
    { name: "WAV s24 ext", format: "s24", extensible: true },
    { name: "WAV f32 loud", format: "f32", boost: 18 }
];

const CON_24 = defineTest({
    id: "CON-24",
    title: "The WAV formats",
    section: "6.3",
    description:
        "The reference tone, then the `sine` stored as 8-bit, 16-bit, 24-bit and 32-bit float WAV, as 24-bit WAV with `WAVE_FORMAT_EXTENSIBLE`, and as 32-bit float WAV that is 18 dB louder (its peaks are near 2.0) with an `initialAttenuation` of 180.",
    pass: "All seven notes have the same pitch and level. A reader that limits the loud float sample to 1.0 plays the last note distorted and quieter.",
    length: 14,
    bank: (b) => [
        b.reference(),
        ...WAV_FORMATS.map((f) =>
            patchedPreset(
                b,
                f.name,
                SINE,
                f.boost ? { [G.initialAttenuation]: f.boost * 10 } : {}
            )
        )
    ],
    midi: (m, presets) => m.steps(presets, { length: 1.5, spacing: 2 }),
    verify: (r, _presets, times) => {
        const [reference, ...notes] = times.map((t) => r.at(t + 0.2, t + 1.4));
        for (const [i, x] of notes.entries()) {
            const { name } = WAV_FORMATS[i];
            r.cents(`${name}, in cents`, centsFrom440(frequency(x)), 0);
            r.db(`${name}, level`, levelDb(x), levelDb(reference));
        }
    }
});

const CON_25 = defineTest({
    id: "CON-25",
    title: "A single-cycle loop",
    section: "6.2, 6.3, 7.1",
    description:
        "A sample of 24 points, one cycle of a cosine, that loops from its first point to its end, with the root key 69. It plays at key 45, so its 2000 Hz become 500 Hz.",
    pass: "A tone of 500 Hz whose energy above 2 kHz is at least 21 dB below the tone, which every interpolation that follows the loop reaches. A reader that enforces the SoundFont 2 limits for samples plays nothing, and one that reads zeros past the loop end clicks on every cycle, which adds a buzz.",
    length: 2,
    bank: (b) => {
        const data = Float32Array.from(
            { length: 24 },
            (_, i) => SAMPLE_PEAK * Math.cos((2 * Math.PI * i) / 24)
        );
        const sample = b.addSample(
            createSample("one cycle", {
                data,
                loopStart: 0,
                loopEnd: data.length,
                rootKey: 69
            })
        );
        return [b.preset({ name: "one cycle", zones: [{ sample }] })];
    },
    midi: (m, presets) => m.steps(presets, { length: 1.5, key: 45 }),
    verify: (r) => {
        const x = r.at(0.2, 1.4);
        r.cents(
            "pitch, in cents",
            centsFrom440(frequency(x)),
            centsFrom440(500)
        );
        // Nearest-point interpolation leaves the images of the loop about 25 dB down and linear interpolation 52 dB.
        // Zeros read past the loop end leave them about 18 dB down.
        r.check(
            "no clicks: the band above 2 kHz is 21 dB below the tone",
            bandEnergyDb(x, 2000, 20_000) < bandEnergyDb(x, 300, 800) - 21
        );
    }
});

const CON_26 = defineTest({
    id: "CON-26",
    title: "A 96 kHz sample",
    section: "6.2",
    description:
        "One second of 440 Hz sampled at 96 kHz, looped as a whole, at its root key.",
    pass: "440 Hz. A reader that limits the sample rate to the 50 kHz of SoundFont 2 plays it almost an octave too low.",
    length: 2,
    bank: (b) => {
        const rate = 96_000;
        const data = Float32Array.from(
            { length: rate },
            (_, i) => SAMPLE_PEAK * Math.sin((2 * Math.PI * 440 * i) / rate)
        );
        const sample = new BasicSample(
            "96 kHz",
            rate,
            69,
            0,
            SampleTypes.monoSample,
            0,
            data.length
        );
        sample.setAudioData(data, rate);
        b.addSample(sample);
        return [b.preset({ name: "96 kHz", zones: [{ sample }] })];
    },
    midi: (m, presets) => m.steps(presets, { length: 1.5 }),
    verify: (r) => {
        r.cents("pitch, in cents", centsFrom440(frequency(r.at(0.2, 1.4))), 0);
    }
});

/**
 * The presets of CON-27 and the pitch each one must play, in cents from 440 Hz.
 */
const UNUSUAL = [
    { name: "other chunks", cents: 0 },
    // Played once without its loop, and its length goes on past `dwEnd`.
    // Thus a reader that reads on past `dwEnd` is heard.
    { name: "data size", cents: 0, once: true },
    { name: "header rate", cents: 0 },
    { name: "shared", cents: 1200 },
    { name: "odd offset", cents: 0 },
    { name: "type bits", cents: 0 }
];

const CON_27 = defineTest({
    id: "CON-27",
    title: "Unusual WAV files",
    section: "6.2, 6.3",
    description:
        "The `sine` in six presets, each for 1.5 s. The first WAV file has a `smpl` chunk with a loop of 10 points and a `JUNK` chunk of odd size before its `data`. The second gives its `data` chunk and its `RIFF` chunk the size 0xFFFFFFFF, as a program that streams its output does, and it plays its 1.1 s once, without a loop. Its stored length is twice that, and the next container follows it in the smpl sub-chunk. The third says 44100 Hz in its `fmt ` chunk, where `dwSampleRate` is 48000. The fourth preset has a sample header of its own with the root key 57, which refers to the container of the first. The fifth container starts at an odd byte offset. The sixth has bits 4 and 15 of its `sfSampleType` set, which mean a compressed sample in SoundFont 3 and a ROM sample in SoundFont 2.",
    pass: "All play 440 Hz, apart from the fourth, which plays 880 Hz. The second is silent after 1.1 s. A reader uses the loop and the sample rate of the sample header, skips the other chunks, ends `data` at `dwEnd` and plays the missing points up to the length as 0, lets several sample headers share a container, accepts any offset and ignores the two bits. A reader that reads on past `dwEnd` plays the next container after 1.1 s.",
    length: 12,
    bank: (b) =>
        UNUSUAL.map((u) =>
            patchedPreset(
                b,
                u.name,
                { ...SINE, rootKey: u.cents === 0 ? 69 : 57 },
                u.once ? { [G.sampleModes]: 0 } : {}
            )
        ),
    midi: (m, presets) => m.steps(presets, { length: 1.5, spacing: 2 }),
    verify: (r, _presets, times) => {
        for (const [i, u] of UNUSUAL.entries()) {
            const t = times[i];
            r.cents(
                `${u.name}, in cents`,
                centsFrom440(frequency(r.at(t + 0.2, t + 1))),
                u.cents
            );
            if (!u.once) continue;
            const level = levelDb(r.at(t + 1.2, t + 1.45));
            r.check(
                `${u.name}: silent after its end`,
                level < -80,
                `${level} dB`
            );
        }
    }
});

const CON_29 = defineTest({
    id: "CON-29",
    title: "The length ends a sample before the end of its container",
    section: "6.3",
    description:
        "The `tail` sample (1.05 s of 440 Hz, then 0.3 s of 880 Hz) in a WAV file, with its stored length at the end of the 440 Hz part. It plays once, without a loop, for 1.5 s.",
    pass: "440 Hz for 1.05 s, then silence: a reader discards the sample data points beyond the length. A reader that plays the whole container plays 880 Hz from 1.05 s to 1.35 s.",
    length: 2,
    bank: (b) => [patchedPreset(b, "length cut", TAIL, { [G.sampleModes]: 0 })],
    midi: (m, presets) => m.steps(presets, { length: 1.5 }),
    verify: (r, _presets, [t]) => {
        r.cents(
            "the tone, in cents",
            centsFrom440(frequency(r.at(t + 0.2, t + 0.9))),
            0
        );
        const level = levelDb(r.at(t + 1.15, t + 1.4));
        r.check("silent after the length", level < -80, `${level} dB`);
    }
});

/**
 * The tone of CON-30: 0.3 s of 440 Hz, whole cycles, then 0.4 s of points that its container leaves out. These 19200
 * missing points are more than 8192, so a reader that makes a sample silent past 8192 missing points fails.
 */
const SHORT_TONE = SINE.data.subarray(0, 14_400);
const WITH_MISSING = {
    ...SINE,
    data: Float32Array.from({ length: SHORT_TONE.length + 19_200 }, (_, i) =>
        i < SHORT_TONE.length ? SHORT_TONE[i] : 0
    ),
    loopStart: 0,
    loopEnd: SHORT_TONE.length + 19_200
};

const CON_30 = defineTest({
    id: "CON-30",
    title: "Missing points at the end of a sample",
    section: "6.3",
    description:
        "A WAV file holds 0.3 s of 440 Hz (14400 points), and the stored length of its sample is 33600, so the last 19200 points are missing. The loop runs from the first point to the end of the length. One note of 2 s.",
    pass: "The tone and 0.4 s of silence take turns: 440 Hz from 0 to 0.3 s, silence to 0.7 s, 440 Hz again to 1 s, silence to 1.4 s, and so on. Missing points are 0 however many there are. A reader that ends the sample with its container plays the tone without gaps, and one that makes the sample silent when many points are missing plays nothing.",
    length: 3,
    bank: (b) => [patchedPreset(b, "missing points", WITH_MISSING)],
    midi: (m, presets) => m.steps(presets, { length: 2 }),
    verify: (r, _presets, [t]) => {
        const first = r.at(t + 0.05, t + 0.25);
        r.cents("the tone, in cents", centsFrom440(frequency(first)), 0);
        for (const gap of [0.4, 1.1]) {
            const level = levelDb(r.at(t + gap, t + gap + 0.2));
            r.check(`silent from ${gap} s`, level < -80, `${level} dB`);
        }
        for (const again of [0.75, 1.45])
            r.db(
                `the tone again from ${again} s, level`,
                levelDb(r.at(t + again, t + again + 0.2)),
                levelDb(first)
            );
    }
});

const CON_31 = defineTest({
    id: "CON-31",
    title: "A loop end past the length",
    section: "8.1.1, 6.3",
    description:
        "The `tail` sample in a WAV file, with its stored length at the end of the 440 Hz part (1.05 s). The loop starts at 0.05 s and ends at the end of the container, 0.3 s of 880 Hz past the length. One note of 1.8 s.",
    pass: "440 Hz for the whole note: the loop end is limited to the length, so the loop holds only the 440 Hz part. A reader that limits the loop end to its container plays 880 Hz from 1.05 s to 1.35 s.",
    length: 2,
    bank: (b) => [
        patchedPreset(b, "loop past length", {
            ...TAIL,
            loopEnd: TAIL.data.length
        })
    ],
    midi: (m, presets) => m.steps(presets, { length: 1.8 }),
    verify: (r, _presets, [t]) => {
        // 1.1 s is where the 880 Hz would play
        for (const from of [0.2, 1.1, 1.45])
            r.cents(
                `from ${from} s, in cents`,
                centsFrom440(frequency(r.at(t + from, t + from + 0.2))),
                0
            );
    }
});

/**
 * The `sine` as a FLAC stream of each bit depth, by the name of its preset. They are encoded once, because the patch of
 * the group cannot wait for the encoder.
 */
const FLAC_SINES = new Map<string, Uint8Array>();
for (const bits of FLAC_BITS)
    FLAC_SINES.set(
        `FLAC ${bits}-bit`,
        await encodeFLACSample(SINE.data, SAMPLE_RATE, bits)
    );

const CON_33 = defineTest({
    id: "CON-33",
    title: "The FLAC formats",
    section: "6.3",
    description:
        "The reference tone, then the `sine` stored as an 8-bit, a 16-bit and a 24-bit FLAC stream.",
    pass: "All four notes have the same pitch and level. A reader that does not decode FLAC plays only the first note. A reader that takes the 8-bit points for unsigned ones, as in a WAV file, plays the second note distorted.",
    length: 8,
    bank: (b) => [
        b.reference(),
        ...[...FLAC_SINES.keys()].map((name) => patchedPreset(b, name))
    ],
    midi: (m, presets) => m.steps(presets, { length: 1.5, spacing: 2 }),
    verify: (r, _presets, times) => {
        const [reference, ...notes] = times.map((t) => r.at(t + 0.2, t + 1.4));
        const names = [...FLAC_SINES.keys()];
        for (const [i, x] of notes.entries()) {
            r.cents(`${names[i]}, in cents`, centsFrom440(frequency(x)), 0);
            r.db(`${names[i]}, level`, levelDb(x), levelDb(reference));
        }
    }
});

/**
 * The samples of CON-32 that play as silence, by name, each on its own key.
 */
const SILENT_IN_CLASS = { rate: "class rate 0", stereo: "class stereo" };

const CON_32 = defineTest({
    id: "CON-32",
    title: "Samples that play as silence still end their exclusive class",
    section: "6.2, 6.3, 7.1",
    description:
        "One preset with three zones in `exclusiveClass` 7: key 69 plays the `sine`, key 71 a copy of it with a `dwSampleRate` of 0, and key 72 a copy in a stereo WAV file. Key 69 is struck for 1.5 s, and key 71 0.5 s later. At 2 s key 69 is struck again, and key 72 0.5 s later.",
    pass: "Each 440 Hz note ends 0.5 s after it starts, when the silent key is struck: a sample that plays as silence starts no voice, but its zone still ends the other voices of its exclusive class at the note-on. A reader that skips such a zone plays both 440 Hz notes for 1.5 s.",
    length: 4,
    bank: (b) => {
        const generators = { [G.exclusiveClass]: 7 };
        const silent = (name: string) => b.addSample(createSample(name, SINE));
        return [
            b.preset({
                name: "silent in class",
                zones: [
                    { sample: b.sample("sine"), keys: [69, 69], generators },
                    {
                        sample: silent(SILENT_IN_CLASS.rate),
                        keys: [71, 71],
                        generators
                    },
                    {
                        sample: silent(SILENT_IN_CLASS.stereo),
                        keys: [72, 72],
                        generators
                    }
                ]
            })
        ];
    },
    midi: (m, [preset]) => {
        m.program(0, 0, preset);
        const times = [0, 2];
        for (const [i, t] of times.entries()) {
            m.note(t, 1.5, { key: 69 });
            m.note(t + 0.5, 0.5, { key: 71 + i });
        }
        return times;
    },
    verify: (r, _presets, times) => {
        for (const [i, t] of times.entries()) {
            const name = i === 0 ? "a sample rate of 0" : "a stereo WAV file";
            r.cents(
                `before ${name}, in cents`,
                centsFrom440(frequency(r.at(t + 0.1, t + 0.4))),
                0
            );
            // The ended voice may take a short release (spec section 7.1), so the window starts 0.4 s after it
            const level = levelDb(r.at(t + 0.9, t + 1.4));
            r.check(`ended by ${name}`, level < -60, `${level} dB`);
        }
    }
});

function patchContainers(riff: RIFFFile, ids: ReadonlySet<string>) {
    // A build with `--only` leaves out the samples of the other tests
    if (ids.has("CON-24"))
        for (const f of WAV_FORMATS) {
            const gain = 10 ** ((f.boost ?? 0) / 20);
            replaceContainer(
                riff,
                f.name,
                wavFile(
                    [SINE.data.map((v) => v * gain)],
                    SAMPLE_RATE,
                    f.format,
                    {
                        extensible: f.extensible
                    }
                )
            );
        }

    if (ids.has("CON-33"))
        for (const [name, flac] of FLAC_SINES)
            replaceContainer(riff, name, flac);

    if (ids.has("CON-27")) {
        // One loop of the points 0 to 9 (the end is inclusive), in the layout of a WAV smpl chunk: nine DWORDs, then six for the loop
        const loop = new Uint8Array(36 + 24);
        const view = new DataView(loop.buffer);
        view.setUint32(28, 1, true);
        view.setUint32(36 + 12, 9, true);
        const first = replaceContainer(
            riff,
            "other chunks",
            wavFile([SINE.data], SAMPLE_RATE, "s16", {
                before: [
                    { id: "smpl", data: loop },
                    { id: "JUNK", data: new Uint8Array(3) }
                ]
            })
        );
        replaceContainer(
            riff,
            "data size",
            wavFile([SINE.data], SAMPLE_RATE, "s16", {
                headerSize: 0xff_ff_ff_ff
            })
        );
        setSampleHeader(riff, "data size", { length: 2 * SINE.data.length });
        replaceContainer(
            riff,
            "header rate",
            wavFile([SINE.data], 44_100, "s16")
        );
        setSampleHeader(riff, "shared", first);
        const plain = wavFile([SINE.data], SAMPLE_RATE, "s16");
        replaceContainer(riff, "odd offset", plain, true);
        setSampleHeader(riff, "type bits", { type: 0x80_11 });
    }

    // Far from the start of smpl, so loop points counted from there would be wrong
    if (ids.has("CON-16")) replaceContainer(riff, "vorbis", VORBIS_SAMPLE.ogg);

    // Core wrote the whole `tail` of these two, so only the length changes
    if (ids.has("CON-29"))
        setSampleHeader(riff, "length cut", { length: TAIL.loopEnd });
    if (ids.has("CON-31"))
        setSampleHeader(riff, "loop past length", { length: TAIL.loopEnd });

    // The length stays the one core wrote for the tone and its zeros
    if (ids.has("CON-30"))
        replaceContainer(
            riff,
            "missing points",
            wavFile([SHORT_TONE], SAMPLE_RATE, "s16")
        );

    if (ids.has("CON-32")) {
        setSampleHeader(riff, SILENT_IN_CLASS.rate, { sampleRate: 0 });
        replaceContainer(
            riff,
            SILENT_IN_CLASS.stereo,
            wavFile([SINE.data, SINE.data], SAMPLE_RATE, "s16")
        );
    }
}

/**
 * The broken samples of CON-28.
 */
const BROKEN = {
    noContainer: "not a container",
    stereo: "stereo WAV",
    outside: "outside of smpl",
    rate: "sample rate 0"
};

const CON_28 = defineTest({
    id: "CON-28",
    title: "Samples that play as silence",
    section: "4.2, 5.5, 6.2, 6.3",
    description:
        "Four samples that cannot be played, each followed by the reference tone: 64 bytes that are no container, a stereo WAV file, a sample whose top address bits in `xdta` put it outside of the smpl sub-chunk, and one with a `dwSampleRate` of 0. The bank also has `sm24`, `irom` and `iver` sub-chunks, which must be ignored.",
    pass: "The bank loads. The four samples are silent, because no voice is started for them, and each reference tone after them sounds. A reader that ignores the top address bits plays the third sample.",
    length: 8,
    bank: (b) =>
        Object.values(BROKEN).flatMap((name) => [
            b.preset({
                name: `CON-28 silent: ${name}`,
                zones: [{ sample: b.addSample(createSample(name, SINE)) }]
            }),
            b.reference()
        ]),
    midi: (m, presets) => m.steps(presets),
    verify: (r, _presets, times) => {
        for (const [i, name] of Object.values(BROKEN).entries()) {
            const [t, tone] = [times[i * 2], times[i * 2 + 1]];
            const level = levelDb(r.at(t, t + 0.8));
            r.check(`${name} is silent`, level < -80, `${level} dB`);
            const x = r.at(tone + 0.2, tone + 0.7);
            r.cents(`the tone after ${name}`, centsFrom440(frequency(x)), 0);
        }
    }
});

function patchBroken(riff: RIFFFile) {
    replaceContainer(
        riff,
        BROKEN.noContainer,
        new TextEncoder().encode("X".repeat(64))
    );
    replaceContainer(
        riff,
        BROKEN.stereo,
        wavFile([SINE.data, SINE.data], SAMPLE_RATE, "s16")
    );
    setSampleHeader(riff, BROKEN.outside, { startTop: 1, endTop: 1 });
    setSampleHeader(riff, BROKEN.rate, { sampleRate: 0 });

    const sdta = riff.find("LIST:sdta");
    const size = riff.find("LIST:sdta/smpl").data.length;
    sdta.insert(1, "sm24", new Uint8Array(size / 2).fill(0x55));
    const info = riff.find("LIST:INFO");
    info.insert(1, "irom", new TextEncoder().encode("1MGM\0\0"));
    info.insert(2, "iver", new Uint8Array([2, 0, 1, 0]));
}

/**
 * The sample containers.
 */
export const SAMPLE_GROUPS: Group[] = [
    {
        number: 89,
        slug: "containers",
        title: "Sample containers",
        sections: "6.2, 6.3, 7.1, 8.1.1",
        intro: "A bank with an Ogg Vorbis sample, WAV files and FLAC streams of every format, stored lengths that differ from their containers and samples that play as silence.",
        dmod: "empty",
        patch: patchContainers,
        tests: [
            CON_16,
            CON_24,
            CON_25,
            CON_26,
            CON_27,
            CON_29,
            CON_30,
            CON_31,
            CON_32,
            CON_33
        ]
    },
    readerGroup({
        number: 99,
        slug: "broken-samples",
        title: "Samples that cannot be played",
        sections: "4.2, 5.5, 6.2, 6.3",
        intro: "A bank with samples that must play as silence, next to normal ones.",
        patch: patchBroken,
        test: CON_28
    })
];
