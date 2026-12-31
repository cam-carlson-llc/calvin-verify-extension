import { beforeEach, expect, it, vi } from "vitest";
import { stopWatchingRemovedSites } from "../src/page_access";
import { allowedSites, borrowAccess, removeAccess, returnBorrowedAccess } from "../src/site_access";

const KEPT = "https://photos.example/*";
let origins: string[];

beforeEach(() =>
{
    origins = [KEPT];
    let stored: Record<string, unknown> = {};
    vi.stubGlobal("chrome", {
        permissions: {
            getAll: async () => ({ origins }),
            contains: async (wanted: { origins: string[] }) => wanted.origins.every((origin) => origins.includes(origin)),
            request: async (wanted: { origins: string[] }) => { origins = [...origins, ...wanted.origins]; return true; },
            remove: async (unwanted: { origins: string[] }) => { origins = origins.filter((origin) => !unwanted.origins.includes(origin)); return true; }
        },
        storage: { local: {
            get: async () => stored,
            set: async (items: Record<string, unknown>) => { stored = items; },
            remove: async () => { stored = {}; }
        } }
    });
});

it("lists only sites that stay allowed, not ones borrowed for a check", async () =>
{
    await borrowAccess(["https://cdn.example"]);
    expect(origins).toHaveLength(2);
    expect(await allowedSites()).toEqual([KEPT]);

    await returnBorrowedAccess();
    expect(origins).toEqual([KEPT]);
});

it("stops watching right-clicks on a site that was removed", async () =>
{
    const unregisterContentScripts = vi.fn(async () => {});
    vi.stubGlobal("chrome", { ...chrome, scripting: {
        getRegisteredContentScripts: async () => [{ id: "kept", matches: [KEPT] }, { id: "gone", matches: ["https://gone.example/*"] }],
        unregisterContentScripts
    } });

    await stopWatchingRemovedSites();
    expect(unregisterContentScripts).toHaveBeenCalledExactlyOnceWith({ ids: ["gone"] });

    await removeAccess(KEPT);
    expect(await allowedSites()).toEqual([]);
});
