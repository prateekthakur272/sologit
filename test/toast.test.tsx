// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toast } from "@/app/Toast";
import { inferToastTone, useUiStore } from "@/state/uiStore";

beforeEach(() => {
  vi.useFakeTimers();
  useUiStore.getState().dispose();
  useUiStore.setState({ toasts: [], toast: null, toastActions: [] });
});

afterEach(() => {
  cleanup();
  useUiStore.getState().dispose();
  vi.useRealTimers();
});

describe("toast system", () => {
  it("infers tones accurately and supports explicit override", () => {
    expect(inferToastTone("Fetched latest changes")).toBe("success");
    expect(inferToastTone('Saved profile "Work"')).toBe("success");
    expect(inferToastTone("Merge conflicts in 2 file(s)")).toBe("warning");
    expect(inferToastTone("Push failed")).toBe("error");
    expect(inferToastTone("Checking for updates")).toBe("info");
  });

  it("stacks up to 3 toasts and deduplicates identical messages", () => {
    const ui = useUiStore.getState();
    ui.showToast("First");
    ui.showToast("Second");
    ui.showToast("Second");
    ui.showToast("Third");
    ui.showToast("Fourth");
    expect(useUiStore.getState().toasts.map((t) => t.message)).toEqual(["Second", "Third", "Fourth"]);
  });

  it("pauses auto-dismiss on hover and runs action button on click", () => {
    const onUndo = vi.fn();
    render(<Toast />);
    act(() => {
      useUiStore.getState().showToast("Deleted branch feature/x", {
        duration: 2000,
        actions: [{ label: "Undo", onTap: onUndo }],
      });
    });
    const banner = screen.getByRole("status");
    expect(screen.getByText("Deleted branch feature/x")).toBeTruthy();

    // Hover pauses timer
    fireEvent.mouseEnter(banner);
    act(() => vi.advanceTimersByTime(3000));
    expect(useUiStore.getState().toasts).toHaveLength(1);

    // Leaving resumes remaining timer
    fireEvent.mouseLeave(banner);
    act(() => vi.advanceTimersByTime(2100));
    expect(useUiStore.getState().toasts).toHaveLength(0);

    // Action button fires and dismisses toast
    act(() => {
      useUiStore.getState().showToast("Undid action", {
        actions: [{ label: "Retry", onTap: onUndo }],
      });
    });
    fireEvent.click(screen.getByText("Retry"));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(useUiStore.getState().toasts).toHaveLength(0);
  });
});
