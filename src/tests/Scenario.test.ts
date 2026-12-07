import { describe, test, expect } from "@jest/globals";
import Scenario, { type ScenarioState } from "../classes/Scenario";
import Crew from "../classes/Crew";
import Storm from "../classes/Storm";

describe("Scenario", () => {
    test("starts with the given IDs and empty data", () => {
        const scenario = new Scenario(3, 7, "Test");

        expect(scenario.id).toBe(3);
        expect(scenario.leaderboardId).toBe(7);
        expect(scenario.name).toBe("Test");
        expect(scenario.initialStorms).toEqual([]);
        expect(scenario.initialCrews).toEqual([]);
        expect(scenario.initialState).toBeNull();
    });

    test("defaults the name to an empty string", () => {
        expect(new Scenario(1, 1).name).toBe("");
    });

    // FR-2E: the scenario keeps its initial state
    test("setInitialState stores the state", () => {
        const scenario = new Scenario(1, 1);
        const state: ScenarioState = {
            timePassed: 0,
            totalPercentRestored: 0,
            totalBudgetUsed: 0,
        };

        scenario.setInitialState(state);

        expect(scenario.initialState).toBe(state);
    });

    // FR-2E: the scenario keeps its initial crews
    test("setInitialCrews and getInitialCrews store and return the crews", () => {
        const scenario = new Scenario(1, 1);
        const crews = [new Crew("Crew1", undefined, 5, 20)];

        scenario.setInitialCrews(crews);

        expect(scenario.getInitialCrews()).toBe(crews);
        expect(scenario.getInitialCrews()[0].efficiency).toBe(5);
        expect(scenario.getInitialCrews()[0].cost).toBe(20);
    });

    // FR-2E: the scenario keeps its initial storms
    test("addStorm and getStorms store and return the storms", () => {
        const scenario = new Scenario(1, 1);
        const storm = new Storm("Storm1");

        scenario.addStorm(storm);

        expect(scenario.getStorms()).toEqual([storm]);
    });

    test("getStorms returns an empty list before any storms are loaded", () => {
        expect(new Scenario(1, 1).getStorms()).toEqual([]);
    });
});
