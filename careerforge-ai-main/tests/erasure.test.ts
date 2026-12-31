import { beforeEach, expect, it, vi } from "vitest";
import { erase } from "../src/lib/rights";
import { deleteUser, type User } from "firebase/auth";
import { remove } from "firebase/database";
vi.mock("../src/lib/firebase", () => ({ database: {} }));
vi.mock("../src/lib/storage", () => ({ clearOptional: vi.fn() }));
vi.mock("firebase/auth", () => ({ deleteUser: vi.fn() }));
vi.mock("firebase/database", () => ({ ref: vi.fn(), remove: vi.fn() }));
const mock = (age = 0) =>
  ({
    uid: "test",
    getIdTokenResult: async () => ({ authTime: new Date(Date.now() - age).toISOString() }),
  }) as unknown as User;
beforeEach(() => vi.clearAllMocks());
it("preserves both records when login is stale", async () => {
  await expect(erase(mock(500000))).rejects.toThrow(/Sign out/);
  expect(remove).not.toHaveBeenCalled();
});
it("preserves identity on failed removal", async () => {
  vi.mocked(remove).mockRejectedValueOnce(Error());
  await expect(erase(mock())).rejects.toThrow(/workspace removal/);
  expect(deleteUser).not.toHaveBeenCalled();
});
it("supports idempotent retry after partial failure", async () => {
  vi.mocked(deleteUser).mockRejectedValueOnce(Error());
  await expect(erase(mock())).rejects.toThrow(/unconfirmed/);
  await erase(mock());
  expect(remove).toHaveBeenCalledTimes(2);
  expect(deleteUser).toHaveBeenCalledTimes(2);
});
