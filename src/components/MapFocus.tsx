import type { LatLngExpression } from "leaflet";
import { useEffect } from "react";
import { useMap } from "react-leaflet";

export function MapFocus(args : { pos : LatLngExpression} ) {
    const map = useMap();

    useEffect(() => {
        map.panTo(args.pos);
    }, [args.pos])
    return null;
}