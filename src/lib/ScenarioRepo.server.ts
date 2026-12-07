import { DBConnection, DATABASE } from "./DatabaseUtil.server.ts";
import { MariaDBPoolQueryRunner } from "ts-sql-query/queryRunners/MariaDBPoolQueryRunner.js";

import Scenario from "../classes/Scenario.ts";
import Crew from "../classes/Crew.ts";
import Storm from "../classes/Storm.ts";
import Point from "../classes/Point.ts";

import { tScenario } from "../schemas/tScenario.ts";
import { tCrew } from "../schemas/tCrew.ts";
import { tStorm } from "../schemas/tStorm.ts";
import { tScenarioInitialState } from "../schemas/tScenarioInitialState.ts";

export async function loadScenarioByID(id: number): Promise<Scenario | null> {
    // Server action: the browser can call this, so reject anything that isn't a valid ID
    if (!Number.isInteger(id) || id < 1) {
        return null;
    }

    const queryBuilder = new DBConnection(
        new MariaDBPoolQueryRunner(DATABASE)
    );

    const scenarioRow = await queryBuilder
        .selectFrom(tScenario)
        .where(tScenario.id.equals(id))
        .select({
            id: tScenario.id,
            name: tScenario.name,
            leaderboardId: tScenario.leaderboardId,
        })
        .executeSelectNoneOrOne();

    if (scenarioRow === null) {
        return null;
    }

    const scenario = new Scenario(scenarioRow.id, scenarioRow.leaderboardId, scenarioRow.name);

    const crewRows = await queryBuilder
        .selectFrom(tCrew)
        .where(tCrew.scenarioId.equals(scenarioRow.id))
        .select({
            name: tCrew.name,
            locationX: tCrew.locationX,
            locationY: tCrew.locationY,
            efficiency: tCrew.efficiency,
            cost: tCrew.cost,
            isAvailable: tCrew.isAvailable,
        })
        .executeSelectMany();

    scenario.initialCrews = crewRows.map((crewRow) => {
        const location = new Point(
            crewRow.locationX,
            crewRow.locationY
        );

        const crew = new Crew(
            crewRow.name,
            location,
            crewRow.efficiency,
            crewRow.cost
        );

        crew.isAvailable = crewRow.isAvailable;

        return crew;
    });

    const stormRows = await queryBuilder
        .selectFrom(tStorm)
        .where(tStorm.scenarioId.equals(scenarioRow.id))
        .select({
            name: tStorm.name,
            size: tStorm.size,
            damage: tStorm.damage,
            populationAffected: tStorm.populationAffected,
            centerX: tStorm.centerX,
            centerY: tStorm.centerY,
            percentRestored: tStorm.percentRestored,
        })
        .executeSelectMany();

    scenario.initialStorms = stormRows.map((stormRow) => {
        const center = new Point(
            stormRow.centerX,
            stormRow.centerY
        );

        const storm = new Storm(
            stormRow.name,
            stormRow.size,
            stormRow.damage,
            stormRow.populationAffected,
            center
        );

        storm.percentRestored = stormRow.percentRestored;

        return storm;
    });

    const stateRow = await queryBuilder
        .selectFrom(tScenarioInitialState)
        .where(tScenarioInitialState.scenarioId.equals(scenarioRow.id))
        .select({
            timePassed: tScenarioInitialState.timePassed,
            totalPercentRestored: tScenarioInitialState.totalPercentRestored,
            totalBudgetUsed: tScenarioInitialState.totalBudgetUsed,
        })
        .executeSelectNoneOrOne();

    if (stateRow !== null) {
        scenario.initialState = {
            timePassed: stateRow.timePassed,
            totalPercentRestored: stateRow.totalPercentRestored,
            totalBudgetUsed: stateRow.totalBudgetUsed,
        };
    }

    return scenario;
}

// FR-1B: the scenario played when SCENARIO_NAME is not set
export const DEFAULT_SCENARIO_NAME = "Full Class Test Scenario";

// FR-1B: load the one scenario chosen by the SCENARIO_NAME environment variable.
// It is read on the server for each call, so changing .env and restarting the server is enough.
export async function loadSelectedScenario(): Promise<Scenario> {
    const scenarioName = process.env.SCENARIO_NAME?.trim() || DEFAULT_SCENARIO_NAME;

    const queryBuilder = new DBConnection(
        new MariaDBPoolQueryRunner(DATABASE)
    );

    const scenarioRow = await queryBuilder
        .selectFrom(tScenario)
        .where(tScenario.name.equals(scenarioName))
        .select({ id: tScenario.id })
        .executeSelectNoneOrOne();

    const scenario = scenarioRow === null ? null : await loadScenarioByID(scenarioRow.id);

    if (scenario === null) {
        const available = await queryBuilder
            .selectFrom(tScenario)
            .select({ name: tScenario.name })
            .executeSelectMany();

        throw new Error(
            `Scenario "${scenarioName}" was not found. Available scenarios: ${available.map((row) => row.name).join(", ")}`
        );
    }

    return scenario;
}
