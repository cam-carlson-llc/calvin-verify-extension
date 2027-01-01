import { intakeFiles } from "app/file_intake";
import { MAX_FILE_BYTES, SUPPORTED_EXTENSIONS } from "app/media_files";
import type { PreviewController } from "app/preview";
import { query } from "app/render";
import { wireResultInteractions } from "app/result_interactions";
import { createResultsViewController } from "app/results_view";
import { attachThumbnails, revokeThumbnails } from "app/thumbnails";
import type { OutputRecord } from "app/types";
import { verifyFiles } from "app/verify";
import { copy } from "./copy";
import { droppedMedia } from "./dropped_media";
import { largerVersion } from "./larger_version";
import { checkImages, withRetried, type PageCheck } from "./page_check";
import { downloadMedia } from "./page_media";
import { exitPicker, listImages, locateMedia, pickMedia, watchRightClicks, type PageTarget } from "./page_access";
import type { Located, PageMedia } from "./page_script";
import { onCheckRequested, type CheckRequest } from "./pending_check";
import { fillNoRecordHelp, wireAllowedSites, wireRecentChecks, wireSaving } from "./panel_sections";
import { rememberCheck, type RecentCheck } from "./recent_checks";
import { borrowAccess, requestAccess, returnBorrowedAccess } from "./site_access";

const SITE = "https://calverify.com";

const resultsView = createResultsViewController();
/** A check's signal is aborted when a newer one starts, which stops its downloads and keeps its result from being shown. */
type Check = { startedAt: number; signal: AbortSignal };

let shown: RecentCheck = { checkedAt: 0, records: [] };
let latestCheck = new AbortController();
let picking: PageTarget | null = null;
let waitingForToolbarClick = false;
/** Private browsing leaves no history. Assumed until the window says otherwise. */
let isPrivateWindow = true;

function beginCheck(): Check
{
    latestCheck.abort();
    latestCheck = new AbortController();
    waitingForToolbarClick = false;
    stopPicking();
    revokeThumbnails();
    shown = { checkedAt: 0, records: [] };
    query("#results").innerHTML = "";
    query("#result-actions").hidden = true;
    query("#no-record").hidden = true;
    return { startedAt: Date.now(), signal: latestCheck.signal };
}

type NoticeAction = { label: string; run: () => void };

function showNotice(text: string, action?: NoticeAction): void
{
    query("#notice").hidden = !text;
    query("#notice-text").textContent = text;

    const button = query<HTMLButtonElement>("#notice-action");
    button.hidden = !action;
    button.textContent = action?.label ?? "";
    button.onclick = action?.run ?? null;
}

function askForAccess(origin: string, message: (host: string) => string, retry: () => void): void
{
    const host = new URL(origin).host;
    const allow = async () =>
    {
        if (await requestAccess(origin)) retry();
    };
    showNotice(message(host), { label: copy.allowSite(host), run: () => void allow() });
}

async function verify(files: File[]): Promise<OutputRecord[]>
{
    showNotice(copy.checking);
    return verifyFiles(files.map((file) => ({ path: file.name, file })));
}

function showResults(check: RecentCheck, files: File[]): void
{
    showNotice("");
    shown = check;
    attachThumbnails(check.records, files);
    resultsView.render(check.records);
    query("#result-actions").hidden = false;
    query("#no-record").hidden = !check.records.some(({ status }) => status === "UNSIGNED");
}

async function showNewResults({ startedAt }: Check, records: OutputRecord[], files: File[]): Promise<void>
{
    const check = { checkedAt: startedAt, records };
    showResults(check, files);
    if (!isPrivateWindow) await rememberCheck(check);
}

function reopen(check: RecentCheck): void
{
    beginCheck();
    showResults(check, []);
}

async function checkFiles(files: File[]): Promise<void>
{
    const check = beginCheck();
    const { accepted, rejected } = intakeFiles(files, { maxFileBytes: MAX_FILE_BYTES });
    if (!accepted.length)
    {
        showNotice(rejected.some(({ kind }) => kind === "limit") ? copy.tooLarge : copy.nothingToCheck);
        return;
    }

    const checked = await verify(accepted);
    if (!check.signal.aborted) await showNewResults(check, checked, accepted);
}

