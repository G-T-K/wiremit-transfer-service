import { describe, it, expect } from "vitest";
import { calculateFee } from "../src/services/fee.service";

describe("calculateFee", () => {

    it.each([
        [10, 2],
        [50, 2],
        [66.67, 2],
        [100, 3],
        [1000, 30],
    ])("calculates the correct fee for $%s", (amount, expectedFee) => {
        expect(calculateFee(amount)).toBe(expectedFee);
    });

    it("rejects amounts below the minimum", () => {
        expect(() => calculateFee(9.99)).toThrow();
    });

    it("rejects amounts above the maximum", () => {
        expect(() => calculateFee(1000.01)).toThrow();
    });

    it("rejects negative amounts", () => {
        expect(() => calculateFee(-50)).toThrow();
    });

    it("rejects invalid numeric values", () => {
        expect(() => calculateFee(NaN)).toThrow();
        expect(() => calculateFee(Infinity)).toThrow();
    });
});