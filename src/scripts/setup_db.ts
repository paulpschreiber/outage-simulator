import { DATABASE } from "../lib/DatabaseUtil.ts";

async function asyncFunction() {
    let conn;
    try { 
        // Acquire a connection from the connection pool
        conn = await DATABASE.getConnection();

        // Execute query to create a new database
        await conn.query("CREATE DATABASE IF NOT EXISTS outage");
        console.log("Database created.");

        // Execute query to create a new table
        await conn.query("CREATE TABLE IF NOT EXISTS outage.scenario ( \
                        id INT(11) unsigned NOT NULL AUTO_INCREMENT, \
                        name VARCHAR(50) NOT NULL, \
                        FOREIGN KEY leaderboard_id REFERENCES outage.leaderboard(id) NOT NULL, \
                        PRIMARY KEY (id))");
        console.log("Scenarios table created.");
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