import { describe, test, expect, jest, afterEach, beforeEach } from "@jest/globals";
import {
    distanceMeters,
    FALLBACK_SPEED_METERS_PER_SECOND,
    type LatLngTuple,
} from "../simulation/RouteMath";

const FROM: LatLngTuple = [44, -85];
const TO: LatLngTuple = [45, -84];

const originalOsrmUrl = process.env.OSRM_URL;

// routing.server reads OSRM_URL when it loads, so import it fresh for each setting.
// An empty string counts as unset, and dotenv doesn't overwrite a variable that exists.
async function loadRouting(osrmUrl: string) {
    process.env.OSRM_URL = osrmUrl;
    jest.resetModules();

    return await import("../lib/routing.server");
}

function mockFetchResponse(body: unknown, ok = true, status = 200) {
    return jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok,
        status,
        json: async () => body,
    } as unknown as Response);
}

function straightLineDuration(): number {
    return distanceMeters(FROM, TO) / FALLBACK_SPEED_METERS_PER_SECOND;
}

describe("fetchRoute", () => {
    beforeEach(() => {
        jest.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();

        if (originalOsrmUrl === undefined) {
            delete process.env.OSRM_URL;
        } else {
            process.env.OSRM_URL = originalOsrmUrl;
        }
    });

    // FR-5A: the server action rejects invalid coordinates
    test("throws for invalid coordinates", async () => {
        const { fetchRoute } = await loadRouting("");

        await expect(fetchRoute([91, 0], TO)).rejects.toThrow("Invalid route coordinates.");
        await expect(fetchRoute(FROM, [0, 181])).rejects.toThrow("Invalid route coordinates.");
        await expect(fetchRoute([Number.NaN, 0], TO)).rejects.toThrow("Invalid route coordinates.");
        await expect(fetchRoute([1, 2, 3] as unknown as LatLngTuple, TO)).rejects.toThrow();
        await expect(fetchRoute("44,-85" as unknown as LatLngTuple, TO)).rejects.toThrow();
    });

    // FR-5F: with no OSRM server, crews travel in a straight line at 60 km/h
    test("uses a straight line when OSRM_URL is not set", async () => {
        const fetchSpy = jest.spyOn(globalThis, "fetch");
        const { fetchRoute } = await loadRouting("");

        const route = await fetchRoute(FROM, TO);

        expect(route.path).toEqual([FROM, TO]);
        expect(route.durationSec).toBeCloseTo(straightLineDuration(), 6);
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    // FR-5A: an OSRM route is converted to [lat, lng] points
    test("returns the OSRM road route and its duration", async () => {
        const fetchSpy = mockFetchResponse({
            code: "Ok",
            routes: [{
                duration: 1234,
                geometry: { coordinates: [[-85, 44], [-84.5, 44.5], [-84, 45]] },
            }],
        });
        const { fetchRoute } = await loadRouting("http://osrm:5000/route/v1");

        const route = await fetchRoute(FROM, TO);

        expect(route.path).toEqual([[44, -85], [44.5, -84.5], [45, -84]]);
        expect(route.durationSec).toBe(1234);
        expect(fetchSpy).toHaveBeenCalledWith(
            "http://osrm:5000/route/v1/driving/-85,44;-84,45?overview=full&geometries=geojson"
        );
    });

    // FR-5A: trailing slashes on the configured URL are ignored
    test("removes trailing slashes from OSRM_URL", async () => {
        const fetchSpy = mockFetchResponse({
            code: "Ok",
            routes: [{ duration: 10, geometry: { coordinates: [[-85, 44], [-84, 45]] } }],
        });
        const { fetchRoute } = await loadRouting("http://osrm:5000/route/v1//");

        await fetchRoute(FROM, TO);

        expect(fetchSpy).toHaveBeenCalledWith(
            "http://osrm:5000/route/v1/driving/-85,44;-84,45?overview=full&geometries=geojson"
        );
    });

    // FR-5F: fall back to a straight line when OSRM fails
    test.each([
        ["an HTTP error", () => mockFetchResponse({}, false, 500)],
        ["a code other than Ok", () => mockFetchResponse({ code: "NoRoute", routes: [] })],
        ["no routes", () => mockFetchResponse({ code: "Ok" })],
        ["an empty route", () => mockFetchResponse({
            code: "Ok",
            routes: [{ duration: 5, geometry: { coordinates: [] } }],
        })],
        ["a network error", () => jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"))],
    ])("falls back to a straight line on %s", async (_label, setUpFetch) => {
        setUpFetch();
        const { fetchRoute } = await loadRouting("http://osrm:5000/route/v1");

        const route = await fetchRoute(FROM, TO);

        expect(route.path).toEqual([FROM, TO]);
        expect(route.durationSec).toBeCloseTo(straightLineDuration(), 6);
        expect(console.warn).toHaveBeenCalled();
    });
});
