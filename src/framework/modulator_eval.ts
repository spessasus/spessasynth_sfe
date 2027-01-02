import {
    CustomCurve,
    type GeneratorType,
    type Modulator,
    type ModulatorSource
} from "spessasynth_core";
import { customCurveOutput, sevenBitX } from "./spec_math";

/**
 * The raw value of every source a modulator can read: CCs by number, the others by their source index. 7-bit values
 * are stored times 128, the pitch wheel and the two range sources as their 14-bit value.
 */
export interface SourceState {
    cc: Record<number, number>;
    other: Record<number, number>;
}

/**
 * The state a synthesizer starts in and returns to on a system reset (spec section 11.3), as raw values (see
 * `SourceState`).
 * Velocity and key are those of a note at key 69 and velocity 127.
 */
export function defaultState(): SourceState {
    const cc: Record<number, number> = {};
    for (let i = 0; i < 128; i++) cc[i] = 0;
    for (const [controller, value] of Object.entries({
        7: 100,
        8: 64,
        10: 64,
        11: 127,
        71: 64,
        72: 64,
        73: 64,
        74: 64,
        75: 64,
        76: 64,
        77: 64,
        78: 64,
        81: 64,
        83: 64,
        91: 40
    }))
        cc[Number(controller)] = value * 128;
    return {
        cc,
        other: {
            // Velocity, key, poly pressure, channel pressure, pitch wheel, its range, the depth range
            2: 127 * 128,
            3: 69 * 128,
            10: 0,
            13: 0,
            14: 8192,
            16: 256,
            17: 512
        }
    };
}

/**
 * The SoundFont 2 concave curve on a position from 0 to 1: `-20/96 * log10((1 - p)^2)`, at most 1.
 */
function concave(p: number) {
    if (p >= 1) return 1;
    return Math.min(1, Math.max(0, (-40 / 96) * Math.log10(1 - p)));
}

/**
 * The output of a built-in source type for a value from 0 to `max` (127 or 16383), as SoundFont 2 sections 8.2 and
 * 9.5.3 and spec section 7.2 define it.
 */
function builtInOutput(source: ModulatorSource, value: number, max: number) {
    const range = max + 1;
    const center = range / 2;
    // The switch is on from the center, and off from the center with the negative direction
    if (source.curveType === 3) {
        const on = value >= center !== source.isNegative;
        if (source.isBipolar) return on ? 1 : -1;
        return on ? 1 : 0;
    }
    // The highest output is 127/128 or 16383/16384
    const shape = (v: number) => {
        switch (source.curveType) {
            case 1: {
                return Math.min(max / range, concave(v / max));
            }
            case 2: {
                return Math.min(max / range, 1 - concave(1 - v / max));
            }
            default: {
                return v / range;
            }
        }
    };
    if (!source.isBipolar)
        return shape(source.isNegative ? max - value : value);
    // The specification leaves the bipolar values to SoundFont 2, apart from the center. This is one straight line.
    // The highest value (126/128 here) may differ between synthesizers, so no test depends on it
    const b = ((value - center) / center) * (source.isNegative ? -1 : 1);
    return source.curveType === 0 ? b : Math.sign(b) * shape(Math.abs(b) * max);
}

/**
 * The general sources that are 14-bit values: the pitch wheel, its range and the depth range. The others hold a
 * 7-bit value times 128.
 */
const FOURTEEN_BIT_SOURCES = new Set([14, 16, 17]);

/**
 * The output of a source in a state.
 */
function sourceOutput(source: ModulatorSource, state: SourceState) {
    const curve = source.curve;
    const noController = !source.isCC && source.index === 0;
    const is14Bit = !source.isCC && FOURTEEN_BIT_SOURCES.has(source.index);
    const raw = source.isCC
        ? state.cc[source.index]
        : (state.other[source.index] ?? 0);
    const value = is14Bit ? raw : raw / 128;
    if (curve instanceof CustomCurve) {
        // The x of spec section 7.2.1
        const x = is14Bit ? value : sevenBitX(value);
        return customCurveOutput(
            curve.points.map((p) => [p.x, p.y] as [number, number]),
            noController ? 16_384 : x,
            { negative: source.isNegative, bipolar: source.isBipolar }
        );
    }
    // SoundFont 2 section 8.2.1: No Controller is 1. The tests only use it with the positive direction
    if (noController) return 1;
    return builtInOutput(source, value, is14Bit ? 16_383 : 127);
}

/**
 * The output of one modulator in a state.
 */
export function modulatorOutput(modulator: Modulator, state: SourceState) {
    const value =
        modulator.transformAmount *
        sourceOutput(modulator.primarySource, state) *
        sourceOutput(modulator.secondarySource, state);
    // The transform applies to the whole output, amount included, as in SoundFont 2
    return modulator.transformType === 2 ? Math.abs(value) : value;
}

/**
 * The sum of the modulators of a list on one destination, in a state.
 */
export function destinationSum(
    modulators: readonly Modulator[],
    destination: GeneratorType,
    state: SourceState
) {
    return modulators
        .filter((m) => m.destination === destination)
        .reduce((sum, m) => sum + modulatorOutput(m, state), 0);
}

/**
 * A state with some sources changed, given as 7-bit CC values and raw other values: 7-bit values times 128, and
 * the 14-bit value for the pitch wheel and the two range sources.
 */
export function withState(changes: {
    cc?: Record<number, number>;
    other?: Record<number, number>;
}) {
    const state = defaultState();
    for (const [controller, value] of Object.entries(changes.cc ?? {}))
        state.cc[Number(controller)] = value * 128;
    for (const [index, value] of Object.entries(changes.other ?? {}))
        state.other[Number(index)] = value;
    return state;
}
