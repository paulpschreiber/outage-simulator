import Point from "./Point";

export default class Storm {
    name: string;
    size: number;
    damage: number;
    populationAffected: number;
    center: Point;
    percentRestored: number;

    constructor(name : string) { 
        this.name = name;
        this.size = 0.0;
        this.damage = 0.0;
        this.populationAffected = 0;
        this.center = new Point();
        this.percentRestored = 0.0;
    }

    calcOutages(): number {
        return Math.floor(this.populationAffected * this.damage);
    }

    calcOutagesRemaining(): number {
        const originalOutages = this.calcOutages();
        const restored = originalOutages * this.percentRestored;

        return Math.floor(originalOutages - restored);
    }
}
