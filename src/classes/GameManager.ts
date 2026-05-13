import Crew from "./Crew";
import Storm from "./Storm";

export default class GameManager {
    timePassed: number;
    totalPercentRestored: number;
    //currentScenario: Scenario; //implemented after Scenario is complete
    crewList: Array<Crew>;
    stormStates: Array<Storm>;
    totalBudgetUsed: Number;


    constructor() {
        this.timePassed = 0.0;
        this.totalPercentRestored = 0.0;
        this.crewList = [];
        this.stormStates = [];
        this.totalBudgetUsed = 0;
    }

    loadScenarioFromDataBase(path:string) :boolean {

        //honestly no idea where to start with this
        return false;
    }

    scenarioStart(){

        return;
    }


    scenarioUpdate(){

        return;
    }


    scenarioEnd(){

        return;
    }

    calcTotalPercent() : number{
        if (this.stormStates.length == 0){
            return 0
        }
        let x: number = 0;
        for(let i: number = 0; i<this.stormStates.length;i++){
            x += this.stormStates[i].calcOutages();
        }
        return x/this.stormStates.length

    }



}