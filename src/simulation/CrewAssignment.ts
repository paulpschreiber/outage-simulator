import type Crew from "../classes/Crew";
import type Storm from "../classes/Storm";

export interface CrewAssignmentPolicy {
    assignCrew(
        crews: Crew[],
        crewName: string,
        storm: Storm
    ): Crew[];
}