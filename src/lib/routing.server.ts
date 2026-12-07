import { config } from "dotenv";
import {
    distanceMeters,
    FALLBACK_SPEED_METERS_PER_SECOND,
    type LatLngTuple,
} from "../simulation/RouteMath.ts";

config();

export interface CrewRoute {
    path: LatLngTuple[];
    durationSec: number;
}

interface OsrmRouteResponse {
    code: string;
    routes?: {
        duration: number;
        geometry: { coordinates: [number, number][] };
    }[];
}

// OSRM route endpoint, e.g. http://localhost:5000/route/v1
const osrmUrl = process.env.OSRM_URL;

if (!osrmUrl) {
    console.warn("OSRM_URL is not set; crews will travel in straight lines.");
}

function straightLineRoute(from: LatLngTuple, to: LatLngTuple): CrewRoute {
    return {
        path: [from, to],
        durationSec: distanceMeters(from, to) / FALLBACK_SPEED_METERS_PER_SECOND,
    };
}

function isLatLng(value: unknown): value is LatLngTuple {
    return (
        Array.isArray(value) &&
        value.length === 2 &&
        value.every((n) => typeof n === "number" && Number.isFinite(n)) &&
        Math.abs(value[0]) <= 90 &&
        Math.abs(value[1]) <= 180
    );
}

// Road route between two [lat, lng] points. Runs on the server as a server
// action. Never rejects for valid input: falls back to a straight line if
// OSRM is unavailable or finds no route.
export async function fetchRoute(from: LatLngTuple, to: LatLngTuple): Promise<CrewRoute> {
    if (!isLatLng(from) || !isLatLng(to)) {
        throw new Error("Invalid route coordinates.");
    }

    if (!osrmUrl) {
        return straightLineRoute(from, to);
    }

    // OSRM expects lng,lat order
    const coords = `${from[1]},${from[0]};${to[1]},${to[0]}`;
    const url = `${osrmUrl.replace(/\/+$/, "")}/driving/${coords}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`OSRM responded with HTTP ${response.status}`);
        }

        const data = (await response.json()) as OsrmRouteResponse;
        const route = data.routes?.[0];

        if (data.code !== "Ok" || !route || route.geometry.coordinates.length === 0) {
            throw new Error(`OSRM found no route (code ${data.code})`);
        }

        return {
            path: route.geometry.coordinates.map(([lng, lat]): LatLngTuple => [lat, lng]),
            durationSec: route.duration,
        };
    } catch (error) {
        console.warn("Routing failed; using straight line.", error);
        return straightLineRoute(from, to);
    }
}
