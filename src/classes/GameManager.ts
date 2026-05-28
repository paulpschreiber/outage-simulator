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

    scenarioStart(): void {
        this.scenarioRunning = true;
    }


    scenarioUpdate(): void {
        this.totalPercentRestored = this.calcTotalPercent();
    }


    scenarioEnd(){
        this.scenarioRunning = false;
    }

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
