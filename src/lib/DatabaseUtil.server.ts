import { config } from "dotenv";
import { createPool } from "mariadb";
import { MariaDBConnection } from "ts-sql-query/connections/MariaDBConnection.js";
import { MariaDBPoolQueryRunner } from "ts-sql-query/queryRunners/MariaDBPoolQueryRunner.js";

import { tScenario } from "../schemas/tScenario.ts";
import { tCrew } from "../schemas/tCrew.ts";
import { tStorm } from "../schemas/tStorm.ts";
import { tLeaderboardEntry } from "../schemas/tLeaderboardEntry.ts";

import Scenario from "../classes/Scenario.ts";
import Crew from "../classes/Crew.ts";
import Point from "../classes/Point.ts";
import Storm from "../classes/Storm.ts";
import LeaderboardEntry from "../classes/LeaderboardEntry.ts";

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


export async function submitLeaderboardScore(
    leaderboardId: number,
    playerName: string,
    score: number
): Promise<boolean> {

    const name = playerName.trim();

    // Validate the submission
    if (
        !Number.isInteger(leaderboardId) ||
        leaderboardId < 1 ||
        !Number.isInteger(score) ||
        score < 100 ||
        name.length < 1 ||
        name.length > 40
    ) {
        throw new Error("Invalid leaderboard submission.");
    }

    const conn = await DATABASE.getConnection();

    // Prevent simultaneous submissions from modifying
    // the same leaderboard at the same time.
    const lockName = `leaderboard_${leaderboardId}`;
    let lockAcquired = false;

    try {
        const lockResult = await conn.query(
            "SELECT GET_LOCK(?, 10) AS acquired",
            [lockName]
        );

        if (Number(lockResult[0]?.acquired) !== 1) {
            throw new Error("Leaderboard is busy. Please try again.");
        }

        lockAcquired = true;

        await conn.beginTransaction();

        try {
            // Get current scores in descending order
            const existingEntries = await conn.query(
                `SELECT id, score
                 FROM leaderboard_entry
                 WHERE leaderboard_id = ?
                 ORDER BY score DESC, id ASC`,
                [leaderboardId]
            );

            // A full leaderboard requires beating fifth place
            const qualifies =
                existingEntries.length < 5 ||
                score > Number(existingEntries[4].score);

            if (!qualifies) {
                await conn.rollback();
                return false;
            }

            // Save the new entry
            await conn.query(
                `INSERT INTO leaderboard_entry
                 (leaderboard_id, name, score)
                 VALUES (?, ?, ?)`,
                [leaderboardId, name, score]
            );

            // Retrieve the updated rankings
            const updatedEntries = await conn.query(
                `SELECT id
                 FROM leaderboard_entry
                 WHERE leaderboard_id = ?
                 ORDER BY score DESC, id ASC`,
                [leaderboardId]
            );

            // Remove every entry ranked below fifth place
            const idsToRemove = updatedEntries
                .slice(5)
                .map((entry: { id: number }) => entry.id);

            if (idsToRemove.length > 0) {
                const placeholders = idsToRemove
                    .map(() => "?")
                    .join(", ");

                await conn.query(
                    `DELETE FROM leaderboard_entry
                     WHERE id IN (${placeholders})`,
                    idsToRemove
                );
            }

            await conn.commit();
            return true;

        } catch (error) {
            await conn.rollback();
            throw error;
        }

    } finally {
        if (lockAcquired) {
            try {
                await conn.query(
                    "SELECT RELEASE_LOCK(?)",
                    [lockName]
                );
            } finally {
                await conn.release();
            }
        } else {
            await conn.release();
        }
    }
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