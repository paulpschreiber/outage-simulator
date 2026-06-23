import Scenario from "../classes/Scenario";
import { DATABASE } from "./DatabaseUtil";

export async function loadScenarioByID(id: number): Promise<Scenario | null> {
    const rows = await DATABASE.query(
        "SELECT id, name, leaderboard_id FROM scenario WHERE id = ?",
    [id]
    );

    if (rows.length === 0) {
        return null;
    }

    const scenarioRow = rows[0];

    const scenario = new Scenario();
    scenario.setScenario(scenarioRow.id, scenarioRow.name);

    return scenario
}