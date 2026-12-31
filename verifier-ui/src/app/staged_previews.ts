import { isImageFileName } from "app/media_files";
import type { StagedFile } from "app/types";

const urls = new Map<string, string>();

/** Reuse previews across renders; release bytes when a staged file leaves the tray. */
export function syncStagedPreviews(items: StagedFile[]): ReadonlyMap<string, string>
{
    const retained = new Set(items.map((item) => item.id));
    for (const [id, url] of urls) if (!retained.has(id)) { URL.revokeObjectURL(url); urls.delete(id); }
    for (const item of items) if (isImageFileName(item.file.name) && !urls.has(item.id)) urls.set(item.id, URL.createObjectURL(item.file));
    return urls;
}
