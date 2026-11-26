import { config } from "dotenv";
import { createPool } from "mariadb";
import { MariaDBConnection } from "ts-sql-query/connections/MariaDBConnection.js";
import { MariaDBPoolQueryRunner } from "ts-sql-query/queryRunners/MariaDBPoolQueryRunner.js";

import { tScenario } from "../schemas/tScenario";
import { tCrew } from "../schemas/tCrew";
import { tStorm } from "../schemas/tStorm";
import { tLeaderboardEntry } from "../schemas/tLeaderboardEntry";

import Scenario from "../classes/Scenario";
import Crew from "../classes/Crew";
import Point from "../classes/Point";
import Storm from "../classes/Storm";
import LeaderboardEntry from "../classes/LeaderboardEntry";

config();

export const DATABASE = createPool({
  host: process.env.DB_HOST,
  port: 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? "outage",
});

export class DBConnection extends MariaDBConnection<"DBConnection"> {}

export async function loadLeaderboardEntriesFromDB(leaderboardId : number): Promise<LeaderboardEntry[]> {
    const queryBuilder = new DBConnection(new MariaDBPoolQueryRunner(DATABASE));

    const rows = await queryBuilder
      .selectFrom(tLeaderboardEntry)
      .select({
        leaderboard_id: tLeaderboardEntry.leaderboard_id,
        name: tLeaderboardEntry.name,
        score: tLeaderboardEntry.score,
      })
      .where(tLeaderboardEntry.leaderboard_id.equals(leaderboardId))
      .orderBy("score", "desc")
      .executeSelectMany();

    return rows.map(row => new LeaderboardEntry(row.name, row.score));
}

export async function loadAllScenariosFromDB() : Promise<Scenario[]> {
    const queryBuilder = new DBConnection(new MariaDBPoolQueryRunner(DATABASE));
    
    let scenarioObjects = await Promise.resolve(queryBuilder
      .selectFrom(tScenario)
      .select({
        id: tScenario.id,
        name: tScenario.name,
        leaderboardId: tScenario.leaderboardId,
      })
      .executeSelectMany());

    let scenarios = scenarioObjects.map(scenario => new Scenario(scenario.id, scenario.leaderboardId, scenario.name));

    for (const [index, scenario] of scenarios.entries()) {
        let crewObjects = await Promise.resolve(queryBuilder.selectFrom(tCrew).where(tCrew.scenarioId.equals(scenario.id)).select({
            name: tCrew.name,
            locationX: tCrew.locationX,
            locationY: tCrew.locationY,
            efficiency: tCrew.efficiency,
            cost: tCrew.cost
        }).executeSelectMany());

        scenarios[index].initialCrews = crewObjects.map(crew => new Crew(crew.name, new Point(crew.locationX, crew.locationY), crew.efficiency, crew.cost));

        let stormObjects = await Promise.resolve(queryBuilder.selectFrom(tStorm).where(tStorm.scenarioId.equals(scenario.id)).select({
          name: tStorm.name,
          size: tStorm.size,
          damage: tStorm.damage,
          populationAffected: tStorm.populationAffected,
          centerX: tStorm.centerX,
          centerY: tStorm.centerY
        }).executeSelectMany());

        scenarios[index].initialStorms = stormObjects.map(storm => new Storm(storm.name, storm.size, storm.damage, storm.populationAffected, new Point(storm.centerX, storm.centerY)));
    }

    return scenarios;
}