import type { PageMedia } from "./page_script";

export type DroppedMedia = { files: File[] } | { media: PageMedia };

function mediaIn(html: string): PageMedia | null
{
    const page = new DOMParser().parseFromString(html, "text/html");
    const element = page.querySelector("img[src], video[src], audio[src], source[src]");
    const shown = element?.getAttribute("src");
    if (!element || !shown) return null;

    const sizeList = element.getAttribute("srcset");
    return { shown, base: shown, sizeLists: sizeList ? [sizeList] : [], link: element.closest("a[href]")?.getAttribute("href") ?? null };
}

/**
 * Media dragged from a page carries its HTML; files dragged from the computer don't.
 * The address is preferred over any file the browser attaches, because that copy may have been converted.
 * A linked image also carries the link's address, so the HTML is read first.
 */
export function droppedMedia(data: DataTransfer): DroppedMedia | null
{
    const media = mediaIn(data.getData("text/html"));
    if (media) return { media };
    if (data.files.length) return { files: [...data.files] };

    const link = data.getData("text/uri-list").split(/\r?\n/).find((line) => line && !line.startsWith("#"));
    return link ? { media: { shown: link, base: link, sizeLists: [], link: null } } : null;
}
