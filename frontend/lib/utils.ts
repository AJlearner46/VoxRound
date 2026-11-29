import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Shared focus ring: 2px lighter-plum ring with a bg-colored offset gap. */
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** Motion defaults from the brief: 180–280ms, no bounce. */
export const EASE = [0.22, 1, 0.36, 1] as const;
