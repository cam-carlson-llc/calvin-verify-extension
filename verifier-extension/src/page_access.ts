import type { Located, MenuClick, PageMedia, PickerText } from "./page_script";

/** The build gives the page script this name. */
const PAGE_SCRIPT = "page_script.js";

export type PageTarget = { tabId: number; frameId: number };

/** Runs `func` in the page. Chrome copies its source there, so it can use only its arguments and `calvinVerify`. */
async function run<Args extends unknown[], Result>({ tabId, frameId }: PageTarget, func: (...args: Args) => Result, args: Args): Promise<Awaited<Result>>
{
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, func, args });
    return result as Awaited<Result>;
}

/** Rejects when Chrome protects the page or the media is in another site's frame. */
export async function locateMedia(target: PageTarget, click: MenuClick): Promise<Located>
{
    const isReady = await run(target, () => globalThis.calvinVerify !== undefined, []);
    if (!isReady)
    {
        await chrome.scripting.executeScript({ target: { tabId: target.tabId, frameIds: [target.frameId] }, files: [PAGE_SCRIPT] });
    }
    return run(target, (click) => globalThis.calvinVerify!.locate(click), [click]);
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

    // Chrome's match patterns have no port: one covers every port of the host.
    const { protocol, hostname } = new URL(origin);
    await chrome.scripting.registerContentScripts([{
        id,
        matches: [`${protocol}//${hostname}/*`],
        js: [PAGE_SCRIPT],
        runAt: "document_start",
        allFrames: true
    }]);
}
