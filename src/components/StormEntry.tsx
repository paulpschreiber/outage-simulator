import type { LatLngExpression } from "leaflet";
import type Storm from "../classes/Storm";

export function StormEntry(args: { storm: Storm; entryClicked: Function; }) {
  const stormPos: LatLngExpression = [args.storm.center.x, args.storm.center.y];

  return (
    <>
      <div className="pt-2 pb-2 hover:bg-gray-200" onClick={() => {
        console.log(args.storm.name, " entry clicked");
        args.entryClicked(stormPos);
      }}>
        <span className="text-base pl-5">{args.storm.name}</span>
        <div className="flex">
          <span className="text-sm pl-5">Damage: {args.storm.damage}</span>
          <span className="text-sm pl-5 pr-5">Population Affected: {args.storm.populationAffected}</span>
          </div>
      </div>
    </>
  );
}