import L from "leaflet";

// leaflet-routing-machine's UMD bundle reads Leaflet from window.L, so it must
// be set before that package is imported. Keep this in its own module: ESM
// imports are hoisted, so assigning it next to the LRM import would run too late.
(window as unknown as { L: typeof L }).L = L;

export default L;
