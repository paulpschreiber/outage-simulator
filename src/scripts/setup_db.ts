import { DATABASE, DBConnection } from "../lib/DatabaseUtil.server.ts";
import { MariaDBQueryRunner } from "ts-sql-query/queryRunners/MariaDBQueryRunner.js";
import { tScenario } from "../schemas/tScenario.ts";
import { tStorm } from "../schemas/tStorm.ts";
import { tCrew } from "../schemas/tCrew.ts";
import { tScenarioInitialState } from "../schemas/tScenarioInitialState.ts";
import { tLeaderboardEntry } from "../schemas/tLeaderboardEntry.ts";
import {promises as fs} from 'fs';

async function asyncFunction() {
    let conn;
    try { 
        // Acquire a connection from the connection pool
        conn = await DATABASE.getConnection();

        // Execute query to create a new database
        await conn.query("CREATE DATABASE IF NOT EXISTS outage");
        await conn.query("USE outage");
        console.log("Database created.");
        
        // Create tables from the external database definition.
        const databaseFile = "./src/scripts/database.json";
        const definition = JSON.parse(await fs.readFile(databaseFile, 'utf8'));

        for (const [tableName, tableDefinition] of Object.entries(definition.tables)) {
            const columns = Object.entries((tableDefinition as { columns: Record<string, string> }).columns)
                .map(([columnName, columnDefinition]) => `${columnName} ${columnDefinition}`)
                .join(",\n                        ");

            await conn.query(
                `CREATE TABLE IF NOT EXISTS ${tableName} (\n                        ${columns}\n                        )`
            );

            console.log(`${tableName} table created.`);
        }

        const queryBuilder = new DBConnection(new MariaDBQueryRunner(conn));

        await conn.query('DELETE FROM scenario_initial_state WHERE scenario_id NOT IN (SELECT id FROM scenario)');

        // Load test data from the external JSON definition.
        const testDataFile = "./src/scripts/test_data.json";
        const testData = JSON.parse(await fs.readFile(testDataFile, 'utf8'));

        // Delete old simple test scenario if it already exists
        const existingSimpleScenario = await queryBuilder
            .selectFrom(tScenario)
            .where(tScenario.name.equals(testData.simpleScenario.name))
            .select({
                id: tScenario.id
            })
            .executeSelectNoneOrOne();

        if (existingSimpleScenario !== null) {
            const scenarioId = existingSimpleScenario.id;
            
            await conn.query(
                "DELETE FROM scenario_initial_state WHERE scenario_id = ?",
                [scenarioId]
            );

            await conn.query(
                "DELETE FROM crew WHERE scenario_id = ?",
                [scenarioId]
            );

            await conn.query(
                "DELETE FROM storm WHERE scenario_id = ?",
                [scenarioId]
            );

            await conn.query(
                "DELETE FROM scenario WHERE id = ?",
                [scenarioId]
            );

            console.log("Existing Test Scenario 1 deleted");
        }

        await queryBuilder.insertInto(tScenario).set({
            name: testData.simpleScenario.name,
            leaderboardId: testData.simpleScenario.leaderboardId
        }).executeInsert();
        console.log(`Inserted ${testData.simpleScenario.name}`);

        // Delete old full class test scenario if it already exists
        const fullScenarioName = testData.fullScenario.name;

        const existingFullScenario = await queryBuilder
            .selectFrom(tScenario)
            .where(tScenario.name.equals(fullScenarioName))
            .select({
                id: tScenario.id
            })
            .executeSelectNoneOrOne();

        if (existingFullScenario !== null) {
            await conn.query("DELETE FROM scenario_initial_state WHERE scenario_id = ?", [existingFullScenario.id]);
            await conn.query("DELETE FROM crew WHERE scenario_id = ?", [existingFullScenario.id]);
            await conn.query("DELETE FROM storm WHERE scenario_id = ?", [existingFullScenario.id]);
            await conn.query("DELETE FROM scenario WHERE id = ?", [existingFullScenario.id]);

            console.log("Existing Full Class Test Scenario deleted.");
        }

        // Insert full scenario
        await queryBuilder.insertInto(tScenario).set({
            name: fullScenarioName,
            leaderboardId: testData.fullScenario.leaderboardId
        }).executeInsert();

        // Retrieve the actual ID assigned by MariaDB
        const insertedScenario = await queryBuilder
            .selectFrom(tScenario)
            .where(tScenario.name.equals(fullScenarioName))
            .select({
                id: tScenario.id
            })
            .executeSelectOne();

        const fullScenarioId = insertedScenario.id;

        console.log("Full scenario database ID:", fullScenarioId);

        // Insert storms for full scenario
        for (const storm of testData.fullScenario.storms) {
            await queryBuilder.insertInto(tStorm).set({
                scenarioId: fullScenarioId,
                name: storm.name,
                size: storm.size,
                damage: storm.damage,
                populationAffected: storm.populationAffected,
                centerX: storm.centerX,
                centerY: storm.centerY,
                percentRestored: storm.percentRestored
            }).executeInsert();
        }

        // Insert crews for full scenario
        for (const crew of testData.fullScenario.crews) {
            await queryBuilder.insertInto(tCrew).set({
                scenarioId: fullScenarioId,
                name: crew.name,
                locationX: crew.locationX,
                locationY: crew.locationY,
                efficiency: crew.efficiency,
                cost: crew.cost,
                isAvailable: crew.isAvailable
            }).executeInsert();
        }

        // Insert initial state for full scenario
        await queryBuilder.insertInto(tScenarioInitialState).set({
            scenarioId: fullScenarioId,
            timePassed: testData.fullScenario.initialState.timePassed,
            totalPercentRestored: testData.fullScenario.initialState.totalPercentRestored,
            totalBudgetUsed: testData.fullScenario.initialState.totalBudgetUsed
        }).executeInsert();

        console.log(`Inserted ${fullScenarioName}`);

        // Insert test leaderboard entries, replacing any earlier copies of the same test rows
        for (const entry of testData.leaderboardEntries) {
            await conn.query(
                "DELETE FROM leaderboard_entry WHERE leaderboard_id = ? AND name = ?",
                [entry.leaderboardId, entry.name]
            );

            await queryBuilder.insertInto(tLeaderboardEntry).set({
                leaderboard_id: entry.leaderboardId,
                name: entry.name,
                score: entry.score
            }).executeInsert();
        }

        console.log(`Inserted ${testData.leaderboardEntries.length} leaderboard entries.`);

    } catch (err) {
        // Print error
        console.log(err);
    } finally {
        // Release the connection back into the connection pool
        if (conn) await conn.release();
		DATABASE.end();
    }
}

asyncFunction();