import { isSupportedFileName, MAX_FILE_BYTES } from "app/media_files";
import { hasAccess } from "./site_access";

export type MediaProblem = "pageOnly" | "notMedia" | "downloadFailed" | "tooLarge";

export type MediaDownload =
    | { kind: "file"; file: File }
    | { kind: "needsAccess"; origin: string }
    | { kind: "problem"; problem: MediaProblem };

/** What browsers send for images. Servers may pick a format from it, so asking the same way gets the file the page shows. */
const IMAGE_ACCEPT = "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8";

const problem = (kind: MediaProblem): MediaDownload => ({ kind: "problem", problem: kind });

/** The address's last part, with an extension added from the media type when it has none. */
export function mediaFileName(url: URL, mediaType: string): string
{
    if (url.protocol === "data:") return `image.${mediaType.split("/")[1]}`;

    const lastPart = url.pathname.split("/").pop() || url.hostname;
    const name = safeDecode(lastPart);
    if (isSupportedFileName(name)) return name;

    const withExtension = `${name}.${mediaType.split("/")[1]}`;
    return isSupportedFileName(withExtension) ? withExtension : name;
}

function safeDecode(text: string): string
{
    try { return decodeURIComponent(text); }
    catch { return text; }
}

/** Counts bytes as they arrive, because a site can declare no size, or a wrong one. Returns null past the limit. */
async function readBody(body: ReadableStream<Uint8Array<ArrayBuffer>> | null, maxBytes: number): Promise<Blob | null>
{
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    const reader = body?.getReader();
    let size = 0;
    for (let part = await reader?.read(); part?.value; part = await reader?.read())
    {
        size += part.value.byteLength;
        if (size > maxBytes) return null;
        chunks.push(part.value);
    }
    return new Blob(chunks);
}

/** Aborting `signal` stops the download. The caller has to ignore the result after that. */
export async function downloadMedia(address: string, signal: AbortSignal, maxBytes = MAX_FILE_BYTES): Promise<MediaDownload>
{
    if (!URL.canParse(address)) return problem("downloadFailed");
    const url = new URL(address);
    if (url.protocol === "blob:") return problem("pageOnly");
    if (!["http:", "https:", "data:"].includes(url.protocol)) return problem("downloadFailed");

    const request = new AbortController();
    try
    {
        // Cookies are left out: the check never acts as the signed-in person.
        const response = await fetch(url, {
            credentials: "omit",
            headers: { Accept: IMAGE_ACCEPT },
            signal: AbortSignal.any([signal, request.signal])
        });
        if (!response.ok) return problem("downloadFailed");

        const mediaType = (response.headers.get("Content-Type") ?? "").split(";")[0].trim();
        if (mediaType === "text/html") return problem("notMedia");
        if (Number(response.headers.get("Content-Length")) > maxBytes) return problem("tooLarge");

        const body = await readBody(response.body, maxBytes);
        if (!body) return problem("tooLarge");
        return { kind: "file", file: new File([body], mediaFileName(url, mediaType), { type: mediaType }) };
    }
    catch
    {
        if (signal.aborted) return problem("downloadFailed");
        // Browsers report a site that blocks other origins and a network failure the same way.
        const mayNeedAccess = url.protocol !== "data:" && !await hasAccess(url.origin);
        return mayNeedAccess ? { kind: "needsAccess", origin: url.origin } : problem("downloadFailed");
    }
    finally
    {
        // Closes the connection when the rest of the file isn't wanted.
        request.abort();
    }
}
