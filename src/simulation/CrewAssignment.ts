import Crew from "../classes/Crew";

export interface CrewAssignmentPolicy {
    assignCrew(crews: Crew[], crewName: string, stormName: string): Crew[]
}