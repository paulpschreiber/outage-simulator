import type { ReactNode } from "react";

interface SideBarProps {
  title: String;
  alignment?: "left" | "right";
  children?: ReactNode;
}

export function SideBar({ title, alignment, children }: SideBarProps) {
  return (
    <>
      <div
        className={
          alignment == "right"
            ? "absolute top-10 right-20"
            : "absolute top-10 left-20"
        }
      >
        <div className="relative z-4 flex h-[calc(100vh-20rem)] w-full max-w-[20rem] flex-col rounded-xl bg-white bg-clip-border pb-4 text-gray-700 shadow-xl shadow-blue-gray-900/5">
          <div className="p-4 mb-2">
            <h5 className="block font-sans text-xl antialiased font-semibold leading-snug tracking-normal text-blue-gray-900">
              {title}
            </h5>
          </div>
          <div className="flex min-w-[240px] flex-col divide-y font-sans text-base font-normal text-blue-gray-700 overflow-y-auto scrollbar-thin">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
