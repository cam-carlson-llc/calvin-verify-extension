import type { PageTarget } from "./page_access";
import type { MenuClick } from "./page_script";

/** `srcUrl` is missing when the click wasn't on media that the browser recognizes. */
export type CheckRequest = MenuClick & PageTarget;

/**
 * Hands a menu click from the background worker to the side panel of the same window.
 * The panel may still be opening, so the request waits in session storage, which is memory only.
 */
const keyFor = (windowId: number) => `pending-check:${windowId}`;

export async function requestCheck(windowId: number, request: CheckRequest): Promise<void>
{
    // The time makes a repeat of the same request count as a change.
    await chrome.storage.session.set({ [keyFor(windowId)]: { ...request, requestedAt: Date.now() } });
}

export async function onCheckRequested(windowId: number, check: (request: CheckRequest) => void): Promise<void>
{
    const key = keyFor(windowId);

    const take = (request: unknown) =>
    {
        if (!request) return;
        void chrome.storage.session.remove(key);
        check(request as CheckRequest);
    };

    chrome.storage.session.onChanged.addListener((changes) => take(changes[key]?.newValue));
    take((await chrome.storage.session.get(key))[key]);
}
