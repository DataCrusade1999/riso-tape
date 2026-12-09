// Fake timers for tick-driven components (heartbeat, live log, toasts). advance() runs inside
// act() so React flushes the updates the timers cause. Real timers come back after each test.
import { act } from "@testing-library/react";
import { vi } from "vitest";

export function useFakeTimers(): { advance: (ms: number) => Promise<void> } {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
  return {
    advance: (ms) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      }),
  };
}
