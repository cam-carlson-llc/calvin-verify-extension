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
import { downloadMedia, requestAccess } from "./page_media";
import { exitPicker, locateMedia, pickMedia, watchRightClicks, type PageTarget } from "./page_access";
import type { Located, PageMedia } from "./page_script";
import { onCheckRequested, type CheckRequest } from "./pending_check";

const SITE = "https://calverify.com";

const resultsView = createResultsViewController();
let records: OutputRecord[] = [];
let latestCheck = 0;
let picking: PageTarget | null = null;

/** Starts a check and returns whether it is still the newest one, so a slow download can't replace a later result. */
function beginCheck(): () => boolean
{
    const id = ++latestCheck;
    stopPicking();
    revokeThumbnails();
    records = [];
    query("#results").innerHTML = "";
    return () => id === latestCheck;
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

function showResults(checked: OutputRecord[], files: File[]): void
{
    showNotice("");
    records = checked;
    attachThumbnails(records, files);
    resultsView.render(records);
}

async function checkFiles(files: File[]): Promise<void>
{
    const isCurrent = beginCheck();
    const { accepted, rejected } = intakeFiles(files, { maxFileBytes: MAX_FILE_BYTES });
    if (!accepted.length)
    {
        showNotice(rejected.some(({ kind }) => kind === "limit") ? copy.tooLarge : copy.nothingToCheck);
        return;
    }

    const checked = await verify(accepted);
    if (isCurrent()) showResults(checked, accepted);
}

async function checkPageMedia(media: PageMedia): Promise<void>
{
    const isCurrent = beginCheck();
    const retry = () => void checkPageMedia(media);
    showNotice(copy.downloading);

    const download = await downloadMedia(media.shown);
    if (!isCurrent()) return;
    if (download.kind === "needsAccess") return askForAccess(download.origin, copy.needsAccess, retry);
    if (download.kind === "problem") return showNotice(copy[download.problem]);

    const [shown] = await verify([download.file]);
    if (!isCurrent()) return;
    showResults([shown], [download.file]);

    // Sites often remove the record when they shrink an image, so a missing one is worth a second look.
    const larger = shown.status === "UNSIGNED" ? largerVersion(media) : null;
    if (larger) await checkLargerVersion(larger, shown, download.file, isCurrent, retry);
}

/** Adds the larger copy's result to the shown copy's, each labelled, so it is clear which file each one is about. */
async function checkLargerVersion(address: string, shown: OutputRecord, shownFile: File, isCurrent: () => boolean, retry: () => void): Promise<void>
{
    showNotice(copy.checkingLarger);
    const download = await downloadMedia(address);
    if (!isCurrent()) return;
    if (download.kind === "needsAccess") return askForAccess(download.origin, copy.largerNeedsAccess, retry);
    if (download.kind === "problem") return showNotice(copy.largerFailed);
    // A linked image isn't always a bigger copy.
    if (download.file.size <= shownFile.size) return showNotice("");

    const [larger] = await verify([download.file]);
    if (!isCurrent()) return;

    revokeThumbnails();
    showResults(
        [{ ...larger, path: copy.largerCopy(larger.path) }, { ...shown, path: copy.shownCopy(shown.path) }],
        [download.file, shownFile]
    );
    showNotice(larger.status === "UNSIGNED" ? copy.neitherHasRecord : copy.largerChecked);
}

async function checkFromMenu({ srcUrl, linkUrl, tabId, frameId }: CheckRequest): Promise<void>
{
    const isCurrent = beginCheck();
    showNotice(copy.downloading);

    const target = { tabId, frameId };
    const located = await locateMedia(target, { srcUrl, linkUrl }).catch(() => null);
    if (!isCurrent()) return;

    if (located?.media) await checkPageMedia(located.media);
    // The clicked address is enough on its own; the page only adds larger versions.
    else if (srcUrl) await checkPageMedia({ shown: srcUrl, base: srcUrl, sizeLists: [], link: null });
    else if (located) await pickThenCheck(target, located, isCurrent);
    else showNotice(copy.pageBlocked);
}

async function pickThenCheck(target: PageTarget, { sawClick, origin }: Located, isCurrent: () => boolean): Promise<void>
{
    // Only a click that nobody saw could have been on an image, so only then is there a step to skip next time.
    if (sawClick || !origin.startsWith("http")) showNotice(copy.pickOnPage);
    else offerDirectChecks(origin);

    picking = target;
    const media = await pickMedia(target, copy.picker).catch(() => null);
    if (!isCurrent()) return;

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
    resultsView.wire({ preview: recordTab, getVisibleResults: () => records });

    const { id } = await chrome.windows.getCurrent();
    await onCheckRequested(id!, (request) => void checkFromMenu(request));
}

void start();
