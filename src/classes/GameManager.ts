import Crew from "./Crew";
import Storm from "./Storm";
import { OutageDiscovery } from "../simulation/OutageDiscovery";
import { MainStormGenerator } from "../simulation/MainStormGenerator";

export default class GameManager {
    timePassed: number;
    totalPercentRestored: number;
    //currentScenario: Scenario; //implemented after Scenario is complete
    crewList: Array<Crew>;
    stormStates: Array<Storm>;
    totalBudgetUsed: number;
    scenarioRunning: boolean;
    readonly secondsPerSimulatedHour = 30;
    totalCustomersRestored: number = 0;
    readonly simulationDuration: number = 300;
    private outageDiscovery = new OutageDiscovery();
    private mainStormGenerator = new MainStormGenerator();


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

            // Find crews currently working on this storm
            const workingCrews = this.crewList.filter(
                (crew) =>
                    crew.assignedStormName === storm.name &&
                    workingCrewNames.includes(crew.name)
            );

            // Combine the efficiency of all working crews
            const totalEfficiency = workingCrews.reduce(
                (sum, crew) => sum + crew.efficiency,
                0
            );

            if (totalEfficiency <= 0 || storm.populationAffected <= 0) {
                return storm;
            }

            // Subtract restored customers from the affected population
            const remainingPopulation = Math.max(
                0,
                storm.populationAffected - totalEfficiency
            );

            const customersRestoredThisTick = 
                storm.populationAffected - remainingPopulation;
            
            this.totalCustomersRestored += customersRestoredThisTick;

            for (const crew of workingCrews) {
                this.totalBudgetUsed +=
                    crew.cost / this.secondsPerSimulatedHour;
            }

            // Calculate restoration progress using original population
            const percentRestored =
                storm.initialPopulationAffected > 0
                    ? 1 - remainingPopulation / storm.initialPopulationAffected
                    : 1;

            // Return updated Storm object, preserving its class methods
            return Object.assign(
                Object.create(Object.getPrototypeOf(storm)),
                storm,
                {
                    populationAffected: remainingPopulation,
                    percentRestored: percentRestored
                }
            );
        });
        //check for popup outages
        const newOutages = this.outageDiscovery.discoverOutages(this.stormStates);
        //add popups as new storm objects
        if (newOutages.length > 0) {
            this.stormStates = [...this.stormStates, ...newOutages];
        }

        const newMainStorms = 
        this.mainStormGenerator.generateStorms(
            this.stormStates
        );

        if (newMainStorms.length > 0) {
            this.stormStates = [
                ...this.stormStates,
                ...newMainStorms
            ];
        }

        // Update total restoration percentage
        this.totalPercentRestored = this.calcTotalPercent();

        // Stop the simulation when all storms are restored
        if (this.timePassed >= this.simulationDuration) {
            this.scenarioEnd()
        }
    }

    //eventually will support FR-2C for leaderboard entry creation
    scenarioEnd(){
        this.scenarioRunning = false;
    }

    //FR-3D-2: system shall keep a progress percentage of complete restoration based on remaining outages number
    calcTotalPercent(): number {
        if (this.stormStates.length === 0) {
            return 0;
        }

        let totalOriginalPopulation = 0;
        let totalRemainingPopulation = 0;

        for (const storm of this.stormStates) {
            totalOriginalPopulation += storm.initialPopulationAffected;
            totalRemainingPopulation += storm.populationAffected;
        }

        if (totalOriginalPopulation === 0) {
            return 100;
        }

        const restoredPopulation =
            totalOriginalPopulation - totalRemainingPopulation;

        return (restoredPopulation / totalOriginalPopulation) * 100;
    }



}
