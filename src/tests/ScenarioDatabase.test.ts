import { describe, test, expect, afterAll, afterEach } from "@jest/globals";
import { DATABASE, loadAllScenariosFromDB } from "../lib/DatabaseUtil.server";
import {
    DEFAULT_SCENARIO_NAME,
    loadScenarioByID,
    loadSelectedScenario,
} from "../lib/ScenarioRepo.server";


describe("Scenario database loading", () => {
    afterAll(async () => {
        await DATABASE.end();
    });

    test("loads full scenario data from the database into classes", async () => {
        const scenarios = await loadAllScenariosFromDB();

        const scenario = scenarios.find(
            (scenario) => scenario.name === "Full Class Test Scenario"
        );

        if (scenario === undefined) {
            throw new Error("Full Class Test Scenario was not found in the database.");
        }

        if (scenario.initialStorms === null) {
            throw new Error("Scenario loaded with null initialStorms.");
        }

        if (scenario.initialCrews === null) {
            throw new Error("Scenario loaded with null initialCrews.");
        }

        expect(scenario.name).toBe("Full Class Test Scenario");

        expect(scenario.initialStorms.length).toBe(2);
        expect(scenario.initialCrews.length).toBe(9);

        const Kalamazoostorm = scenario.initialStorms.find(
            (storm) => storm.name === "Kalamazoo Supercell"
        );

        const coldwaterStorm = scenario.initialStorms.find(
            (storm) => storm.name === "Coldwater thunderstorm"
        )

        if (Kalamazoostorm === undefined) {
            throw new Error("Kalamazoo Supercell was not loaded.");
        }

        if (coldwaterStorm === undefined) {
            throw new Error("Coldwater thunderstorm was not loaded.");
        }

        //Check all kalamazoo storm info
        expect(Kalamazoostorm.size).toBeCloseTo(25000.0);
        expect(Kalamazoostorm.damage).toBeCloseTo(0.40);
        expect(Kalamazoostorm.populationAffected).toBe(7485);
        expect(Kalamazoostorm.center.x).toBe(42.292570406949);
        expect(Kalamazoostorm.center.y).toBe(-85.58655050912972);

        //Check all coldwater storm info
        expect(coldwaterStorm.size).toBeCloseTo(15000.0);
        expect(coldwaterStorm.damage).toBeCloseTo(0.15);
        expect(coldwaterStorm.populationAffected).toBe(948);
        expect(coldwaterStorm.center.x).toBeCloseTo(41.9403);
        expect(coldwaterStorm.center.y).toBeCloseTo(-85.0005);



        const grandRapidsCrew = scenario.initialCrews.find(
            (crew) => crew.name === "Grand Rapids Crew"
        );

        const lansingCrew = scenario.initialCrews.find(
            (crew) => crew.name === "Lansing Crew"
        );

        const jacksonCrew = scenario.initialCrews.find(
            (crew) => crew.name === "Jackson Crew"
        );

        const southBendCrew = scenario.initialCrews.find(
            (crew) => crew.name === "South Bend Crew"
        );

        if (grandRapidsCrew === undefined) {
            throw new Error("Grand Rapids Crew was not loaded.");
        }

        if (lansingCrew === undefined) {
            throw new Error("Lansing Crew was not loaded.");
        }

        if (jacksonCrew === undefined) {
            throw new Error("Jackson Crew was not loaded.");
        }

        if (southBendCrew === undefined) {
            throw new Error("South Bend Crew was not loaded.");
        }

        expect(grandRapidsCrew.location.x).toBeCloseTo(42.9634);
        expect(grandRapidsCrew.location.y).toBeCloseTo(-85.6681);
        expect(grandRapidsCrew.efficiency).toBeCloseTo(45.0);
        expect(grandRapidsCrew.cost).toBeCloseTo(1000.0);

        expect(lansingCrew.location.x).toBeCloseTo(42.7325);
        expect(lansingCrew.location.y).toBeCloseTo(-84.5555);
        expect(lansingCrew.efficiency).toBeCloseTo(50.0);
        expect(lansingCrew.cost).toBeCloseTo(1100.0);

        expect(jacksonCrew.location.x).toBeCloseTo(42.2459);
        expect(jacksonCrew.location.y).toBeCloseTo(-84.4013);
        expect(jacksonCrew.efficiency).toBeCloseTo(50.0);
        expect(jacksonCrew.cost).toBeCloseTo(1200.0);

        expect(southBendCrew.location.x).toBeCloseTo(41.6764);
        expect(southBendCrew.location.y).toBeCloseTo(-86.2520);
        expect(southBendCrew.efficiency).toBeCloseTo(65.0);
        expect(southBendCrew.cost).toBeCloseTo(2100.0);
    });

    // FR-2E: a single scenario can be loaded by its ID
    test("loadScenarioByID loads the scenario with its storms, crews and initial state", async () => {
        const scenarios = await loadAllScenariosFromDB();
        const listed = scenarios.find(
            (scenario) => scenario.name === "Full Class Test Scenario"
        );

        if (listed === undefined) {
            throw new Error("Full Class Test Scenario was not found in the database.");
        }

        const scenario = await loadScenarioByID(listed.id);

        if (scenario === null) {
            throw new Error("loadScenarioByID did not load the scenario's storms.");
        }

        expect(scenario.id).toBe(listed.id);
        expect(scenario.name).toBe("Full Class Test Scenario");
        expect(scenario.leaderboardId).toBe(listed.leaderboardId);
        expect(scenario.initialStorms.length).toBe(2);
        expect(scenario.initialCrews.length).toBe(9);

        const kalamazooStorm = scenario.initialStorms.find(
            (storm) => storm.name === "Kalamazoo Supercell"
        );
        expect(kalamazooStorm?.percentRestored).toBeCloseTo(0.25);

        for (const crew of scenario.initialCrews) {
            expect(typeof crew.isAvailable).toBe("boolean");
        }

        expect(scenario.initialState).not.toBeNull();
        expect(typeof scenario.initialState?.timePassed).toBe("number");
        expect(typeof scenario.initialState?.totalPercentRestored).toBe("number");
        expect(typeof scenario.initialState?.totalBudgetUsed).toBe("number");
    });

    test("loadScenarioByID returns null for an ID that doesn't exist", async () => {
        // A valid ID far above any seeded scenario, so the query runs and finds nothing
        expect(await loadScenarioByID(2147483647)).toBeNull();
    });

    // Server action input check: invalid IDs are rejected before querying
    test.each([
        ["a negative ID", -1],
        ["zero", 0],
        ["a non-integer ID", 1.5],
        ["NaN", Number.NaN],
    ])("loadScenarioByID returns null for %s", async (_label, id) => {
        expect(await loadScenarioByID(id)).toBeNull();
    });

    describe("loadSelectedScenario", () => {
        const originalScenarioName = process.env.SCENARIO_NAME;

        afterEach(() => {
            if (originalScenarioName === undefined) {
                delete process.env.SCENARIO_NAME;
            } else {
                process.env.SCENARIO_NAME = originalScenarioName;
            }
        });

        // FR-1B: with no SCENARIO_NAME, the default scenario is played
        test.each([
            ["unset", undefined],
            ["blank", "   "],
        ])("loads the default scenario when SCENARIO_NAME is %s", async (_label, value) => {
            if (value === undefined) {
                delete process.env.SCENARIO_NAME;
            } else {
                process.env.SCENARIO_NAME = value;
            }

            const scenario = await loadSelectedScenario();

            expect(scenario.name).toBe(DEFAULT_SCENARIO_NAME);
        });

        // FR-1B: SCENARIO_NAME chooses which scenario is played
        test("loads the scenario named by SCENARIO_NAME", async () => {
            process.env.SCENARIO_NAME = "Full Class Test Scenario";

            const scenario = await loadSelectedScenario();

            expect(scenario.name).toBe("Full Class Test Scenario");
            expect(scenario.initialStorms.length).toBe(2);
            expect(scenario.initialCrews.length).toBe(9);
        });

        test("loads a different scenario when SCENARIO_NAME names it", async () => {
            process.env.SCENARIO_NAME = "Test Scenario 1";

            const scenario = await loadSelectedScenario();

            expect(scenario.name).toBe("Test Scenario 1");
        });

        test("rejects a SCENARIO_NAME that isn't in the database", async () => {
            process.env.SCENARIO_NAME = "No Such Scenario";

            await expect(loadSelectedScenario()).rejects.toThrow(
                /Scenario "No Such Scenario" was not found\. Available scenarios: .*Full Class Test Scenario/
            );
        });
    });
});
