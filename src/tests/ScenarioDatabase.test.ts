import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import { DATABASE } from "../lib/DatabaseUtil";
import { loadScenarioByID } from "../lib/ScenarioRepo";

describe("Scenario database loading", () => {
    let testScenarioID: number | undefined;

    beforeAll(async () => {
        const result = await DATABASE.query(
            "INSERT INTO scenario (name, leaderboard_id) VALUES (?, ?)",
            ["Test Scenario from Database", null]
        );

        console.log("Insert result:", result);

        testScenarioID = Number(result.insertId);

        expect(Number.isNaN(testScenarioID)).toBe(false);
    })

    afterAll(async () => {
        if (testScenarioID !== undefined && !Number.isNaN(testScenarioID)) {
            await DATABASE.query("DELETE FROM scenario WHERE id = ?", [testScenarioID]);
        }
        await DATABASE.end();
    })

    test("load a stored scenario from DB", async () => {
        expect(testScenarioID).toBeDefined();
        expect(Number.isNaN(testScenarioID)).toBe(false);
        const scenario = await loadScenarioByID(testScenarioID as number);

            expect(scenario).not.toBeNull();
            expect(scenario?.id).toBe(testScenarioID);
            expect(scenario?.name).toBe("Test Scenario from Database")
    })
})