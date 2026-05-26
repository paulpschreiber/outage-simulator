import type Crew from "../classes/Crew";

export function CrewEntry(args: { crew: Crew }) {
  return (
    <>
      <div className="pt-2 pb-2 rounded-md hover:bg-gray-200">
        <span className="text-base pl-5">{args.crew.name}</span>
        <div className="flex">
          <span className="text-sm pl-5">Efficiency: {args.crew.efficiency}</span>
          <span className="text-sm pl-5">Cost: {args.crew.cost}</span>
          </div>
      </div>
    </>
  );
}
