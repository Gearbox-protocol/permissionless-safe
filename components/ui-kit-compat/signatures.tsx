"use client";

import { CopyButton, ExternalButton, shortenHash } from "@gearbox-protocol/ui-kit";
import { Check, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Address, Hex } from "viem";

/* ---------------------------------------------------------------- timeline */

interface StepCommon {
  status: "success" | "pending" | "not-started" | "error";
}

interface Step extends StepCommon {
  type: "default";
  title: string;
}

interface ExtentionStep extends StepCommon {
  type: "extention";
  children: ReactNode;
}

export interface VerticalTimelineProps {
  steps: (Step | ExtentionStep)[];
  minWidth?: number;
}

/** Signature progress: steps with "not-started" status are not rendered. */
export function VerticalTimeline({ steps, minWidth = 300 }: VerticalTimelineProps) {
  const [showAll, setShowAll] = useState(steps.map(() => false));

  return (
    <div className="py-1">
      <div className="relative" style={{ minWidth }}>
        <div className="absolute left-[11px] top-[2px] bottom-[20px] w-[2px] h-[calc(100%-20px)] bg-gray-800" />

        <div className="space-y-4">
          {steps.map((step, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: steps have no id
            <div key={`step-${index}`}>
              {step.type === "default" && step.status !== "not-started" && (
                <div className="relative flex items-center">
                  <div
                    className={`absolute left-[2px] flex h-5 w-5 items-center justify-center rounded-full ${
                      step.status === "success"
                        ? "bg-green-500"
                        : step.status === "error"
                          ? "bg-red-500"
                          : "border-2 border-gray-600 bg-transparent"
                    }`}
                  >
                    {step.status === "success" && <Check className="size-3 text-black" />}
                    {step.status === "error" && <X className="size-3 text-black" />}
                  </div>
                  <span className="ml-10 text-foreground">{step.title}</span>
                </div>
              )}
              {step.type === "extention" && step.status !== "not-started" && (
                <div className="space-y-2">
                  <div className="relative flex items-center">
                    <div className="absolute left-[8px] h-2 w-2 rounded-full bg-green-500" />
                    <button
                      type="button"
                      onClick={() =>
                        setShowAll([
                          ...showAll.slice(0, index),
                          !showAll[index],
                          ...showAll.slice(index + 1),
                        ])
                      }
                      className="ml-10 text-green-500 hover:underline cursor-pointer"
                    >
                      {showAll[index] ? "Hide all" : "Show all"}
                    </button>
                  </div>

                  {showAll[index] && step.children}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ confirmation */

function Identicon({ address, size = 32 }: { address: string; size?: number }) {
  return (
    <div
      className="rounded-full bg-gray-700 flex items-center justify-center text-foreground text-xs"
      style={{ width: size, height: size }}
    >
      {address.slice(2, 4)}
    </div>
  );
}

export interface ConfirmationItemProps {
  confirmation: Address | Hex;
  note?: string;
  explorerUrl?: string;
}

export function ConfirmationItem({ confirmation, note, explorerUrl }: ConfirmationItemProps) {
  return (
    <div className="group relative flex items-center">
      <div className="absolute left-[8px] h-2 w-2 rounded-full bg-green-500" />
      <div className="ml-10 flex items-center gap-2">
        <Identicon address={confirmation} size={32} />
        <span className="text-foreground whitespace-nowrap">{shortenHash(confirmation)}</span>
        {note && <span className="text-gray-500 text-xs whitespace-nowrap">{note}</span>}
        <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
          <CopyButton text={confirmation} />
          {explorerUrl && <ExternalButton url={explorerUrl} />}
        </div>
      </div>
    </div>
  );
}
