import {describe, test, expect} from "@jest/globals";
import Crew from "../classes/Crew";
import Point from "../classes/Point";

describe("Crew", () => {
    test("start with default values", () => {
        const crew = new Crew("Test");

        expect(crew.name).toBe("Test");
        expect(crew.location.x).toBe(0.0);
        expect(crew.location.y).toBe(0.0);
        expect(crew.efficiency).toBe(0);
        expect(crew.cost).toBe(0.0);
        expect(crew.isAvailable).toBe(true);
    });

    test("Calculate returns cost * time", () => {
        const crew = new Crew("Test");

        crew.cost = 10.0;

        expect(crew.calcRate(5.0)).toBe(50.0)
    })

    test("moveCrew changes location", () => {
        const crew = new Crew("Test");
        const destination = new Point();

        destination.setX(10.0);
        destination.setY(20.0);

        crew.moveCrew(destination);
        expect(crew.location).toBe(destination);
        expect(crew.location.x).toBe(10.0);
        expect(crew.location.y).toBe(20.0);

    })

    test("ChangeAvailability changes crew from available to not available(False)", () => {
        const crew =  new Crew("Test");

        crew.changeAvailability(false);

        expect(crew.isAvailable).toBe(false);
    })
})