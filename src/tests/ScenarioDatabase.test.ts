import { describe, test, expect, afterAll } from "@jest/globals";
import { DATABASE, loadAllScenariosFromDB } from "../lib/DatabaseUtil.server";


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
        expect(scenario.initialCrews.length).toBe(7);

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
        expect(grandRapidsCrew.efficiency).toBeCloseTo(10.0);
        expect(grandRapidsCrew.cost).toBeCloseTo(1000.0);

        expect(lansingCrew.location.x).toBeCloseTo(42.7325);
        expect(lansingCrew.location.y).toBeCloseTo(-84.5555);
        expect(lansingCrew.efficiency).toBeCloseTo(11.0);
        expect(lansingCrew.cost).toBeCloseTo(1100.0);

        expect(jacksonCrew.location.x).toBeCloseTo(42.2459);
        expect(jacksonCrew.location.y).toBeCloseTo(-84.4013);
        expect(jacksonCrew.efficiency).toBeCloseTo(12.0);
        expect(jacksonCrew.cost).toBeCloseTo(1200.0);

        expect(southBendCrew.location.x).toBeCloseTo(41.6764);
        expect(southBendCrew.location.y).toBeCloseTo(-86.2520);
        expect(southBendCrew.efficiency).toBeCloseTo(15.0);
        expect(southBendCrew.cost).toBeCloseTo(2100.0);
    });
});