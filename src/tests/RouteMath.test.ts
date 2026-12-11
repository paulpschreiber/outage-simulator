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
    // Two segments: east along latitude 44, then north along longitude -84
    const path: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];

    test("TC-1: IF path length is 0 (line 35) throws an error", () => {
        expect(() => positionAlong([], 0.5)).toThrow(
            "positionAlong requires a non-empty path"
        );
    });

    test("TC-2: IF path length is 1 or fraction <= 0 (line 39) returns the first point", () => {
        // Path length is 1
        expect(positionAlong([[44, -85]], 0.5)).toEqual([44, -85]);
        // Fraction is 0 or negative
        expect(positionAlong(path, 0)).toEqual([44, -85]);
        expect(positionAlong(path, -1)).toEqual([44, -85]);
    });

    test("TC-3: IF fraction >= 1 (line 43) returns the last point", () => {
        expect(positionAlong(path, 1)).toEqual([45, -84]);
        expect(positionAlong(path, 2)).toEqual([45, -84]);
    });

    test("TC-4: IF total is 0 (line 52) returns the last point", () => {
        // Every point is the same, so the total length is 0
        const samePoint: LatLngTuple[] = [[44, -85], [44, -85], [44, -85]];
        expect(positionAlong(samePoint, 0.5)).toEqual([44, -85]);
    });

    test("TC-5: For loop (line 58) executes at least once", () => {
        // Two distinct points and a fraction strictly between 0 and 1
        // skip every early return, so the loop runs and interpolates.
        const [lat, lng] = positionAlong([[44, -85], [45, -84]], 0.5);

        expect(lat).toBeCloseTo(44.5, 6);
        expect(lng).toBeCloseTo(-84.5, 6);
    });

    test("TC-6: IF remaining <= len (line 61) inside the for loop", () => {
        const first = distanceMeters(path[0], path[1]);
        const second = distanceMeters(path[1], path[2]);
        const total = first + second;

        // True on the first segment: halfway along it
        const inFirst = positionAlong(path, first / 2 / total);
        expect(inFirst[0]).toBeCloseTo(44, 6);
        expect(inFirst[1]).toBeCloseTo(-84.5, 6);

        // False on the first segment, then true on the second: halfway along it
        const inSecond = positionAlong(path, (first + second / 2) / total);
        expect(inSecond[0]).toBeCloseTo(44.5, 6);
        expect(inSecond[1]).toBeCloseTo(-84, 6);
    });

    test("TC-7: Return last point after the loop finishes", () => {
        // A NaN coordinate makes every segment length NaN, so
        // "remaining <= len" is never true and the loop runs out.
        const badPath: LatLngTuple[] = [[NaN, -85], [44, -84], [45, -84]];
        expect(positionAlong(badPath, 0.5)).toEqual([45, -84]);
    });
});

describe("positionAlong metamorphic relation: path reversal", () => {
    // MR: the point at fraction f from the start is the point at 1 - f from the end
    function expectSamePoint(actual: LatLngTuple, expected: LatLngTuple) {
        expect(actual[0]).toBeCloseTo(expected[0], 6);
        expect(actual[1]).toBeCloseTo(expected[1], 6);
    }

    test("MT-1: reversing a two-segment path and using 1 - f gives the same point", () => {
        const source: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];
        const fraction = 0.25;
        const followUp = [...source].reverse();

        expectSamePoint(positionAlong(followUp, 1 - fraction), positionAlong(source, fraction));
    });

    test("MT-2: reversing an irregular diagonal path and using 1 - f gives the same point", () => {
        const source: LatLngTuple[] = [[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]];
        const fraction = 0.7;
        const followUp = [...source].reverse();

        expectSamePoint(positionAlong(followUp, 1 - fraction), positionAlong(source, fraction));
    });
});

describe("positionAlong metamorphic relation: longitude shift", () => {
    // MR: shifting every longitude by k shifts the result's longitude by k and leaves latitude unchanged
    function shiftLongitude(path: LatLngTuple[], k: number): LatLngTuple[] {
        return path.map(([lat, lng]) => [lat, lng + k] as LatLngTuple);
    }

    test("MT-3: shifting a two-segment path east by 2 degrees shifts the point east by 2 degrees", () => {
        const source: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];
        const fraction = 0.4;
        const k = 2;

        const sourcePoint = positionAlong(source, fraction);
        const followUpPoint = positionAlong(shiftLongitude(source, k), fraction);

        expect(followUpPoint[0]).toBeCloseTo(sourcePoint[0], 6);
        expect(followUpPoint[1]).toBeCloseTo(sourcePoint[1] + k, 6);
    });

    test("MT-4: shifting an irregular diagonal path west by 1.5 degrees shifts the point west by 1.5 degrees", () => {
        const source: LatLngTuple[] = [[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]];
        const fraction = 0.7;
        const k = -1.5;

        const sourcePoint = positionAlong(source, fraction);
        const followUpPoint = positionAlong(shiftLongitude(source, k), fraction);

        expect(followUpPoint[0]).toBeCloseTo(sourcePoint[0], 6);
        expect(followUpPoint[1]).toBeCloseTo(sourcePoint[1] + k, 6);
    });
});
