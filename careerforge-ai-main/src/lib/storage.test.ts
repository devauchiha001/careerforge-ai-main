import { afterEach, expect, it, vi } from "vitest";
import { DAY } from "./retention";
import { expireStorage, remembersTheme, setRemember } from "./storage";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("expires only CareerForge preferences and old job caches", () => {
  const store: Record<string, string> = { other: "untouched", "careerforge-v3-legacy-jobs": "[]" };
  vi.stubGlobal(
    "localStorage",
    Object.assign(store, {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    }),
  );
  vi.stubGlobal("document", { documentElement: { dataset: { theme: "dark" } } });
  vi.useFakeTimers();
  expect(remembersTheme()).toBe(false);
  setRemember(true);
  expect(store["cf-theme"]).toBe("dark");
  expect(store["careerforge-v3-legacy-jobs"]).toBeUndefined();
  vi.setSystemTime(Date.now() + 30 * DAY);
  expireStorage();
  expect(store["cf-theme"]).toBeUndefined();
  expect(store.other).toBe("untouched");
  setRemember(true);
  setRemember(false);
  expect(remembersTheme()).toBe(false);
});
