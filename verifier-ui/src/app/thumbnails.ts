import { isImageFileName } from "app/media_files";
import type { OutputRecord } from "app/types";

/**
 * Local previews so a reader can tell which result belongs to which image.
 * Object URLs point at the in-memory file; nothing is uploaded or stored.
 * Records restored from session storage after a reload have no preview.
 */
const previews = new WeakMap<OutputRecord, string>();
const created = new Set<string>();

export function attachThumbnails(records: OutputRecord[], files: File[]): void
{
    records.forEach((record, index) =>
    {
        const file = files[index];
        if (!file || record.status === "UNSUPPORTED" || !isImageFileName(file.name)) return;
        const url = URL.createObjectURL(file);
        previews.set(record, url);
        created.add(url);
    });
}

export function thumbnailHtml(record: OutputRecord): string
{
    const url = previews.get(record);
    // Decorative: the file name sits beside it. A file that cannot be drawn hides itself (see wireThumbnails).
    return url ? `<img class="result-thumb" src="${url}" alt="" width="64" height="64" loading="lazy" decoding="async" />` : "";
}

export function revokeThumbnails(): void
{
    for (const url of created) URL.revokeObjectURL(url);
    created.clear();
}

/** Damaged files often cannot be drawn; hide the broken image instead of showing an error icon. */
export function wireThumbnails(): void
{
    document.addEventListener("error", (event) =>
    {
        if (event.target instanceof HTMLImageElement && event.target.classList.contains("result-thumb")) event.target.hidden = true;
    }, true);
}
