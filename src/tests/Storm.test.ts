import {describe, test, expect} from "@jest/globals";
import Storm from "../classes/Storm";

describe ("Storm", () => {
    test("start with default values", () => {
        const storm = new Storm("Test");

        expect(storm.name).toBe("Test");
        expect(storm.size).toBe(0.0);
        expect(storm.damage).toBe(0.0);
        expect(storm.populationAffected).toBe(0);
    })
    //Test FR-3D: system calculates outages based on population and damage of a given storm
    test("CalcOutages returns zero with damage = 0", () => {
        const storm = new Storm("Test");

        storm.populationAffected = 1000;
        storm.damage = 0.0;

        expect(storm.calcOutages()).toBe(0);
    })

    //Test FR-3D: system calculates outages based on population and damage of a given storm
    test("CalcOutages return population times damage", () => {
        const storm = new Storm("Test");

        storm.populationAffected = 1000;
        storm.damage = 0.25;

        expect(storm.calcOutages()).toBe(250);
    })
    //Test FR-3D: system calculates outages based on population and damage of a given storm
    test("CalcOutages returns full population when damage is one", () => {
        const storm = new Storm("Test");

        storm.populationAffected = 1000;
        storm.damage = 1.0;

        expect(storm.calcOutages()).toBe(1000);
    })
    //Test FR-3D-1: system shall update remaining outages during restoration
    test("calcOutagesRemaining updates current outages during restoration", () => {
        const storm = new Storm("Test Storm");

        storm.populationAffected = 1000;
        storm.damage = 0.5;
        storm.percentRestored = 0.5;

        expect(storm.calcOutages()).toBe(500);
        expect(storm.calcOutagesRemaining()).toBe(250);
    })
})
