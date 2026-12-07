import { describe, test, expect } from "@jest/globals";
import { SimulationScoring } from "../simulation/SimulationScoring";

describe("SimulationScoring", () => {
    // FR-1C: the score starts at the base of 100
    test("gives the base score when nothing is restored", () => {
        expect(SimulationScoring.calculateScore(0, 0)).toBe(100);
    });

    // FR-1C: with no cost, every restored customer adds a point
    test("adds one point per customer restored when there is no cost", () => {
        expect(SimulationScoring.calculateScore(1000, 0)).toBe(1100);
    });

    // FR-1C: operating cost reduces the value of restored customers
    test("divides restored customers by 1 + cost / 90,000", () => {
        expect(SimulationScoring.calculateScore(1000, 90000)).toBe(600);
    });

    test("rounds to the nearest whole point", () => {
        // 100 + 10 / 1.5 = 106.67
        expect(SimulationScoring.calculateScore(10, 45000)).toBe(107);
        // 100 + 10 / 3 = 103.33
        expect(SimulationScoring.calculateScore(10, 180000)).toBe(103);
    });
});
