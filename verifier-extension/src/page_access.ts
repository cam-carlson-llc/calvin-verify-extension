import type { Located, MenuClick, PageMedia, PickerText } from "./page_script";
import { sitePattern } from "./site_access";

/** The build gives the page script this name. */
const PAGE_SCRIPT = "page_script.js";

export type PageTarget = { tabId: number; frameId: number };

/** Runs `func` in the page. The browser copies its source there, so it can use only its arguments and `calvinVerify`. */
async function run<Args extends unknown[], Result>({ tabId, frameId }: PageTarget, func: (...args: Args) => Result, args: Args): Promise<Awaited<Result>>
{
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, func, args });
    return result as Awaited<Result>;
}

async function addPageScript(target: PageTarget): Promise<void>
{
    const isReady = await run(target, () => globalThis.calvinVerify !== undefined, []);
    if (!isReady)
    {
        await chrome.scripting.executeScript({ target: { tabId: target.tabId, frameIds: [target.frameId] }, files: [PAGE_SCRIPT] });
    }
}

/** Rejects when the browser protects the page or the media is in another site's frame. */
export async function locateMedia(target: PageTarget, click: MenuClick): Promise<Located>
{
    await addPageScript(target);
    return run(target, (click) => globalThis.calvinVerify!.locate(click), [click]);
}

/** Rejects when the browser protects the page or hasn't given access to it. */
export async function listImages(target: PageTarget): Promise<PageMedia[]>
{
    await addPageScript(target);
    return run(target, () => globalThis.calvinVerify!.listImages(), []);
}

export function pickMedia(target: PageTarget, text: PickerText): Promise<PageMedia | null>
{
    return run(target, (text) => globalThis.calvinVerify!.pick(text), [text]);
}

export function exitPicker(target: PageTarget): Promise<void>
{
    return run(target, () => globalThis.calvinVerify?.exitPicker(), []);
}

/** Notes right-clicks on an allowed site from the start, so the first one there needs no second click. */
export async function watchRightClicks(origin: string): Promise<void>
{
    const id = `right-clicks:${origin}`;
    const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
    if (registered.length) return;

    await chrome.scripting.registerContentScripts([{
        id,
        matches: [sitePattern(origin)],
        js: [PAGE_SCRIPT],
        runAt: "document_start",
        allFrames: true
    }]);
}

/** Without this, the script would start again if the site is allowed later for something else. */
export async function stopWatchingRemovedSites(): Promise<void>
{
    for (const { id, matches } of await chrome.scripting.getRegisteredContentScripts())
    {
        const isAllowed = await chrome.permissions.contains({ origins: matches });
        if (!isAllowed) await chrome.scripting.unregisterContentScripts({ ids: [id] });
    }
}
