import Point from "./Point";

export default class Storm {
    name: string;
    size: number;
    damage: number;
    populationAffected: number;
    center: Point;

    constructor(name : string) { 
        this.name = name;
        this.size = 0.0;
        this.damage = 0.0;
        this.populationAffected = 0;
        this.center = new Point();
    }

    calcOutages(): number {
        return Math.floor(this.populationAffected * this.damage);
    }
}