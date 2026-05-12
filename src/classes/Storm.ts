export default class Storm {
    size: number;
    damage: number;
    populationAffected: number;

    constructor() { 
        this.size = 0.0;
        this.damage = 0.0;
        this.populationAffected = 0;

    }

    calcOutages(): number {
        return Math.floor(this.populationAffected * this.damage);
    }
}