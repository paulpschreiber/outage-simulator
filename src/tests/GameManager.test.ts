import {describe, test, expect} from "@jest/globals";

import GameManager from "../classes/GameManager";
import Storm from "../classes/Storm";
import Crew from "../classes/Crew"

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

    test("LoadScenarioFromDatabase returns false for now, not implemented", () => {
        const manager = new GameManager();

        expect(manager.loadScenarioFromDataBase("test/path")).toBe(false)
    })
})
