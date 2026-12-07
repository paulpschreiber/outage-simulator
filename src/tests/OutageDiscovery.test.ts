import { describe, test, expect, jest, afterEach } from "@jest/globals";
import { OutageDiscovery } from "../simulation/OutageDiscovery";
import { distanceMeters } from "../simulation/RouteMath";
import Storm from "../classes/Storm";
import Point from "../classes/Point";

function makeStorm(
    name: string,
    restored: number,
    damage = 1,
    size = 10000,
    popup = false,
): Storm {
    const storm = new Storm(name, size, damage, 1000, new Point(43, -84));
    storm.percentRestored = restored;
    storm.isPopupOutage = popup;

    return storm;
}

function activePopup(name: string): Storm {
    return makeStorm(name, 0, 0, 1000, true);
}

describe("OutageDiscovery", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // FR-6A: no roll happens before the first milestone
    test("does not roll below 25% restored", () => {
        const discovery = new OutageDiscovery();
        const random = jest.spyOn(Math, "random").mockReturnValue(0);

        const result = discovery.discoverOutages([makeStorm("A", 0.1)]);

        expect(result).toEqual([]);
        expect(random).not.toHaveBeenCalled();
    });

    // FR-6A: one roll per milestone reached
    test("rolls once at each of 25%, 50% and 75%", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);

        const result = discovery.discoverOutages([makeStorm("A", 0.8)]);

        expect(result).toHaveLength(3);
    });

    // FR-6A: a milestone is never rolled twice
    test("does not roll the same milestone again on a later call", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);
        const storm = makeStorm("A", 0.3);

        expect(discovery.discoverOutages([storm])).toHaveLength(1);
        expect(discovery.discoverOutages([storm])).toHaveLength(0);

        // Reaching the next milestone rolls only that one
        storm.percentRestored = 0.55;
        expect(discovery.discoverOutages([storm])).toHaveLength(1);
    });

    // FR-6A: the chance of an outage equals the storm's damage
    test("does not create an outage when the roll is above the damage", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0.99);

        const result = discovery.discoverOutages([makeStorm("A", 0.3, 0.5)]);

        expect(result).toEqual([]);
    });

    // FR-6A: damage values above 1 are read as percentages
    test("treats damage above 1 as a percentage", () => {
        jest.spyOn(Math, "random").mockReturnValue(0.4);
        expect(new OutageDiscovery().discoverOutages([makeStorm("A", 0.3, 50)])).toHaveLength(1);

        jest.spyOn(Math, "random").mockReturnValue(0.6);
        expect(new OutageDiscovery().discoverOutages([makeStorm("A", 0.3, 50)])).toHaveLength(0);
    });

    // FR-6G: pop-up outages never create further pop-up outages
    test("skips pop-up outages", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);

        const result = discovery.discoverOutages([makeStorm("Popup", 0.8, 1, 10000, true)]);

        expect(result).toEqual([]);
    });

    // FR-6C: no rolls once four pop-up outages are active
    test("stops when four pop-up outages are already active", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);
        const popups = ["P1", "P2", "P3", "P4"].map(activePopup);

        const result = discovery.discoverOutages([...popups, makeStorm("A", 0.8)]);

        expect(result).toEqual([]);
    });

    // FR-6C: the cap also applies to outages created in the same call
    test("creates only enough outages to reach the cap", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);
        const popups = ["P1", "P2", "P3"].map(activePopup);

        const result = discovery.discoverOutages([...popups, makeStorm("A", 0.8)]);

        expect(result).toHaveLength(1);
    });

    // FR-6C: restored pop-ups don't count toward the cap
    test("ignores restored pop-up outages when counting the cap", () => {
        const discovery = new OutageDiscovery();
        jest.spyOn(Math, "random").mockReturnValue(0);
        const restoredPopups = ["P1", "P2", "P3", "P4"].map((name) => {
            const popup = activePopup(name);
            popup.populationAffected = 0;
            return popup;
        });

        const result = discovery.discoverOutages([...restoredPopups, makeStorm("A", 0.3)]);

        expect(result).toHaveLength(1);
    });

    // FR-6B: the generated outage is a pop-up sized from its parent
    test("creates a pop-up with 5-20% of the parent's initial population", () => {
        const parent = makeStorm("Parent", 0.3);

        jest.spyOn(Math, "random").mockReturnValue(0);
        const [low] = new OutageDiscovery().discoverOutages([parent]);

        expect(low.isPopupOutage).toBe(true);
        expect(low.name).toBe("Parent - Popup 1");
        expect(low.damage).toBe(0);
        expect(low.populationAffected).toBe(50);
        expect(low.initialPopulationAffected).toBe(50);

        // A population roll just under 1 gives just under 20%
        jest.spyOn(Math, "random")
            .mockReturnValueOnce(0)          // roll succeeds
            .mockReturnValueOnce(0.999999)   // population percent
            .mockReturnValue(0);             // angle
        const [top] = new OutageDiscovery().discoverOutages([makeStorm("Parent", 0.3)]);

        expect(top.populationAffected).toBe(200);
    });

    // FR-6B: radius is 15% of the parent's, clamped to 500-5,000 m
    test("clamps the pop-up radius between 500 m and 5,000 m", () => {
        jest.spyOn(Math, "random").mockReturnValue(0);

        const [small] = new OutageDiscovery().discoverOutages([makeStorm("S", 0.3, 1, 1000)]);
        const [medium] = new OutageDiscovery().discoverOutages([makeStorm("M", 0.3, 1, 10000)]);
        const [large] = new OutageDiscovery().discoverOutages([makeStorm("L", 0.3, 1, 100000)]);

        expect(small.size).toBe(500);
        expect(medium.size).toBe(1500);
        expect(large.size).toBe(5000);
    });

    // FR-6B: the pop-up appears outside the parent storm's circle
    test("places the pop-up outside the parent's circle", () => {
        jest.spyOn(Math, "random").mockReturnValue(0);
        const parent = makeStorm("Parent", 0.3);

        const [popup] = new OutageDiscovery().discoverOutages([parent]);
        const distance = distanceMeters(
            [parent.center.x, parent.center.y],
            [popup.center.x, popup.center.y],
        );

        expect(distance).toBeGreaterThan(parent.size + popup.size);
    });

    // FR-6A: each outage gets a unique number
    test("numbers pop-ups in the order they are created", () => {
        jest.spyOn(Math, "random").mockReturnValue(0);

        const result = new OutageDiscovery().discoverOutages([makeStorm("A", 0.8)]);

        expect(result.map((storm) => storm.name)).toEqual([
            "A - Popup 1",
            "A - Popup 2",
            "A - Popup 3",
        ]);
    });
});
