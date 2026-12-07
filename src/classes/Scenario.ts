import Crew from "./Crew.ts";
import Storm from "./Storm.ts";

export type LeaderboardEntry = {
    name: string;
    restorationTime: number;
    resourcesUsed: number;
}

export type ScenarioState = {
    timePassed: number;
    totalPercentRestored: number;
    totalBudgetUsed: number;
}

export default class Scenario {//this entire class is filled with things we never wrote down which is crazy for a glorified data class
    id: number;

    name: string;


    leaderboardId: number;
    initialStorms: Storm[] | null;
    initialCrews: Crew[];
    initialState: ScenarioState | null;

    constructor(id: number, leaderboard_id: number, name?: string) {
        
        this.id = id;
        this.name = name ?? "";
        this.leaderboardId = leaderboard_id;
        this.initialStorms = null;
        this.initialCrews = [];
        this.initialState = null;
    }

    //FR-1B-1: Each scenario will have its own initial state
    setInitialState(state: ScenarioState): void {
        this.initialState = state;
    }
    //FR-1B: System Shall have different selectable storm scenarios
    addStorm(storm: Storm): void {
        this.initialStorms?.push(storm);
    }

    //FR-1B-2: each scenario will have its own set of crews
    setInitialCrews(crews: Crew[]): void {
        this.initialCrews = crews;
    }
    getStorms(): Storm[] | null {
        return this.initialStorms;
    }

    getInitialCrews(): Crew[] {
        return this.initialCrews;
    }
}