async function checkPageMedia(media: PageMedia): Promise<void>
{
    const check = beginCheck();
    const retry = () => void checkPageMedia(media);
    showNotice(copy.downloading);

    const download = await downloadMedia(media.shown, check.signal);
    if (check.signal.aborted) return;
    if (download.kind === "needsAccess") return askForAccess(download.origin, copy.needsAccess, retry);
    if (download.kind === "problem") return showNotice(copy[download.problem]);

    const [record] = await verify([download.file]);
    if (check.signal.aborted) return;
    await showNewResults(check, [record], [download.file]);

    // Sites often remove the record when they shrink an image, so a missing one is worth a second look.
    const larger = record.status === "UNSIGNED" ? largerVersion(media) : null;
    if (larger && !check.signal.aborted) await checkLargerVersion(larger, record, download.file, check, retry);
}

/** Adds the larger copy's result to the shown copy's, each labelled, so it is clear which file each one is about. */
async function checkLargerVersion(address: string, shownRecord: OutputRecord, shownFile: File, check: Check, retry: () => void): Promise<void>
{
    showNotice(copy.checkingLarger);
    const download = await downloadMedia(address, check.signal);
    if (check.signal.aborted) return;
    if (download.kind === "needsAccess") return askForAccess(download.origin, copy.largerNeedsAccess, retry);
    if (download.kind === "problem") return showNotice(copy.largerFailed);
    // A linked image isn't always a bigger copy.
    if (download.file.size <= shownFile.size) return showNotice("");

    const [larger] = await verify([download.file]);
    if (check.signal.aborted) return;

    revokeThumbnails();
    await showNewResults(
        check,
        [{ ...larger, path: copy.largerCopy(larger.path) }, { ...shownRecord, path: copy.shownCopy(shownRecord.path) }],
        [download.file, shownFile]
    );
    if (check.signal.aborted) return;
    showNotice(larger.status === "UNSIGNED" ? copy.neitherHasRecord : copy.largerChecked);
}

async function checkFromMenu({ srcUrl, linkUrl, tabId, frameId }: CheckRequest): Promise<void>
{
    const { signal } = beginCheck();
    showNotice(copy.downloading);

    const target = { tabId, frameId };
    const located = await locateMedia(target, { srcUrl, linkUrl }).catch(() => null);
    if (signal.aborted) return;

    if (located?.media) await checkPageMedia(located.media);
    // The clicked address is enough on its own; the page only adds larger versions.
    else if (srcUrl) await checkPageMedia({ shown: srcUrl, base: srcUrl, sizeLists: [], link: null });
    else if (located) await pickThenCheck(target, located, signal);
    else showNotice(copy.pageBlocked);
}

async function pickThenCheck(target: PageTarget, { sawClick, origin }: Located, signal: AbortSignal): Promise<void>
{
    // Only a click that nobody saw could have been on an image, so only then is there a step to skip next time.
    if (sawClick || !origin.startsWith("http")) showNotice(copy.pickOnPage);
    else offerDirectChecks(origin);

    picking = target;
    const media = await pickMedia(target, copy.picker).catch(() => null);
    if (signal.aborted) return;

    picking = null;
    if (media) await checkPageMedia(media);
    else showNotice("");
}

function offerDirectChecks(origin: string): void
{
    const host = new URL(origin).host;
    const allow = async () =>
    {
        if (!await requestAccess(origin)) return;
        await watchRightClicks(origin);
        if (picking) showNotice(copy.directFromNowOn(host));
    };
    showNotice(copy.offerDirectChecks(host), { label: copy.allowSite(host), run: () => void allow() });
}

function stopPicking(): void
{
    if (!picking) return;
    // The tab may be gone already.
    exitPicker(picking).catch(() => {});
    picking = null;
}

async function checkPage(): Promise<void>
{
    const check = beginCheck();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (check.signal.aborted) return;

    let images: PageMedia[];
    try
    {
        images = await listImages({ tabId: tab.id!, frameId: 0 });
    }
    catch
    {
        if (check.signal.aborted) return;
        // The address is only readable with access, so a page that shows it is one the browser protects.
        waitingForToolbarClick = !tab.url;
        return showNotice(tab.url ? copy.page.blocked : copy.page.needsClick);
    }
    if (check.signal.aborted) return;
    if (!images.length) return showNotice(copy.page.noImages);

    const result = await checkImagesWithProgress(images, check);
    if (!check.signal.aborted) await showPageCheck(result, check);
}

function checkImagesWithProgress(images: PageMedia[], { signal }: Check): Promise<PageCheck>
{
    const stop = () =>
    {
        beginCheck();
        showNotice(copy.page.stopped);
    };
    const showProgress = (done: number) =>
    {
        if (!signal.aborted) showNotice(copy.page.checking(done, images.length), { label: copy.page.stop, run: stop });
    };
    showProgress(0);
    return checkImages(images, signal, showProgress);
}

