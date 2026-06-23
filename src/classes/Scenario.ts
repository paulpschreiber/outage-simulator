import Crew from "./Crew";
import Storm from "./Storm";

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
    id: number | null;

    name: string;


    leaderboardRecords: LeaderboardEntry[];
    stormUsed: Storm | null;
    initialCrews: Crew[];
    initialState: ScenarioState | null;

    constructor() {
        
        this.id = null;
        this.name = "";
        this.leaderboardRecords = []
        this.stormUsed = null;
        this.initialCrews = [];
        this.initialState = null;
    }

    setScenario(id: number, name: string): void {
        this.id = id;
        this.name = name;
    }
    
    //FR-1C & FR-2A: each scenario will contain a seperate leaderboard
    addLeaderboardRecord(record: LeaderboardEntry): void {
        this.leaderboardRecords.push(record);
    }

    //FR-1B-1: Each scenario will have its own initial state
    setInitialState(state: ScenarioState): void {
        this.initialState = state;
    }
    //FR-1B: System Shall have different selectable storm scenarios
    setStormUsed(storm: Storm): void {
        this.stormUsed = storm;
    }

    //FR-1B-2: each scenario will have its own set of crews
    setInitialCrews(crews: Crew[]): void {
        this.initialCrews = crews;
    }
    getStormUsed(): Storm | null {
        return this.stormUsed;
    }

    getInitialCrews(): Crew[] {
        return this.initialCrews;
    }
}
