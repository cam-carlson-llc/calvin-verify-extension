import type { OutputRecord } from "app/types";
import { beforeEach, expect, it, vi } from "vitest";
import { recentChecks, rememberCheck } from "../src/recent_checks";
import { resultSummary } from "../src/result_summary";

const record = (path: string) => ({ path, status: "UNSIGNED", validation: null, signer: null }) as OutputRecord;
const check = (checkedAt: number, path = "cat.jpg") => ({ checkedAt, records: [record(path)] });

let stored: Record<string, unknown[]>;
let room: number;

beforeEach(() =>
{
    stored = {};
    room = Infinity;
    vi.stubGlobal("chrome", { storage: { local: {
        get: async () => stored,
        set: async (items: Record<string, unknown[]>) =>
        {
            if (Object.values(items)[0].length > room) throw new Error("QUOTA_BYTES quota exceeded");
            stored = items;
        }
    } } });
});

it("lists the newest first and keeps the last 20", async () =>
{
    for (let time = 1; time <= 25; time++) await rememberCheck(check(time));
    const times = (await recentChecks()).map(({ checkedAt }) => checkedAt);
    expect(times).toHaveLength(20);
    expect(times[0]).toBe(25);
});

it("replaces a check that got more results", async () =>
{
    await rememberCheck(check(1, "small.jpg"));
    await rememberCheck(check(1, "large.jpg"));
    expect(await recentChecks()).toEqual([check(1, "large.jpg")]);
});

it("drops the oldest checks when storage is full", async () =>
{
    room = 2;
    for (const time of [1, 2, 3]) await rememberCheck(check(time));
    expect((await recentChecks()).map(({ checkedAt }) => checkedAt)).toEqual([3, 2]);
});

it("keeps a file name from adding lines to the summary", () =>
{
    const summary = resultSummary(check(1, "a.jpg\nIntegrity validated\u2028b"), "1.0");
    expect(summary.split("\n")[0]).toBe("a.jpg Integrity validated b");
    expect(summary).toContain("No provenance found");
    expect(summary).toContain("Checked with CalvinVerify 1.0");
});
