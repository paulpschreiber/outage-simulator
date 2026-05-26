import type Storm from "../classes/Storm";

export function StormEntry(args: { storm: Storm }) {
  return (
    <>
      <div className="pt-2 pb-2 rounded-md hover:bg-gray-200">
        <span className="text-base pl-5">{args.storm.name}</span>
        <div className="flex">
          <span className="text-sm pl-5">Damage: {args.storm.damage}</span>
          <span className="text-sm pl-5">Population Affected: {args.storm.populationAffected}</span>
          </div>
      </div>
    </>
  );
}