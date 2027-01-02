import flacFactory from "libflacjs";
import { Encoder } from "libflacjs/lib/encoder";
import { exportFlacData } from "libflacjs/lib/utils/flac-utils";
import { SAMPLE_RATE } from "./samples";

// The asm.js build: the wasm build fetches its binary by path, which Node refuses
const Flac = flacFactory();
await new Promise<void>((resolve) => {
    if (Flac.isReady()) resolve();
    else Flac.on("ready", () => resolve());
});

/**
 * Points encoded per call (10 s), which keeps the encoder's memory small for long renders.
 */
const CHUNK = SAMPLE_RATE * 10;

function toInt16(x: Float32Array, from: number, to: number) {
    const out = new Int32Array(to - from);
    for (let i = 0; i < out.length; i++)
        out[i] = Math.max(
            -32_768,
            Math.min(32_767, Math.round(x[from + i] * 32_767))
        );
    return out;
}

/**
 * Encodes integer points as a FLAC file. `points` gives the points of every channel in a range.
 */
async function encode(
    length: number,
    format: { sampleRate: number; channels: number; bitsPerSample: number },
    points: (from: number, to: number) => Int32Array<ArrayBuffer>[]
) {
    const encoder = new Encoder(Flac, {
        ...format,
        compression: 5,
        verify: true
    });
    try {
        for (let from = 0; from < length; from += CHUNK) {
            const to = Math.min(length, from + CHUNK);
            if (!encoder.encode(points(from, to)))
                throw new Error(
                    `FLAC encoding failed in state ${encoder.getState()}`
                );
        }
        // The last call flushes the encoder, and fails when the last frames do
        if (!encoder.encode())
            throw new Error(
                `FLAC finish failed in state ${encoder.getState()}`
            );
        const metadata = encoder.metadata;
        if (!metadata) throw new Error("The FLAC encoder gave no metadata");
        return await exportFlacData(encoder.rawData, metadata, false);
    } finally {
        encoder.destroy();
    }
}

/**
 * Encodes a stereo render as a lossless 16 bit FLAC file at 48 kHz.
 */
export function encodeFLAC(left: Float32Array, right: Float32Array) {
    return encode(
        left.length,
        { sampleRate: SAMPLE_RATE, channels: 2, bitsPerSample: 16 },
        (from, to) => [toInt16(left, from, to), toInt16(right, from, to)]
    );
}

/**
 * The bit depths of a FLAC container in spec section 6.3.
 */
export const FLAC_BITS = [8, 16, 24] as const;

/**
 * Encodes a sample as a FLAC container. A point is `v / 2^(bits - 1)`, as spec section 6.3 defines it.
 */
export function encodeFLACSample(
    data: Float32Array,
    sampleRate: number,
    bits: (typeof FLAC_BITS)[number]
) {
    const full = 2 ** (bits - 1);
    return encode(
        data.length,
        { sampleRate, channels: 1, bitsPerSample: bits },
        (from, to) => [
            Int32Array.from(data.subarray(from, to), (v) =>
                Math.max(-full, Math.min(full - 1, Math.round(v * full)))
            )
        ]
    );
}
