import { DBConnection, DATABASE } from "./DatabaseUtil.server";
import { MariaDBPoolQueryRunner } from "ts-sql-query/queryRunners/MariaDBPoolQueryRunner.js";

import Scenario from "../classes/Scenario";
import Crew from "../classes/Crew";
import Storm from "../classes/Storm";
import Point from "../classes/Point";

import { tScenario } from "../schemas/tScenario";
import { tCrew } from "../schemas/tCrew";
import { tStorm } from "../schemas/tStorm";
import { tScenarioInitialState } from "../schemas/tScenarioInitialState";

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