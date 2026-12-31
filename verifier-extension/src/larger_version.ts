import { isImageFileName } from "app/media_files";
import type { PageMedia } from "./page_script";

type SizedAddress = { address: string; size: number };

function resolve(address: string, base: string): string | null
{
    return URL.canParse(address, base) ? new URL(address, base).href : null;
}

/** Reads a `srcset` list such as "small.jpg 400w, large.jpg 1600w". An entry without a size counts as 1x. */
function sizedAddresses(sizeList: string, base: string): SizedAddress[]
{
    return [...sizeList.matchAll(/(\S*[^,\s])(?:\s+([\d.]+)[wx])?\s*(?:,|$)/g)].flatMap(([, address, size]) =>
    {
        const resolved = resolve(address, base);
        return resolved ? [{ address: resolved, size: Number(size ?? 1) }] : [];
    });
}

/**
 * A bigger copy that the page itself offers: the image file it links to, or the largest size it lists.
 * Only the list that holds the shown address is used, because other lists may hold other formats.
 */
export function largerVersion({ shown, base, sizeLists, link }: PageMedia): string | null
{
    const linked = link && resolve(link, base);
    if (linked && linked !== shown && isImageFileName(new URL(linked).pathname)) return linked;

    const sizes = sizeLists.map((list) => sizedAddresses(list, base)).find((list) => list.some(({ address }) => address === shown)) ?? [];
    const shownSize = sizes.find(({ address }) => address === shown)?.size ?? 0;
    const largest = sizes.reduce((best, next) => next.size > best.size ? next : best, { address: "", size: shownSize });
    return largest.address || null;
}
