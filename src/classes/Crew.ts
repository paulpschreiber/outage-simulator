import Point from "./Point.ts";

export default class Crew {
    name: string
    location: Point;
    efficiency: number;
    cost: number;
    isAvailable: boolean;
    assignedStormName: string | null;
    

    constructor(name: string, location?: Point, efficiency?: number, cost?: number) {
        this.name = name;
        this.location = location ?? new Point();
        this.efficiency = efficiency ?? 0;
        this.cost = cost ?? 0.0;
        this.isAvailable = true;
        this.assignedStormName = null;
    }
    //FR-3A: System shall keep track of the cost to deploy a crew
    public calcRate(time: number): number {
        return this.cost * time;
    }

    //FR-3A-1: System shall alow for updates on the position of a crew
    //FR-1E: Users shall assign outage teams to locations to restore storms
    public moveCrew(moveTo: Point): void {
        this.location = moveTo;
    }

    //FR-1E-1: System shall update a crews availability upon assignment to a storm site
    public changeAvailability(available: boolean): void {
        this.isAvailable = available;
    }
}
