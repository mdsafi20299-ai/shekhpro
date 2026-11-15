import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useIsMobile } from "../hooks/use-mobile";

afterEach(() => vi.restoreAllMocks());

describe("useIsMobile", () => {
  it("updates across the mobile breakpoint and removes its listener", () => {
    let change: (() => void) | undefined;
    const removeEventListener = vi.fn();
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      media: query,
      matches: true,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event, listener) => {
        change = listener as () => void;
      }),
      removeEventListener,
      dispatchEvent: vi.fn(() => true),
    }));
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(767);
    const { result, unmount } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(768);
    act(() => change?.());
    expect(result.current).toBe(false);
    unmount();
    expect(removeEventListener).toHaveBeenCalledWith("change", change);
  });
});