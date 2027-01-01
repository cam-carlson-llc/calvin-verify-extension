import { afterEach, expect, it, vi } from "vitest";
import { downloadMedia, mediaFileName } from "../src/page_media";

const ADDRESS = "https://cdn.example/photos/cat.jpg";

function stubBrowser(response: Response | Error, hasAccess = false): void
{
    vi.stubGlobal("fetch", vi.fn(async () =>
    {
        if (response instanceof Error) throw response;
        return response;
    }));
    vi.stubGlobal("chrome", { permissions: { contains: async () => hasAccess } });
}

const reply = (type: string, init: ResponseInit = {}) => new Response("bytes", { ...init, headers: { "Content-Type": type, ...init.headers } });

afterEach(() => vi.unstubAllGlobals());

it.each([
    ["https://cdn.example/a/cat%20photo.jpg?w=200", "image/jpeg", "cat photo.jpg"],
    ["https://cdn.example/media/abc123", "image/webp", "abc123.webp"],
    ["https://cdn.example/", "image/png", "cdn.example.png"],
    ["https://cdn.example/100%", "application/octet-stream", "100%"],
    ["data:image/png;base64,AAAA", "image/png", "image.png"]
])("names %s", (address, type, expected) =>
{
    expect(mediaFileName(new URL(address), type)).toBe(expected);
});

it("returns the downloaded file, without sending cookies", async () =>
{
    stubBrowser(reply("image/jpeg"));
    const result = await downloadMedia(ADDRESS, new AbortController().signal);
    expect(result).toMatchObject({ kind: "file", file: { name: "cat.jpg", size: 5 } });
    expect(fetch).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ credentials: "omit" }));
});

it("asks for access to only the site that holds the file", async () =>
{
    stubBrowser(new TypeError("Failed to fetch"));
    expect(await downloadMedia(ADDRESS, new AbortController().signal)).toEqual({ kind: "needsAccess", origin: "https://cdn.example" });
});

it("doesn't ask again when access is already allowed", async () =>
{
    stubBrowser(new TypeError("Failed to fetch"), true);
    expect(await downloadMedia(ADDRESS, new AbortController().signal)).toEqual({ kind: "problem", problem: "downloadFailed" });
});

it.each([
    ["a missing file", reply("image/jpeg", { status: 404 }), "downloadFailed"],
    ["a sign-in page", reply("text/html; charset=utf-8"), "notMedia"],
    ["a file that is too large", reply("video/mp4", { headers: { "Content-Length": "600000000" } }), "tooLarge"]
])("explains %s", async (_case, response, expected) =>
{
    stubBrowser(response);
    expect(await downloadMedia(ADDRESS, new AbortController().signal)).toEqual({ kind: "problem", problem: expected });
});

it("explains media that exists only inside the page", async () =>
{
    expect(await downloadMedia("blob:https://video.example/1234", new AbortController().signal)).toEqual({ kind: "problem", problem: "pageOnly" });
});

it("stops at the size limit when the site declares no size", async () =>
{
    const endless = new ReadableStream({ pull: (controller) => controller.enqueue(new Uint8Array(1024)) });
    stubBrowser(new Response(endless, { headers: { "Content-Type": "image/jpeg" } }));
    expect(await downloadMedia(ADDRESS, new AbortController().signal, 10_000)).toEqual({ kind: "problem", problem: "tooLarge" });
    expect(vi.mocked(fetch).mock.calls[0][1]?.signal?.aborted).toBe(true);
});

it("doesn't ask for access when the download was stopped", async () =>
{
    stubBrowser(new DOMException("Stopped", "AbortError"));
    expect(await downloadMedia(ADDRESS, AbortSignal.abort())).toEqual({ kind: "problem", problem: "downloadFailed" });
});
