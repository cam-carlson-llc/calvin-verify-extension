import type { OutputRecord } from "app/types";
import { ensureWasmReady, verifyFiles } from "app/verify";
import { copy } from "./copy";
import { largerVersion } from "./larger_version";
import { downloadMedia } from "./page_media";
import type { PageMedia } from "./page_script";

export type CheckedFile = { record: OutputRecord; file: File };

export type PageCheck = {
    /** Images with a record, including records that couldn't be read. */
    found: CheckedFile[];
    withoutRecord: number;
    failed: number;
    blocked: Array<{ image: PageMedia; origin: string }>;
};

type ImageOutcome =
    | { kind: "checked" } & CheckedFile
    | { kind: "needsAccess"; origin: string }
    | { kind: "problem" };

const DOWNLOADS_AT_ONCE = 4;
/** One slow or huge image shouldn't hold up the rest of the page. */
const MAX_IMAGE_BYTES = 50 * 1024 * 1024;
const MAX_IMAGE_MS = 30_000;

async function checkAddress(address: string, signal: AbortSignal): Promise<ImageOutcome>
{
    const download = await downloadMedia(address, AbortSignal.any([signal, AbortSignal.timeout(MAX_IMAGE_MS)]), MAX_IMAGE_BYTES);
    if (download.kind !== "file") return download;

    const { file } = download;
    const [record] = await verifyFiles([{ path: file.name, file }]);
    return { kind: "checked", record, file };
}

/** Checks the shown copy, then the larger version if the shown one has no record. */
async function checkImage(image: PageMedia, signal: AbortSignal): Promise<ImageOutcome>
{
    const shown = await checkAddress(image.shown, signal);
    const largerAddress = largerVersion(image);
    if (shown.kind !== "checked" || shown.record.status !== "UNSIGNED" || !largerAddress) return shown;

    const larger = await checkAddress(largerAddress, signal);
    if (larger.kind === "needsAccess") return larger;
    if (larger.kind === "problem" || larger.file.size <= shown.file.size) return shown;
    return { ...larger, record: { ...larger.record, path: copy.largerCopy(larger.record.path) } };
}

export async function checkImages(images: PageMedia[], signal: AbortSignal, onProgress: (done: number) => void): Promise<PageCheck>
{
    // Loaded before the parallel checks, so they don't each load it. A failure shows up in every result.
    await ensureWasmReady().catch(() => {});

    const outcomes: ImageOutcome[] = [];
    const waiting = images.entries();
    let done = 0;
    const checkWaiting = async () =>
    {
        for (const [index, image] of waiting)
        {
            if (signal.aborted) return;
            outcomes[index] = await checkImage(image, signal);
            onProgress(++done);
        }
    };
    await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, checkWaiting));
    return summarize(images, outcomes);
}

function summarize(images: PageMedia[], outcomes: ImageOutcome[]): PageCheck
{
    const check: PageCheck = { found: [], withoutRecord: 0, failed: 0, blocked: [] };
    outcomes.forEach((outcome, index) =>
    {
        if (outcome.kind === "needsAccess") check.blocked.push({ image: images[index], origin: outcome.origin });
        else if (outcome.kind === "problem" || outcome.record.status === "UNSUPPORTED") check.failed++;
        else if (outcome.record.status === "UNSIGNED") check.withoutRecord++;
        else check.found.push(outcome);
    });
    return check;
}

/** Adds the images that were blocked the first time and have been checked again. */
export function withRetried(first: PageCheck, retried: PageCheck): PageCheck
{
    return {
        found: [...first.found, ...retried.found],
        withoutRecord: first.withoutRecord + retried.withoutRecord,
        failed: first.failed + retried.failed,
        blocked: retried.blocked
    };
}
