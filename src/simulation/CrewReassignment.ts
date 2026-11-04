import Crew from "../classes/Crew";
import Storm from "../classes/Storm";
import Point from "../classes/Point";
import type { CrewAssignmentPolicy } from "./CrewAssignmentPolicy";

export class CrewReassignmentPolicy implements CrewAssignmentPolicy {

    assignCrew(crews: Crew[], crewName: string, storm: Storm): Crew[] {

        const crew = crews.find((c) => c.name === crewName);

        if (!crew || crew.assignedStormName === null) {
            return crews;
        }

        // Do not reassign a crew to the same storm
        if (crew.assignedStormName === storm.name) {
            return crews;
        }

        // Find the number of crews already assigned to the destination
        const assignedCount = crews.filter(
            (c) => c.assignedStormName === storm.name
        ).length;

        // Spread arriving crews around the storm circle
        const angle = assignedCount * 2.399963229728653;

        const radius = storm.size * 0.8;

        const latOffset =
            (radius / 111320) * Math.cos(angle);

        const lonOffset =
            (radius / (111320 * Math.cos(storm.center.x * Math.PI / 180))) *
            Math.sin(angle);

        const destination = new Point(
            storm.center.x + latOffset,
            storm.center.y + lonOffset
        );

        return crews.map((c) => {
            if (c.name !== crewName) {
                return c;
            }

            return Object.assign(
                Object.create(Object.getPrototypeOf(c)),
                c,
                {
                    location: destination,
                    assignedStormName: storm.name,
                    isAvailable: false
                }
            );
        });
    }
}