import Storm from "../classes/Storm"
import Point from "../classes/Point"

export class OutageDiscovery {
    // FR-6A: roll on 25%, 50%, and 75% of storm restoration
    private readonly milestones = [0.25, 0.50, 0.75];
    // FR-6C: at most 4 unrestored popup outages at once
    private readonly maxActivePopupOutages = 4;

    //keep track of rolls
    private checkedMilestones = new Map<string, Set<number>>();

    private outageCounter = 0;
    discoverOutages(storms: Storm[]): Storm[] {
        const discoveredOutages: Storm[] = [];

        let activePopupOutages = storms.filter(
            storm =>
                storm.isPopupOutage &&
                storm.populationAffected > 0
        ).length;

        for (const storm of storms) {
            // FR-6G: only allow main storms to create popup outages
            if (storm.isPopupOutage) {
                continue;
            }

            if (!this.checkedMilestones.has(storm.name)) {
                this.checkedMilestones.set(storm.name, new Set());
            }

            const checked = this.checkedMilestones.get(storm.name)!;

            for (const milestone of this.milestones) {
                if (storm.percentRestored < milestone &&
                    !checked.has(milestone)
                ) {
                    continue;
                }

                //make sure to skip previously rolled milestones
                if (checked.has(milestone)) {
                    continue;
                }

                // FR-6C: stop rolling once the popup cap is reached
                if (activePopupOutages >= this.maxActivePopupOutages) {
                    break;
                }

                checked.add(milestone);

                // FR-6A: chance of a popup equals the storm's damage
                const probability = Math.max(0, Math.min(1, storm.damage > 1 ? storm.damage / 100 : storm.damage));
                if (Math.random() < probability) {
                    discoveredOutages.push(
                        this.generateOutage(storm)
                    );
                    activePopupOutages++;
                }
            }
        }
        return discoveredOutages;
    }
    // FR-6B: size and place a popup outage relative to its parent storm
    private generateOutage(parent: Storm): Storm {
        this.outageCounter++;

        //popup will have 5-20% of initial storms population
        const populationPercent = 0.05 + Math.random() * 0.15;
        const populationAffected = Math.max(
            1, Math.round(parent.initialPopulationAffected * populationPercent)
        );
        //popup outage will be smaller than original storm radius
        const radius = Math.max(500, Math.min(5000, parent.size * 0.15))

        //create popup outside original storm circle
        const angle = Math.random() * 2 * Math.PI;
        const distance = parent.size + radius + 500;

        const latitudeOffset = (distance/111320) * Math.cos(angle);
        const latitudeRadians = parent.center.x * Math.PI / 180;
        
        const longitudeOffset = (distance / (111320 * Math.max(0.01,
            Math.abs(Math.cos(latitudeRadians))))) * Math.sin(angle);

        const center = new Point(
            parent.center.x + latitudeOffset,
            parent.center.y + longitudeOffset
        );

        const popup = new Storm(
            `${parent.name} - Popup ${this.outageCounter}`,
            radius,
            0,
            populationAffected,
            center
        );

        popup.isPopupOutage = true;
        
        return popup;
    }
}   