// Minimal typings for the parts of leaflet-routing-machine this project uses.
import "leaflet";

declare module "leaflet" {
    namespace Routing {
        interface Waypoint {
            latLng: LatLng;
        }

        interface IRoute {
            coordinates: LatLng[];
            summary: {
                totalTime: number;
                totalDistance: number;
            };
        }

        interface RoutingError {
            status: number | string;
            message: string;
        }

        interface IRouter {
            route(
                waypoints: Waypoint[],
                callback: (error: RoutingError | null, routes?: IRoute[]) => void,
                context?: unknown,
                options?: unknown
            ): void;
        }

        interface OSRMOptions {
            serviceUrl?: string;
            profile?: string;
            timeout?: number;
        }

        function osrmv1(options?: OSRMOptions): IRouter;
        function waypoint(latLng: LatLng, name?: string): Waypoint;
    }
}
