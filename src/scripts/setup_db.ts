import { DATABASE, DBConnection } from "../lib/DatabaseUtil.ts";
import { MariaDBQueryRunner } from "ts-sql-query/queryRunners/MariaDBQueryRunner.js";
import { tScenario } from "../schemas/tScenario.ts";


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

        const queryBuilder = new DBConnection(new MariaDBQueryRunner(conn));

        queryBuilder.insertInto(tScenario).set({
            name: "Test Scenario 1",
            leaderboardId: 1
        }).executeInsert();
        console.log("Inserted Test Scenario 1");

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