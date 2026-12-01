import L from "./leafletGlobal";
import "leaflet-routing-machine";
import {
    distanceMeters,
    FALLBACK_SPEED_METERS_PER_SECOND,
    type LatLngTuple,
} from "../simulation/RouteMath";

export { positionAlong, travelMsFor, type LatLngTuple } from "../simulation/RouteMath";

export interface CrewRoute {
    path: LatLngTuple[];
    durationSec: number;
}

const osrmUrl = import.meta.env.VITE_OSRM_URL;

const router = osrmUrl
    ? L.Routing.osrmv1({ serviceUrl: osrmUrl, profile: "driving" })
    : null;

if (!router) {
    console.warn("VITE_OSRM_URL is not set; crews will travel in straight lines.");
}

function straightLineRoute(from: LatLngTuple, to: LatLngTuple): CrewRoute {
    return {
        path: [from, to],
        durationSec: distanceMeters(from, to) / FALLBACK_SPEED_METERS_PER_SECOND,
    };
}

// Road route between two [lat, lng] points. Never rejects: falls back to a
// straight line if OSRM is unavailable or finds no route.
export function fetchRoute(from: LatLngTuple, to: LatLngTuple): Promise<CrewRoute> {
    if (!router) {
        return Promise.resolve(straightLineRoute(from, to));
    }

    return new Promise((resolve) => {
        router.route(
            [L.Routing.waypoint(L.latLng(from)), L.Routing.waypoint(L.latLng(to))],
            (error, routes) => {
                const route = routes?.[0];

                if (error || !route || route.coordinates.length === 0) {
                    console.warn("Routing failed; using straight line.", error);
                    resolve(straightLineRoute(from, to));
                    return;
                }

                resolve({
                    path: route.coordinates.map((c): LatLngTuple => [c.lat, c.lng]),
                    durationSec: route.summary.totalTime,
                });
            }
        );
    });
}
