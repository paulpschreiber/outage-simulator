import { describe, test, expect } from "@jest/globals";
import { BasicCrewAssignmentPolicy } from "../simulation/BasicCrewAssignment";
import { CrewReassignmentPolicy } from "../simulation/CrewReassignment";
import Crew from "../classes/Crew";
import Storm from "../classes/Storm";
import Point from "../classes/Point";

const METERS_PER_DEGREE = 111320;

function makeStorm(name: string, x = 43, y = -84, size = 10000): Storm {
    return new Storm(name, size, 0.5, 1000, new Point(x, y));
}

function makeCrew(name: string, assignedStormName: string | null = null): Crew {
    const crew = new Crew(name, new Point(42, -85), 10, 1000);
    crew.assignedStormName = assignedStormName;
    crew.isAvailable = assignedStormName === null;

    return crew;
}

describe("BasicCrewAssignmentPolicy", () => {
    const policy = new BasicCrewAssignmentPolicy();

    // FR-1E: assigning a crew sends it to the storm
    test("assigns an available crew to the storm", () => {
        const storm = makeStorm("Storm A");
        const crews = [makeCrew("Crew 1")];

        const [assigned] = policy.assignCrew(crews, "Crew 1", storm);

        expect(assigned).toBeInstanceOf(Crew);
        expect(assigned.isAvailable).toBe(false);
        expect(assigned.assignedStormName).toBe("Storm A");
    });

    // FR-3A: the crew is placed at 80% of the storm's radius
    test("places the first crew at 80% of the storm's radius", () => {
        const storm = makeStorm("Storm A");

        const [assigned] = policy.assignCrew([makeCrew("Crew 1")], "Crew 1", storm);

        // The first crew uses angle 0, which is due north
        expect(assigned.location.x).toBeCloseTo(43 + 8000 / METERS_PER_DEGREE, 10);
        expect(assigned.location.y).toBeCloseTo(-84, 10);
        expect(assigned.location).toBeInstanceOf(Point);
    });

    test("gives a second crew on the same storm a different position", () => {
        const storm = makeStorm("Storm A");
        const first = policy.assignCrew([makeCrew("Crew 1")], "Crew 1", storm);

        const crews = [...first, makeCrew("Crew 2")];
        const second = policy.assignCrew(crews, "Crew 2", storm)[1];

        expect(second.assignedStormName).toBe("Storm A");
        expect(second.location.x).not.toBeCloseTo(first[0].location.x, 6);
    });

    test("leaves the original crew object unchanged", () => {
        const crew = makeCrew("Crew 1");

        policy.assignCrew([crew], "Crew 1", makeStorm("Storm A"));

        expect(crew.isAvailable).toBe(true);
        expect(crew.assignedStormName).toBeNull();
        expect(crew.location.x).toBe(42);
    });

    test("leaves other crews unchanged", () => {
        const other = makeCrew("Crew 2");

        const result = policy.assignCrew([makeCrew("Crew 1"), other], "Crew 1", makeStorm("Storm A"));

        expect(result[1]).toBe(other);
    });

    test("does not assign a crew that is unavailable", () => {
        const busy = makeCrew("Crew 1", "Storm B");

        const [result] = policy.assignCrew([busy], "Crew 1", makeStorm("Storm A"));

        expect(result).toBe(busy);
        expect(result.assignedStormName).toBe("Storm B");
    });
});

describe("CrewReassignmentPolicy", () => {
    const policy = new CrewReassignmentPolicy();

    test("returns the crews unchanged when the crew isn't found", () => {
        const crews = [makeCrew("Crew 1", "Storm A")];

        expect(policy.assignCrew(crews, "Missing", makeStorm("Storm B"))).toBe(crews);
    });

    test("returns the crews unchanged when the crew isn't assigned yet", () => {
        const crews = [makeCrew("Crew 1")];

        expect(policy.assignCrew(crews, "Crew 1", makeStorm("Storm B"))).toBe(crews);
    });

    test("returns the crews unchanged when reassigning to the same storm", () => {
        const crews = [makeCrew("Crew 1", "Storm A")];

        expect(policy.assignCrew(crews, "Crew 1", makeStorm("Storm A"))).toBe(crews);
    });

    // FR-5E: a crew can be moved to a different storm
    test("moves an assigned crew to a new storm", () => {
        const other = makeCrew("Crew 2", "Storm A");
        const crews = [makeCrew("Crew 1", "Storm A"), other];

        const result = policy.assignCrew(crews, "Crew 1", makeStorm("Storm B", 44, -85));
        const moved = result[0];

        expect(moved).toBeInstanceOf(Crew);
        expect(moved.assignedStormName).toBe("Storm B");
        expect(moved.isAvailable).toBe(false);
        expect(moved.location.x).toBeCloseTo(44 + 8000 / METERS_PER_DEGREE, 10);
        expect(moved.location.y).toBeCloseTo(-85, 10);
        expect(result[1]).toBe(other);
        expect(crews[0].assignedStormName).toBe("Storm A");
    });

    test("spreads crews arriving at a storm that already has crews", () => {
        const crews = [makeCrew("Crew 1", "Storm A"), makeCrew("Crew 2", "Storm B")];

        const [moved] = policy.assignCrew(crews, "Crew 1", makeStorm("Storm B", 44, -85));

        // One crew is already there, so this one isn't due north
        expect(moved.location.x).not.toBeCloseTo(44 + 8000 / METERS_PER_DEGREE, 6);
    });
});
