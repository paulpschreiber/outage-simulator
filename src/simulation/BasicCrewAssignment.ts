import Crew from "../classes/Crew";
import type { CrewAssignmentPolicy } from "./CrewAssignment";


export class BasicCrewAssignmentPolicy implements CrewAssignmentPolicy {
    assignCrew(crews: Crew[], crewName: string, stormName: string): Crew[] {
        return crews.map((crew) => {
            if(crew.name !== crewName) {
                return crew;
            }

            if (!crew.isAvailable) {
                return crew;
            }

            return Object.assign(Object.create(Object.getPrototypeOf(crew)), crew, {
                isAvailable: false,
                assignedStormName: stormName,
            })
        })
    }
}