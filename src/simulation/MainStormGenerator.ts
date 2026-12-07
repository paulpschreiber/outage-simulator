
import Storm from "../classes/Storm";
import Point from "../classes/Point";
import { stormPool } from "./StormPool";

export class MainStormGenerator {

    // FR-6F: at most 4 unrestored main storms at once
    private readonly maxActiveStorms = 4;

    // FR-6E: Keeps track of storms that already reached 75%
    private triggeredStorms = new Set<string>();

    // FR-6F: Stores spawn requests when four storms are already active
    private pendingSpawns = 0;

    // FR-6E: Prevents repeating storm templates until the pool is exhausted
    private usedTemplates = new Set<string>();

    generateStorms(storms: Storm[]): Storm[] {

        // Check every existing main storm for 75% restoration
        for (const storm of storms) {

            // FR-6G: Popup outages cannot generate main storms
            if (storm.isPopupOutage) {
                continue;
            }

            // FR-6E: Only trigger once per main storm, at 75% restored
            if (
                storm.percentRestored >= 0.75 &&
                !this.triggeredStorms.has(storm.name)
            ) {
                this.triggeredStorms.add(storm.name);
                this.pendingSpawns++;
            }
        }

        // Count incomplete main storms only
        let activeMainStorms = storms.filter(
            (storm) =>
                !storm.isPopupOutage &&
                storm.populationAffected > 0
        ).length;

        const newStorms: Storm[] = [];

        // FR-6F: Process queued spawns whenever capacity is available
        while (
            this.pendingSpawns > 0 &&
            activeMainStorms < this.maxActiveStorms &&
            stormPool.length > 0
        ) {
            const newStorm = this.createRandomStorm();

            newStorms.push(newStorm);

            this.pendingSpawns--;
            activeMainStorms++;
        }

        return newStorms;
    }

    // FR-6E: create a new main storm from the predefined pool
    private createRandomStorm(): Storm {

        // Select from storms not yet used this game
        let available = stormPool.filter(
            (template) => !this.usedTemplates.has(template.name)
        );

        // Reuse templates if the entire pool has been used
        if (available.length === 0) {
            this.usedTemplates.clear();
            available = stormPool;
        }

        const randomIndex = Math.floor(
            Math.random() * available.length
        );

        const template = available[randomIndex];

        this.usedTemplates.add(template.name);
        

        // Create a new main storm using the predefined data
        return new Storm(
            template.name,
            template.size,
            template.damage,
            template.populationAffected,
            new Point(template.latitude, template.longitude)
        );
    }
}
