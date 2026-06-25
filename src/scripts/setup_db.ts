import { DATABASE, DBConnection } from "../lib/DatabaseUtil.server.ts";
import { MariaDBQueryRunner } from "ts-sql-query/queryRunners/MariaDBQueryRunner.js";
import { tScenario } from "../schemas/tScenario.ts";
import { tStorm } from "../schemas/tStorm.ts";
import { tCrew } from "../schemas/tCrew.ts";
import { tScenarioInitialState } from "../schemas/tScenarioInitialState.ts";

async function asyncFunction() {
    let conn;
    try { 
        // Acquire a connection from the connection pool
        conn = await DATABASE.getConnection();

        // Execute query to create a new database
        await conn.query("CREATE DATABASE IF NOT EXISTS outage");
        await conn.query("USE outage");
        console.log("Database created.");
        
        // Execute query to create scenario table
        await conn.query("CREATE TABLE IF NOT EXISTS scenario ( \
                        id INT AUTO_INCREMENT PRIMARY KEY, \
                        name VARCHAR(255) NOT NULL, \
                        leaderboard_id INT \
                        )");
        console.log("Scenarios table created.");

        // Execute query to create leaderboards table
        await conn.query("CREATE TABLE IF NOT EXISTS leaderboard_entry ( \
                        id INT AUTO_INCREMENT PRIMARY KEY, \
                        name VARCHAR(255) NOT NULL \
                        )");

        console.log("Leaderboard table created.");

        // Execute query to create storm table
        await conn.query("CREATE TABLE IF NOT EXISTS storm ( \
                        id INT AUTO_INCREMENT PRIMARY KEY, \
                        scenario_id INT NOT NULL, \
                        name VARCHAR(255) NOT NULL, \
                        size DOUBLE NOT NULL, \
                        damage DOUBLE NOT NULL, \
                        population_affected INT NOT NULL, \
                        center_x DOUBLE NOT NULL, \
                        center_y DOUBLE NOT NULL, \
                        percent_restored DOUBLE NOT NULL DEFAULT 0 \
                        )");
        console.log("Storm table created.");

        // Execute query to create crew table
        await conn.query("CREATE TABLE IF NOT EXISTS crew ( \
                        id INT AUTO_INCREMENT PRIMARY KEY, \
                        scenario_id INT NOT NULL, \
                        name VARCHAR(255) NOT NULL, \
                        location_x DOUBLE NOT NULL, \
                        location_y DOUBLE NOT NULL, \
                        efficiency DOUBLE NOT NULL, \
                        cost DOUBLE NOT NULL, \
                        is_available BOOLEAN NOT NULL DEFAULT TRUE \
                        )");
        console.log("Crew table created.");


        // Execute query to create scenario initial state table
        await conn.query("CREATE TABLE IF NOT EXISTS scenario_initial_state ( \
                        scenario_id INT PRIMARY KEY, \
                        time_passed DOUBLE NOT NULL, \
                        total_percent_restored DOUBLE NOT NULL, \
                        total_budget_used DOUBLE NOT NULL \
                        )");
        console.log("Scenario initial state table created.");


        const queryBuilder = new DBConnection(new MariaDBQueryRunner(conn));

        // Delete old simple test scenario if it already exists
        const existingSimpleScenario = await queryBuilder
            .selectFrom(tScenario)
            .where(tScenario.name.equals("Test Scenario 1"))
            .select({
                id: tScenario.id
            })
            .executeSelectNoneOrOne();

        if (existingSimpleScenario !== null) {
            await conn.query("DELETE FROM scenario WHERE id = ?", [existingSimpleScenario.id]);
        }


        await queryBuilder.insertInto(tScenario).set({
            name: "Test Scenario 1",
            leaderboardId: 1
        }).executeInsert();
        console.log("Inserted Test Scenario 1");

        // Delete old full class test scenario if it already exists
        const fullScenarioName = "Full Class Test Scenario";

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
        const fullScenarioId = await queryBuilder.insertInto(tScenario).set({
            name: fullScenarioName,
            leaderboardId: 1
        }).executeInsert();

        // Insert storm for full scenario
        await queryBuilder.insertInto(tStorm).set({
            scenarioId: fullScenarioId,
            name: "Test Ice Storm",
            size: 25.0,
            damage: 0.40,
            populationAffected: 10000,
            centerX: 44.0,
            centerY: -84.0,
            percentRestored: 0.25
        }).executeInsert();

        // Insert first crew for full scenario
        await queryBuilder.insertInto(tCrew).set({
            scenarioId: fullScenarioId,
            name: "Crew A",
            locationX: 44.0,
            locationY: -84.0,
            efficiency: 10.0,
            cost: 1000.0,
            isAvailable: true
        }).executeInsert();

        // Insert second crew for full scenario
        await queryBuilder.insertInto(tCrew).set({
            scenarioId: fullScenarioId,
            name: "Crew B",
            locationX: 43.0,
            locationY: -85.0,
            efficiency: 15.0,
            cost: 1500.0,
            isAvailable: false
        }).executeInsert();

        // Insert initial state for full scenario
        await queryBuilder.insertInto(tScenarioInitialState).set({
            scenarioId: fullScenarioId,
            timePassed: 0.0,
            totalPercentRestored: 0.0,
            totalBudgetUsed: 0.0
        }).executeInsert();

        console.log("Inserted Full Class Test Scenario");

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