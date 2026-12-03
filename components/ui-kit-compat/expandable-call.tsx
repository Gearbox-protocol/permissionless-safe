"use client";

import { cn } from "@gearbox-protocol/ui-kit";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

export interface ExpandablCallProps {
  header: ReactNode;
  children: ReactNode;
  index: string | number;
  isExpandable?: boolean;
}

/** A single call inside a transaction card; the header toggles the details. */
export function ExpandablCall({
  header,
  children,
  index,
  isExpandable = true,
}: ExpandablCallProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded bg-gray-900/50">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: header row toggle */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: header row toggle */}
      <div
        className={`flex ${isExpandable ? "cursor-pointer" : ""} items-center gap-2 p-3`}
        onClick={() => {
          if (isExpandable) setIsExpanded(!isExpanded);
        }}
      >
        <span className="text-muted-foreground">#{index}</span>
        {header}
        <ChevronDown
          className={cn(
            "ml-auto size-4 text-muted-foreground",
            isExpanded ? "rotate-180" : "",
            "transition-transform duration-200 ease-in-out",
          )}
        />
      </div>

      {isExpanded && (
        <div className="border-t border-gray-800 p-4 space-y-2">{children}</div>
      )}
    </div>
  );
}
