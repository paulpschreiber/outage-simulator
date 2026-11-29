export class SimulationScoring {
    private static readonly costScale = 90000;
    private static readonly baseScore = 100;

    static calculateScore(
        customersRestored: number,
        operatingCost: number
    ): number {

        const score = 
            this.baseScore +
            customersRestored /
                (1 + operatingCost / this.costScale);

        return Math.round(score);
    }
}