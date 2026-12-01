import { describe, test, expect } from "@jest/globals";
import {
    distanceMeters,
    MAX_TRAVEL_MS,
    MIN_TRAVEL_MS,
    positionAlong,
    travelMsFor,
    type LatLngTuple,
} from "../simulation/RouteMath";

describe("travelMsFor", () => {
    test("one hour of driving takes 30 game seconds", () => {
        expect(travelMsFor(3600)).toBe(30000);
    });

    test("short trips are clamped to the minimum", () => {
        expect(travelMsFor(10)).toBe(MIN_TRAVEL_MS);
    });

    test("long trips are clamped to the maximum", () => {
        expect(travelMsFor(10 * 3600)).toBe(MAX_TRAVEL_MS);
    });
});

describe("positionAlong", () => {
    const path: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];

    test("TC-1: Returns the endpoints at 0 and 1", () => {
        expect(positionAlong(path, 0)).toEqual([44, -85]);
        expect(positionAlong(path, 1)).toEqual([45, -84]);
    });

    test("TC-2: Clamps fractions outside 0-1", () => {
        expect(positionAlong(path, -1)).toEqual([44, -85]);
        expect(positionAlong(path, 2)).toEqual([45, -84]);
    });

    test("TC-3: Moves at constant speed by distance", () => {
        const total =
            distanceMeters(path[0], path[1]) + distanceMeters(path[1], path[2]);
        const fractionAtCorner = distanceMeters(path[0], path[1]) / total;
        const corner = positionAlong(path, fractionAtCorner);

        expect(corner[0]).toBeCloseTo(44, 6);
        expect(corner[1]).toBeCloseTo(-84, 6);
    });

    test("TC-4: Handles a single-point path", () => {
        expect(positionAlong([[44, -85]], 0.5)).toEqual([44, -85]);
    });

    test("TC-5: Returns non-endpoints that mix both", () => {
        // Diagonal segment: latitude and longitude both change
        const diagonal: LatLngTuple[] = [[44, -85], [45, -84]];
        const [lat, lng] = positionAlong(diagonal, 0.5);

        // Neither coordinate matches an endpoint
        expect(lat).toBeGreaterThan(44);
        expect(lat).toBeLessThan(45);
        expect(lng).toBeGreaterThan(-85);
        expect(lng).toBeLessThan(-84);

        // Halfway along a single segment is the midpoint of both coordinates
        expect(lat).toBeCloseTo(44.5, 6);
        expect(lng).toBeCloseTo(-84.5, 6);
    });
});
