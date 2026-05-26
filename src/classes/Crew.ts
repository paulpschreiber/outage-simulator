import Point from "./Point";

export default class Crew {
    name: string
    location: Point;
    efficiency: number;
    cost: number;
    isAvailable: boolean;

    constructor(name: string) {
        this.name = name;
        this.location = new Point();
        this.efficiency = 0;
        this.cost = 0.0;
        this.isAvailable = true;
    }

    public calcRate(time: number): number {
        return this.cost * time;
    }

    public moveCrew(moveTo: Point): void {
        this.location = moveTo;
    }

    public changeAvailability(available: boolean): void {
        this.isAvailable = available;
    }
}