export type LatLngTuple = [number, number];

// FR-5B: Matches GameManager.secondsPerSimulatedHour: one hour of real driving
// takes this many game seconds.
export const GAME_SECONDS_PER_DRIVING_HOUR = 30;
export const MIN_TRAVEL_MS = 1000;
export const MAX_TRAVEL_MS = 60000;

// FR-5F: Speed used to estimate travel time when no road route is available (60 km/h)
export const FALLBACK_SPEED_METERS_PER_SECOND = 60000 / 3600;

const EARTH_RADIUS_METERS = 6371000;

// Great-circle distance between two [lat, lng] points, in meters
export function distanceMeters(a: LatLngTuple, b: LatLngTuple): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;

    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

// FR-5B: Convert a real driving duration (seconds) to animation time (milliseconds)
export function travelMsFor(durationSec: number): number {
    const ms = (durationSec / 3600) * GAME_SECONDS_PER_DRIVING_HOUR * 1000;

    return Math.min(MAX_TRAVEL_MS, Math.max(MIN_TRAVEL_MS, ms));
}

// FR-5C: Point at the given fraction (0..1) of the path's total length
export function positionAlong(path: LatLngTuple[], fraction: number): LatLngTuple {
    if (path.length === 0) {
        throw new Error("positionAlong requires a non-empty path");
    }

    if (path.length === 1 || fraction <= 0) {
        return path[0];
    }

    if (fraction >= 1) {
        return path[path.length - 1];
    }

    const segmentLengths = path
        .slice(1)
        .map((point, i) => distanceMeters(path[i], point));
    const total = segmentLengths.reduce((sum, len) => sum + len, 0);

    if (total === 0) {
        return path[path.length - 1];
    }

    let remaining = fraction * total;

    for (let i = 0; i < segmentLengths.length; i++) {
        const len = segmentLengths[i];

        if (remaining <= len) {
            const t = len === 0 ? 0 : remaining / len;
            const [lat1, lng1] = path[i];
            const [lat2, lng2] = path[i + 1];

            return [lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t];
        }

        remaining -= len;
    }

    return path[path.length - 1];
}
