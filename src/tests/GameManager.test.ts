import {describe, test, expect, jest, afterEach} from "@jest/globals";

import GameManager from "../classes/GameManager";
import Storm from "../classes/Storm";
import Crew from "../classes/Crew"
import Point from "../classes/Point";

describe ("GameManager", () => {
    test("Defualt values", () => {
        const manager = new GameManager();

        expect(manager.timePassed).toBe(0.0);
        expect(manager.totalPercentRestored).toBe(0.0);
        expect(manager.crewList).toEqual([]);
        expect(manager.stormStates).toEqual([]);
        expect(manager.totalBudgetUsed).toBe(0.0);
        expect(manager.scenarioRunning).toBe(false);
    })

    //Tests FR-1A: Scenario is actually running
    test("scenarioStart sets scenarioRunning to true", () => {
        const manager = new GameManager();

        manager.scenarioStart();

        expect(manager.scenarioRunning).toBe(true);
    })

    test("scenarioEnd sets scenarioRunning to false", () => {
        const manager = new GameManager();

        manager.scenarioStart();
        manager.scenarioEnd();

        expect(manager.scenarioRunning).toBe(false);
    })

    //Test FR-3D-2: verify calcTotalPercent keeps track of restoration percentage
    test("calcTotalPercent returns the restored percentage for a given storm", () => {
        const manager = new GameManager();

        // Restoration is measured against the storm's initial population
        const storm = new Storm("Test Storm", 0, 0.25, 1000);
        storm.populationAffected = 500;
        storm.percentRestored = 0.5;

        manager.stormStates = [storm];

        expect(manager.calcTotalPercent()).toBe(50.0);
    })

    //Test FR-3D-2: keep a concurrent progress percentage
    test("ScenarioUpdate updates totalPercentRestored", () => {
        const manager = new GameManager();

        // Zero damage keeps popup outage discovery from randomly adding storms
        const storm = new Storm("Storm", 0, 0, 1000);
        storm.populationAffected = 500;
        storm.percentRestored = 0.5;

        manager.stormStates = [storm];

        manager.scenarioStart();
        manager.scenarioUpdate([]);

        expect(manager.totalPercentRestored).toBe(50.0);
    })

    //Test FR-1F and FR-3A: system keeps track of Crews attributes
    test("crewlist stores crews", () => {
        const manager = new GameManager();
        const crew = new Crew("Crew1");

        manager.crewList = [crew];

        expect(manager.crewList.length).toBe(1);
        expect(manager.crewList[0]).toBe(crew);
        expect(manager.crewList[0].name).toBe("Crew1");
    })
})

