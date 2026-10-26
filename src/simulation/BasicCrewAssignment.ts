import type Crew from "../classes/Crew";
import type Storm from "../classes/Storm";
import type { CrewAssignmentPolicy } from "./CrewAssignmentPolicy";

export class BasicCrewAssignmentPolicy implements CrewAssignmentPolicy {

  assignCrew(crews: Crew[], crewName: string, storm: Storm): Crew[] {

    // Count crews already assigned to this storm
    const assignedCount = crews.filter(
      (crew) => crew.assignedStormName === storm.name
    ).length;

    // Give each additional crew a different angle
    const angle = assignedCount * 2.399963229728653;

    // Place marker 80% of the distance toward the circle edge
    const distance = storm.size * 0.8;

    // Convert meters to latitude and longitude offsets
    const latitudeOffset =
      (distance * Math.cos(angle)) / 111320;

    const longitudeOffset =
      (distance * Math.sin(angle)) /
      (111320 * Math.cos(storm.center.x * Math.PI / 180));

    const newX = storm.center.x + latitudeOffset;
    const newY = storm.center.y + longitudeOffset;

    return crews.map((crew) => {

      if (crew.name !== crewName || !crew.isAvailable) {
        return crew;
      }

      return Object.assign(
        Object.create(Object.getPrototypeOf(crew)),
        crew,
        {
          isAvailable: false,
          assignedStormName: storm.name,
          location: Object.assign(
            Object.create(Object.getPrototypeOf(crew.location)),
            crew.location,
            {
              x: newX,
              y: newY,
            }
          ),
        }
      );
    });
  }
}