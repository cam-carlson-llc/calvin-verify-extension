import { expect, it } from "vitest";
import { largerVersion } from "../src/larger_version";

const base = "https://news.example/story/";
const media = (overrides: object) => ({ shown: `${base}cat-400.jpg`, base, sizeLists: [], link: null, ...overrides });

it("picks the largest size from the list that holds the shown file", () =>
{
    const sizeLists = ["other-9000.webp 9000w", "cat-400.jpg 400w, cat-1600.jpg 1600w, cat-800.jpg 800w"];
    expect(largerVersion(media({ sizeLists }))).toBe(`${base}cat-1600.jpg`);
});

it("reads pixel densities, entries without a size, and commas inside addresses", () =>
{
    const sizeLists = ["cat-400.jpg, /img/w_800,q_90/cat.jpg 2x"];
    expect(largerVersion(media({ sizeLists }))).toBe("https://news.example/img/w_800,q_90/cat.jpg");
});

it("prefers an image file that the picture links to", () =>
{
    expect(largerVersion(media({ link: "/originals/cat.jpg", sizeLists: ["cat-400.jpg 400w, cat-800.jpg 800w"] })))
        .toBe("https://news.example/originals/cat.jpg");
});

it.each([
    ["the shown file is already the largest", { sizeLists: ["cat-400.jpg 400w, cat-200.jpg 200w"] }],
    ["the picture links to an article", { link: "/story/more" }],
    ["the page lists nothing else", {}]
])("finds nothing when %s", (_case, overrides) =>
{
    expect(largerVersion(media(overrides))).toBeNull();
});
