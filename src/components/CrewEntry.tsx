export function CrewEntry(args: { crew: number }) {
  return (
    <>
      <div>
        <span className="pl-5">Crew {args.crew}</span>
      </div>
    </>
  );
}
