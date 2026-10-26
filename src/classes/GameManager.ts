import Crew from "./Crew";
import Storm from "./Storm";

export default class GameManager {
    timePassed: number;
    totalPercentRestored: number;
    //currentScenario: Scenario; //implemented after Scenario is complete
    crewList: Array<Crew>;
    stormStates: Array<Storm>;
    totalBudgetUsed: number;
    scenarioRunning: boolean;


    constructor() {
        this.timePassed = 0.0;
        this.totalPercentRestored = 0.0;
        this.crewList = [];
        this.stormStates = [];
        this.totalBudgetUsed = 0;
        this.scenarioRunning = false;
    }

    loadScenarioFromDataBase(path:string) :boolean {
        //no database yet, return false
        return false;
    }

    //FR-1A: system allows users to run the simulator
    scenarioStart(): void {
        this.scenarioRunning = true;
    }

    //FR-3D-1: system shall keep track of calculated number of outages at a given time
    scenarioUpdate(workingCrewNames: string[]): void {
        if (!this.scenarioRunning) {
            return;
        }

        this.timePassed += 1;

        this.stormStates = this.stormStates.map((storm) => {

            const workingCrews = this.crewList.filter(
                (crew) =>
                    crew.assignedStormName === storm.name &&
                    workingCrewNames.includes(crew.name)
            );

            const totalEfficiency = workingCrews.reduce(
                (sum, crew) => sum + crew.efficiency,
                0
            );

            if (totalEfficiency === 0 || storm.percentRestored >= 1) {
                return storm;
            }

            return Object.assign(
                Object.create(Object.getPrototypeOf(storm)),
                storm,
                {
                    percentRestored: Math.min(
                        1,
                        storm.percentRestored + totalEfficiency / 1000
                    )
                }
            );
        });

        this.totalPercentRestored = this.calcTotalPercent();

        if (
            this.stormStates.length > 0 &&
            this.stormStates.every((storm) => storm.percentRestored >= 1)
        ) {
            this.scenarioEnd();
        }
    }

    //eventually will support FR-2C for leaderboard entry creation
    scenarioEnd(){
        this.scenarioRunning = false;
    }

    //FR-3D-2: system shall keep a progress percentage of complete restoration based on remaining outages number
    calcTotalPercent() : number{
        if (this.stormStates.length == 0){
            return 0
        }

        let totalOriginalOutages = 0;
        let totalRemainingOutages = 0;

        //calculate original number of outages, and remaining outages at a given time
        //if we are only doing one storm present at a time, the FOR loop can be removed
        for (let i = 0; i < this.stormStates.length; i++) { 
            totalOriginalOutages += this.stormStates[i].calcOutages();
            totalRemainingOutages += this.stormStates[i].calcOutagesRemaining();
        }

        if (totalRemainingOutages == 0) {
            return 100.0;
        }

        //determine the number of restored outages so far
        const restoredOutages = totalOriginalOutages - totalRemainingOutages;
        //calculate the percent of total restoration based on restorations/starting outages number
        const restoredPercent = (restoredOutages / totalOriginalOutages) * 100;

        return restoredPercent;
    }



}
