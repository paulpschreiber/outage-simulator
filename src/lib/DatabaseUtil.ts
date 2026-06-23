import { config } from "dotenv";
import { createPool } from "mariadb";

config();

export const DATABASE = createPool({
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME ?? "outage"
})