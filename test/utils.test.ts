import { describe, expect, it } from "vitest";
import { atodb, dbtoa, denormalize, iNormExp, iNormLog, normalize, normExp, normLog, toMIDI, toRad } from "../src/components/utils";

describe("utils", () => {
    it("normalizes a value to its range, and back", () => {
        expect(normalize(5, 0, 10)).toBe(0.5);
        expect(normalize(-20, -40, 0)).toBe(0.5);
        expect(denormalize(0.5, -40, 0)).toBe(-20);
        // An empty range gives 0, not NaN
        expect(normalize(3, 3, 3)).toBe(0);
    });

    describe("log scale", () => {
        it("maps the middle of a range to its geometric mean", () => {
            expect(normLog(50.5, 1, 100)).toBeCloseTo(10);
            expect(iNormLog(10, 1, 100)).toBeCloseTo(50.5);
        });

        it("keeps the ends of the range", () => {
            expect(normLog(20, 20, 20000)).toBeCloseTo(20);
            expect(normLog(20000, 20, 20000)).toBeCloseTo(20000);
            expect(iNormLog(20, 20, 20000)).toBeCloseTo(20);
            expect(iNormLog(20000, 20, 20000)).toBeCloseTo(20000);
        });

        it.each([20, 100, 440, 1000, 5000, 19999])("goes back to %s", (frequency) => {
            expect(iNormLog(normLog(frequency, 20, 20000), 20, 20000)).toBeCloseTo(frequency, 6);
            expect(normLog(iNormLog(frequency, 20, 20000), 20, 20000)).toBeCloseTo(frequency, 6);
        });

        it("clamps to the range", () => {
            expect(iNormLog(1, 20, 20000)).toBeCloseTo(20);
            expect(iNormLog(1e6, 20, 20000)).toBeCloseTo(20000);
        });

    });

    describe("exp scale, as the C++ ExpValueConverter", () => {
        // value = ln(e^min + p (e^max - e^min)) at the position p of the range
        const cpp = (p: number, min: number, max: number) => Math.log(Math.exp(min) + p * (Math.exp(max) - Math.exp(min)));

        it.each([[0, 10], [0.1, 10], [-5, 5]])("gives the C++ value along %s..%s", (min, max) => {
            [0, 0.05, 0.25, 0.5, 0.75, 1].forEach((p) => {
                expect(normExp(denormalize(p, min, max), min, max)).toBeCloseTo(cpp(p, min, max), 9);
            });
        });

        it("no longer depends on a log of the bounds, so a range from 0 is not crushed", () => {
            // C++ at a twentieth of 0..10: ln(1 + 0.05 (e^10 - 1)) = 7.005; the
            // former mirror of the log scale gave 9.22 there
            expect(normExp(0.5, 0, 10)).toBeCloseTo(7.005, 3);
        });

        it.each([0, 1, 3.3, 7, 9.99])("goes back to %s", (value) => {
            expect(normExp(iNormExp(value, 0, 10), 0, 10)).toBeCloseTo(value, 9);
        });

        it("keeps the ends and clamps to the range", () => {
            expect(normExp(0, 0, 10)).toBeCloseTo(0);
            expect(normExp(10, 0, 10)).toBeCloseTo(10);
            expect(iNormExp(-1, 0, 10)).toBeCloseTo(0);
            expect(iNormExp(11, 0, 10)).toBeCloseTo(10);
        });

        it("falls back to linear when the exponentials overflow", () => {
            expect(normExp(15000, 10000, 20000)).toBe(15000);
            expect(iNormExp(15000, 10000, 20000)).toBe(15000);
        });
    });

    it("converts amplitudes and decibels", () => {
        expect(atodb(1)).toBe(0);
        expect(atodb(0.1)).toBeCloseTo(-20);
        expect(dbtoa(-20)).toBeCloseTo(0.1);
        expect(dbtoa(atodb(0.5))).toBeCloseTo(0.5);
    });

    it("names MIDI notes, with middle C as C3", () => {
        expect([60, 61, 65, 66, 69, 71, 72, 0, 127, -1].map(toMIDI)).toEqual(["C3", "C#3", "F3", "F#3", "A3", "B3", "C4", "C-2", "G8", "B-3"]);
    });

    it("converts degrees to radians", () => {
        expect(toRad(180)).toBeCloseTo(Math.PI);
        expect(toRad(-90)).toBeCloseTo(-Math.PI / 2);
    });
});
