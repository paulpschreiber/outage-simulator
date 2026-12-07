import { describe, test, expect, jest, afterEach } from "@jest/globals";
import { MainStormGenerator } from "../simulation/MainStormGenerator";
import Storm from "../classes/Storm";
import Point from "../classes/Point";
import { stormPool } from "../simulation/StormPool";

function makeStorm(
    name: string,
    restored: number,
    popup = false,
): Storm {
    const storm = new Storm(
        name,
        10000,
        0.5,
        1000,
        new Point(43, -84)
    );

    storm.percentRestored = restored;
    storm.isPopupOutage = popup;

    return storm;
}

describe("MainStormGenerator Decision Coverage", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    //Tests

    //TR-1: FOR loop executes atleast once
    test("TC-1: For loop executes", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("A", 0.50);

        const propertyAccess = jest.fn(() => false);

        Object.defineProperty(storm, "isPopupOutage", {
            get: propertyAccess
        });

        generator.generateStorms([storm]);

        expect(propertyAccess).toHaveBeenCalled();

    });

    //TR-2: For loop is skipped
    test("TC-2: For loop skipped", () => {
        const generator = new MainStormGenerator();

        const storms: Storm[] = [];
        const result = generator.generateStorms(storms);

        //empty input so loop never iterates
        expect(storms).toHaveLength(0);
        expect(result).toEqual([])
    });

    //TR-3: storm.isPopupOutage is true
    test("TC-3: Popup Outage condition true", ()=> {
        const generator = new MainStormGenerator();
        const storm = makeStorm("Popup", 0.80, true);

        const result = generator.generateStorms([storm]);

        expect(storm.isPopupOutage).toBe(true);
        expect(result).toEqual([]);
    });

    //TR-4: storm.isPopupOutage is false
    test("TC-4: Popup condition false", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("Main", 0.80, false);

        const result = generator.generateStorms([storm]);

        expect(storm.isPopupOutage).toBe(false);
        expect(result).toHaveLength(1);
    });

    //TR-5: Restoration IF condition true
    test("TC-5: Restoration condition True", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("A", 0.75);

        const result = generator.generateStorms([storm]);

        //reaching 75% triggers storm restoration
        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(Storm);
    });

    //TR-6: Restoration IF condition false
    test("TC-6: Restoration condition false", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("A", 0.50);

        const randomSpy = jest.spyOn(Math, "random");

        const result = generator.generateStorms([storm]);

        //no storm generated and no random selection made
        expect(result).toEqual([])
        expect(randomSpy).not.toHaveBeenCalled();
    });

    //TR-7: While loop entered with all conditions true
    test("TC-07: While loop entered", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("A", 0.80);

        const randomSpy = jest.spyOn(Math, "random");

        const result = generator.generateStorms([storm]);

        //Random selection occurs inside the while loop
        expect(randomSpy).toHaveBeenCalled();
        expect(result).toHaveLength(1);
    });

    //TR-8: While loop skipped 
    test("TC-08: While loop skipped", () => {
        const generator = new MainStormGenerator();
        const storm = makeStorm("A", 0.50);

        const randomSpy = jest.spyOn(Math, "random");

        const result = generator.generateStorms([storm])

        //no pending spawn, so while loop never executes
        expect(randomSpy).not.toHaveBeenCalled();
        expect(result).toEqual([]);
    })

})


describe("MainStormGenerator storm pool", () => {
    // Fully restored storms (population 0) don't count as active, so up to
    // four new storms spawn per call
    function restoredTriggers(count: number): Storm[] {
        return Array.from({ length: count }, (_, i) => {
            const storm = makeStorm(`Trigger ${i}`, 1);
            storm.populationAffected = 0;
            return storm;
        });
    }

    // FR-6F: at most four new main storms are spawned at once
    test("spawns at most four storms per call and queues the rest", () => {
        const generator = new MainStormGenerator();

        const first = generator.generateStorms(restoredTriggers(6));
        const second = generator.generateStorms([]);

        expect(first).toHaveLength(4);
        expect(second).toHaveLength(2);
    });

    // FR-6E: pool storms don't repeat until the pool is used up, then reuse starts
    test("reuses the storm pool once every storm has been spawned", () => {
        const generator = new MainStormGenerator();
        const triggers = restoredTriggers(stormPool.length + 1);

        const spawned: Storm[] = generator.generateStorms(triggers);
        while (spawned.length < triggers.length) {
            const next = generator.generateStorms([]);
            if (next.length === 0) {
                break;
            }
            spawned.push(...next);
        }

        expect(spawned).toHaveLength(stormPool.length + 1);

        const firstRound = spawned.slice(0, stormPool.length).map((storm) => storm.name);
        expect(new Set(firstRound).size).toBe(stormPool.length);

        const reused = spawned[stormPool.length];
        expect(stormPool.map((template) => template.name)).toContain(reused.name);
    });
});