describe("GameManager.scenarioUpdate", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // Zero damage keeps popup outage discovery from adding storms
    function makeStorm(name: string, population: number, damage = 0): Storm {
        return new Storm(name, 10000, damage, population, new Point(43, -84));
    }

    function makeCrew(name: string, stormName: string, efficiency: number, cost: number): Crew {
        const crew = new Crew(name, new Point(43, -84), efficiency, cost);
        crew.assignedStormName = stormName;
        crew.isAvailable = false;
        return crew;
    }

    function startedManager(storms: Storm[], crews: Crew[] = []): GameManager {
        const manager = new GameManager();
        manager.stormStates = storms;
        manager.crewList = crews;
        manager.scenarioStart();
        return manager;
    }

    //Test FR-1A: nothing changes while the scenario isn't running
    test("does nothing when the scenario isn't running", () => {
        const manager = new GameManager();
        manager.stormStates = [makeStorm("S", 100)];
        manager.crewList = [makeCrew("C1", "S", 10, 300)];

        manager.scenarioUpdate(["C1"]);

        expect(manager.timePassed).toBe(0);
        expect(manager.stormStates[0].populationAffected).toBe(100);
        expect(manager.totalBudgetUsed).toBe(0);
    })

    //Test FR-1E and FR-3C: working crews restore customers and add cost
    test("working crews restore their storm and add to the budget", () => {
        const manager = startedManager(
            [makeStorm("S", 100)],
            [makeCrew("C1", "S", 10, 300), makeCrew("C2", "S", 5, 600)],
        );

        manager.scenarioUpdate(["C1", "C2"]);

        const storm = manager.stormStates[0];
        expect(storm).toBeInstanceOf(Storm);
        expect(storm.populationAffected).toBe(85);
        expect(storm.percentRestored).toBeCloseTo(0.15, 10);
        expect(manager.totalCustomersRestored).toBe(15);
        // cost / 30 for each working crew
        expect(manager.totalBudgetUsed).toBeCloseTo(300 / 30 + 600 / 30, 10);
        expect(manager.timePassed).toBe(1);
    })

    //Test FR-5D: crews that haven't arrived don't work or cost money
    test("ignores crews that are not in workingCrewNames", () => {
        const manager = startedManager(
            [makeStorm("S", 100)],
            [makeCrew("C1", "S", 10, 300)],
        );

        manager.scenarioUpdate([]);

        expect(manager.stormStates[0].populationAffected).toBe(100);
        expect(manager.totalBudgetUsed).toBe(0);
    })

    //Test FR-3C: crews only work on the storm they are assigned to
    test("ignores working crews assigned to a different storm", () => {
        const manager = startedManager(
            [makeStorm("S", 100), makeStorm("Other", 100)],
            [makeCrew("C1", "Other", 10, 300)],
        );

        manager.scenarioUpdate(["C1"]);

        expect(manager.stormStates[0].populationAffected).toBe(100);
        expect(manager.stormStates[1].populationAffected).toBe(90);
    })

    test("never lowers a storm's population below zero", () => {
        const manager = startedManager(
            [makeStorm("S", 100)],
            [makeCrew("C1", "S", 500, 300)],
        );

        manager.scenarioUpdate(["C1"]);

        const storm = manager.stormStates[0];
        expect(storm.populationAffected).toBe(0);
        expect(storm.percentRestored).toBe(1);
        expect(manager.totalCustomersRestored).toBe(100);
    })

    test("does not charge for crews on a storm that is already restored", () => {
        const storm = makeStorm("S", 100);
        storm.populationAffected = 0;
        const manager = startedManager([storm], [makeCrew("C1", "S", 10, 300)]);

        manager.scenarioUpdate(["C1"]);

        expect(manager.totalBudgetUsed).toBe(0);
        expect(manager.totalCustomersRestored).toBe(0);
    })

    test("treats a storm with no initial population as fully restored", () => {
        const storm = makeStorm("S", 0);
        storm.populationAffected = 50;
        const manager = startedManager([storm], [makeCrew("C1", "S", 10, 300)]);

        manager.scenarioUpdate(["C1"]);

        expect(manager.stormStates[0].percentRestored).toBe(1);
    })

    //Test FR-6A: pop-up outages are added to the storm list
    test("adds discovered pop-up outages to the storms", () => {
        jest.spyOn(Math, "random").mockReturnValue(0);
        const storm = makeStorm("S", 1000, 1);
        storm.percentRestored = 0.3;
        const manager = startedManager([storm]);

        manager.scenarioUpdate([]);

        expect(manager.stormStates).toHaveLength(2);
        expect(manager.stormStates[1].isPopupOutage).toBe(true);
    })

    //Test FR-6E: a storm at 75% restored spawns a new main storm
    test("adds a new main storm when a storm reaches 75% restored", () => {
        const storm = makeStorm("S", 1000);
        storm.percentRestored = 0.8;
        const manager = startedManager([storm]);

        manager.scenarioUpdate([]);

        expect(manager.stormStates).toHaveLength(2);
        expect(manager.stormStates[1].isPopupOutage).toBe(false);
        expect(manager.stormStates[1].name).not.toBe("S");
    })

    //Test FR-1A: the scenario ends when the time limit is reached
    test("ends the scenario when the time limit is reached", () => {
        const manager = startedManager([makeStorm("S", 100)]);
        manager.timePassed = manager.simulationDuration - 1;

        manager.scenarioUpdate([]);

        expect(manager.timePassed).toBe(manager.simulationDuration);
        expect(manager.scenarioRunning).toBe(false);
    })

    test("keeps running before the time limit", () => {
        const manager = startedManager([makeStorm("S", 100)]);

        manager.scenarioUpdate([]);

        expect(manager.scenarioRunning).toBe(true);
    })
})

describe("GameManager.calcTotalPercent", () => {
    test("returns 0 when there are no storms", () => {
        expect(new GameManager().calcTotalPercent()).toBe(0);
    })

    test("returns 100 when no storm affected anyone", () => {
        const manager = new GameManager();
        manager.stormStates = [new Storm("Empty")];

        expect(manager.calcTotalPercent()).toBe(100);
    })

    test("weights restoration by each storm's population", () => {
        const manager = new GameManager();
        const big = new Storm("Big", 0, 0, 900);
        const small = new Storm("Small", 0, 0, 100);
        big.populationAffected = 900;
        small.populationAffected = 0;
        manager.stormStates = [big, small];

        expect(manager.calcTotalPercent()).toBeCloseTo(10, 10);
    })
})
