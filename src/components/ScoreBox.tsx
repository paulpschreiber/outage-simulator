export function ScoreBox(args: { score: number }) {
  return (
    <>
      <div className="absolute bottom-5 left-20">
        {" "}
        <div className="relative z-10 flex h-10 w-full flex-col rounded-xl bg-white bg-clip-border p-4 text-gray-700 shadow-xl shadow-blue-gray-900/5">
          <div className="p-4 mb-2">
            <h5 className="block font-sans text-xl antialiased font-semibold leading-snug tracking-normal text-blue-gray-900">
              Score: {args.score}
            </h5>
          </div>
        </div>
      </div>
    </>
  );
}