function foundText({ found, withoutRecord }: PageCheck): string
{
    if (!found.length) return copy.page.noneFound;
    return withoutRecord ? copy.page.found(found.length) : copy.page.allFound;
}

async function showPageCheck(result: PageCheck, check: Check): Promise<void>
{
    const { found, withoutRecord, failed, blocked } = result;
    if (found.length)
    {
        revokeThumbnails();
        await showNewResults(check, found.map(({ record }) => record), found.map(({ file }) => file));
        if (check.signal.aborted) return;
    }
    query("#no-record").hidden = !withoutRecord;

    const checked = found.length + withoutRecord;
    const summary = [
        checked && copy.page.checked(checked),
        checked && foundText(result),
        failed && copy.page.failed(failed)
    ].filter(Boolean);
    if (!blocked.length) return showNotice(summary.join(" "));

    const origins = [...new Set(blocked.map(({ origin }) => origin))];
    const hosts = origins.map((origin) => new URL(origin).host);
    const allow = async () =>
    {
        if (!await borrowAccess(origins)) return;
        try
        {
            const retried = await checkImagesWithProgress(blocked.map(({ image }) => image), check);
            if (!check.signal.aborted) await showPageCheck(withRetried(result, retried), check);
        }
        finally
        {
            await returnBorrowedAccess();
        }
    };
    showNotice([...summary, copy.page.needsAccess(blocked.length, hosts.join(", "))].join(" "), {
        label: hosts.length === 1 ? copy.allowSite(hosts[0]) : copy.page.allowSites(hosts.length),
        run: () => void allow()
    });
}

/** A click on the toolbar icon gives access to the page that is open, so a check that needed it can go on. */
function wirePageCheck(windowId: number): void
{
    query("#check-page").textContent = copy.page.button;
    query("#check-page-hint").textContent = copy.page.hint;
    query("#check-page").addEventListener("click", () => void checkPage());
    chrome.action.onClicked.addListener((tab) =>
    {
        if (waitingForToolbarClick && tab.windowId === windowId) void checkPage();
    });
}

function wireFilePicker(): void
{
    const input = query<HTMLInputElement>("#file-input");
    input.accept = SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`).join(",");
    query("#picker").addEventListener("click", () => input.click());
    input.addEventListener("change", () =>
    {
        void checkFiles([...input.files ?? []]);
        input.value = "";
    });
}

/** The whole panel accepts drops, so nobody has to aim. */
function wireDrop(): void
{
    const setDragging = (dragging: boolean) => document.body.classList.toggle("is-dragging", dragging);

    document.addEventListener("dragover", (event) =>
    {
        event.preventDefault();
        setDragging(true);
    });
    document.addEventListener("dragleave", (event) =>
    {
        if (!event.relatedTarget) setDragging(false);
    });
    document.addEventListener("drop", (event) =>
    {
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer && droppedMedia(event.dataTransfer);
        if (!dropped) showNotice(copy.nothingToCheck);
        else if ("media" in dropped) void checkPageMedia(dropped.media);
        else void checkFiles(dropped.files);
    });
}

/** Keys go to the panel rather than the page when the panel was used last. */
function wireEscape(): void
{
    document.addEventListener("keydown", (event) =>
    {
        if (event.key !== "Escape" || !picking) return;
        stopPicking();
        showNotice("");
    });
}

/** Help links in results point at the website, and nothing should navigate the panel away. */
function openLinksInTabs(): void
{
    document.addEventListener("click", (event) =>
    {
        const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
        if (!link) return;
        event.preventDefault();
        void chrome.tabs.create({ url: new URL(link.getAttribute("href")!, SITE).href });
    });
}

/** The panel is too narrow for the website's preview dialog, so raw records open in a tab. */
const recordTab: PreviewController = {
    open: (_format, text) =>
    {
        const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        void chrome.tabs.create({ url });
    },
    openExport: () => {},
    close: () => {},
    wire: () => {}
};

async function start(): Promise<void>
{
    query("#drop-title").textContent = copy.dropTitle;
    query("#drop-hint").textContent = copy.dropHint;
    query("#limits").textContent = copy.limits;

    wireFilePicker();
    wireDrop();
    wireEscape();
    openLinksInTabs();
    wireResultInteractions();
    resultsView.wire({ preview: recordTab, getVisibleResults: () => shown.records });

    wireSaving(() => shown);
    fillNoRecordHelp();
    wireRecentChecks(reopen);
    wireAllowedSites();
    void returnBorrowedAccess();

    const { id, incognito } = await chrome.windows.getCurrent();
    isPrivateWindow = incognito;
    wirePageCheck(id!);
    await onCheckRequested(id!, (request) => void checkFromMenu(request));
}

void start();
