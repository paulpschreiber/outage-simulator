import Point from "./Point";

export default class Crew {
    location: Point;
    efficiency: number;
    cost: number;
    isAvailable: boolean;

    constructor() {
        this.location = new Point();
        this.efficiency = 0;
        this.cost = 0.0;
        this.isAvailable = true;
    }

    calcRate(time: number): number {
        return this.cost * time;
    }

    moveCrew(moveTo: Point): void {
        this.location = moveTo;
    }

    changeAvailability(available: boolean): void {
        this.isAvailable = available;
    }
}