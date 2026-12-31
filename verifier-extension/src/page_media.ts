import { isSupportedFileName, MAX_FILE_BYTES } from "app/media_files";

export type MediaProblem = "pageOnly" | "notMedia" | "downloadFailed" | "tooLarge";

export type MediaDownload =
    | { kind: "file"; file: File }
    | { kind: "needsAccess"; origin: string }
    | { kind: "problem"; problem: MediaProblem };

/** What Chrome sends for images. Servers may pick a format from it, so asking the same way gets the file the page shows. */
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

function hasAccess(origin: string): Promise<boolean>
{
    return chrome.permissions.contains({ origins: [`${origin}/*`] });
}

/** Must be called directly from a click, or Chrome refuses to ask. */
export function requestAccess(origin: string): Promise<boolean>
{
    return chrome.permissions.request({ origins: [`${origin}/*`] });
}

export async function downloadMedia(address: string): Promise<MediaDownload>
{
    if (!URL.canParse(address)) return problem("downloadFailed");
    const url = new URL(address);
    if (url.protocol === "blob:") return problem("pageOnly");
    if (!["http:", "https:", "data:"].includes(url.protocol)) return problem("downloadFailed");

    try
    {
        // Cookies are left out: the check never acts as the signed-in person.
        const response = await fetch(url, { credentials: "omit", headers: { Accept: IMAGE_ACCEPT } });
        if (!response.ok) return problem("downloadFailed");

        const mediaType = (response.headers.get("Content-Type") ?? "").split(";")[0].trim();
        if (mediaType === "text/html") return problem("notMedia");
        if (Number(response.headers.get("Content-Length")) > MAX_FILE_BYTES) return problem("tooLarge");

        const body = await response.blob();
        if (body.size > MAX_FILE_BYTES) return problem("tooLarge");
        return { kind: "file", file: new File([body], mediaFileName(url, mediaType), { type: mediaType }) };
    }
    catch
    {
        // Chrome reports a site that blocks other origins and a network failure the same way.
        const mayNeedAccess = url.protocol !== "data:" && !await hasAccess(url.origin);
        return mayNeedAccess ? { kind: "needsAccess", origin: url.origin } : problem("downloadFailed");
    }
}
