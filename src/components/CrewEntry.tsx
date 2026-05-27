import type Crew from "../classes/Crew";
import type { LatLngExpression } from "leaflet";

export function CrewEntry(args: { crew: Crew; entryClicked: Function; }) {
  const crewPos : LatLngExpression = [args.crew.location.x, args.crew.location.y];

  return (
    <>
      <div className="pt-2 pb-2 hover:bg-gray-200" onClick={() => {
        console.log(args.crew.name, " entry clicked");
        args.entryClicked(crewPos);
      }}>
        <span className="text-base pl-5">{args.crew.name}</span>
        <div className="flex">
          <span className="text-sm pl-5">Efficiency: {args.crew.efficiency}</span>
          <span className="text-sm pl-5">Cost: {args.crew.cost}</span>
          </div>
      </div>
    </>
  );
}
