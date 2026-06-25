import { Table } from "ts-sql-query/Table.js";
import type { DBConnection } from "../lib/DatabaseUtil.server.ts";

class TScenarioInitialState extends Table<DBConnection, "TScenarioInitialState"> {
    scenarioId = this.primaryKey("scenario_id", "int");
    timePassed = this.column("time_passed", "double");
    totalPercentRestored = this.column("total_percent_restored", "double");
    totalBudgetUsed = this.column("total_budget_used", "double");

    constructor() {
        super("scenario_initial_state");
    }
}

export const tScenarioInitialState = new TScenarioInitialState();