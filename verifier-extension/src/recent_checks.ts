import type { OutputRecord } from "app/types";

export type RecentCheck = { checkedAt: number; records: OutputRecord[] };

const KEY = "recent-checks";
const MAX_CHECKS = 20;

export async function recentChecks(): Promise<RecentCheck[]>
{
    return ((await chrome.storage.local.get(KEY))[KEY] as RecentCheck[] | undefined) ?? [];
}

/** Keeps results, never the files. Saving again with the same time replaces the earlier entry. */
export async function rememberCheck(check: RecentCheck): Promise<void>
{
    const others = (await recentChecks()).filter(({ checkedAt }) => checkedAt !== check.checkedAt);
    const checks = [check, ...others].slice(0, MAX_CHECKS);
    while (checks.length)
    {
        try
        {
            return await chrome.storage.local.set({ [KEY]: checks });
        }
        catch
        {
            // Out of space, so the oldest makes room.
            checks.pop();
        }
    }
}

export function clearRecentChecks(): Promise<void>
{
    return chrome.storage.local.remove(KEY);
}

export function onRecentChecksChanged(update: () => void): void
{
    chrome.storage.local.onChanged.addListener((changes) =>
    {
        if (KEY in changes) update();
    });
}
