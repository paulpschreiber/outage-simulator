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
    //FR-3D: System shall keep track of the number of calculated outages
    calcOutages(): number {
        return Math.floor(this.populationAffected * this.damage);
    }
    
    //FR-3D-1: system shall update the number of remaining outages during a restoration
    calcOutagesRemaining(): number {
        const originalOutages = this.calcOutages();
        const restored = originalOutages * this.percentRestored;

        return Math.floor(originalOutages - restored);
    }
}
