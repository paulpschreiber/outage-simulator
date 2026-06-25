import { describe, test, expect, beforeAll, afterAll, jest } from "@jest/globals";
import { DATABASE } from "../lib/DatabaseUtil.server";
import { loadScenarioByID } from "../lib/ScenarioRepo";

jest.setTimeout(30000);

describe("Scenario database loading", () => {
    let testScenarioId: number | undefined;

    beforeAll(async () => {
        const rows = await DATABASE.query(
            "SELECT id FROM scenario WHERE name = ?",
            ["Test Scenario 1"]
        );

        expect(rows.length).toBeGreaterThan(0);

        testScenarioId = Number(rows[0].id);
        expect(Number.isNaN(testScenarioId)).toBe(false);
    });

    afterAll(async () => {
        await DATABASE.end();
    });

    test("load a stored scenario from DB", async () => {
        expect(testScenarioId).toBeDefined();

        const scenario = await loadScenarioByID(testScenarioId as number);

        expect(scenario).not.toBeNull();
        expect(scenario?.id).toBe(testScenarioId);
        expect(scenario?.name).toBe("Test Scenario 1");
    });
});