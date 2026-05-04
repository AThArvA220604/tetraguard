/**
 * Mock helpers — services delegate here when NEXT_PUBLIC_USE_MOCK_API=true.
 * This keeps every feature service identical in shape whether it's hitting
 * a real backend or returning fixtures, so the swap is one env flag.
 */

import { env } from "@/lib/env";

export const isMock = () => env.IS_MOCK;

/** Simulate latency for a more realistic UX during dev */
export const mockDelay = (min = 200, max = 600) =>
  new Promise<void>((resolve) =>
    setTimeout(resolve, min + Math.random() * (max - min))
  );

/** Deterministic randomness for stable mock data across reloads */
export function seedRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
