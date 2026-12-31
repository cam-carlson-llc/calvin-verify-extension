/**
 * Runs inside a page: after the menu item is chosen there, or from the start on sites the person allowed.
 * Built as a plain script, so it can import types only.
 */

/** What the page says about one piece of media. Addresses may be relative to `base`. */
export type PageMedia = {
    shown: string;
    base: string;
    /** `srcset` lists: the same picture in several sizes. */
    sizeLists: string[];
    link: string | null;
};

export type MenuClick = { srcUrl?: string; linkUrl?: string };

export type Located = {
    media: PageMedia | null;
    /** Whether the script was already here to see the right-click. If so, finding no media means there was none. */
    sawClick: boolean;
    origin: string;
};

export type PickerText = { prompt: string; exit: string; exitHint: string };

export type PageTools = {
    locate: (click: MenuClick) => Located;
    pick: (text: PickerText) => Promise<PageMedia | null>;
    exitPicker: () => void;
    listImages: () => PageMedia[];
};

declare global
{
    /** Visible to this extension's scripts only; the page can't reach it. */
    var calvinVerify: PageTools | undefined;
}

type FoundMedia = { element: Element; address: string };

const LAYER_ID = "calvinverify-picker";
const MEDIA = "img, video, audio";
/** Icons and buttons are smaller than this, in pixels of the image itself. */
const MIN_LISTED_SIZE = 100;

let rightClicked: { media: PageMedia | null } | null = null;

function shownAddress(element: Element): string
{
    return element instanceof HTMLImageElement || element instanceof HTMLMediaElement ? element.currentSrc || element.src : "";
}

function describe({ element, address }: FoundMedia): PageMedia
{
    // Sources with a media query can hold a different crop, so they aren't the same picture.
    const sources = element.closest("picture")?.querySelectorAll("source[srcset]:not([media])") ?? [];
    return {
        shown: address,
        base: document.baseURI,
        sizeLists: [element, ...sources].map((source) => source.getAttribute("srcset")).filter((list) => list !== null),
        link: element.closest("a[href]")?.getAttribute("href") ?? null
    };
}

function elementsAt(x: number, y: number, root: DocumentOrShadowRoot = document): Element[]
{
    return root.elementsFromPoint(x, y).flatMap((element) =>
        element.shadowRoot && element.shadowRoot !== root ? [...elementsAt(x, y, element.shadowRoot), element] : [element]);
}

/** Looks beneath whatever covers the media, including media that ignores the pointer. */
function mediaAt(x: number, y: number): FoundMedia | null
{
    const isAtPoint = (element: Element) =>
    {
        const box = element.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom && element.checkVisibility();
    };
    const stack = elementsAt(x, y).filter((element) => element.id !== LAYER_ID);

    for (const layer of stack)
    {
        const media = [layer, ...layer.querySelectorAll(MEDIA)].find((element) => shownAddress(element) && isAtPoint(element));
        if (media) return { element: media, address: shownAddress(media) };
    }
    for (const element of stack)
    {
        const address = getComputedStyle(element).backgroundImage.match(/url\("(.+?)"\)/)?.[1];
        if (address) return { element, address };
    }
    return null;
}

/** The media inside a clicked link. When links to the same address differ, there is no telling which was clicked. */
function mediaInLink(address: string): FoundMedia | null
{
    const links = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")].filter((link) => link.href === address);
    const contents = links.map((link) => [...link.querySelectorAll(MEDIA)].filter(shownAddress));
    const [first] = contents[0] ?? [];
    const isOnlyChoice = first && contents.every((media) => media.length === 1 && shownAddress(media[0]) === shownAddress(first));
    return isOnlyChoice ? { element: first, address: shownAddress(first) } : null;
}

function locate({ srcUrl, linkUrl }: MenuClick): Located
{
    const clicked = rightClicked;
    rightClicked = null;
    const result = (media: PageMedia | null): Located => ({ media, sawClick: clicked !== null, origin: location.origin });

    if (srcUrl)
    {
        const element = [...document.querySelectorAll(MEDIA)].find((media) => shownAddress(media) === srcUrl);
        return result(element ? describe({ element, address: srcUrl }) : null);
    }
    if (clicked) return result(clicked.media);

    const linked = linkUrl ? mediaInLink(linkUrl) : null;
    return result(linked && describe(linked));
}

function allImages(root: ParentNode = document): HTMLImageElement[]
{
    return [...root.querySelectorAll("*")].flatMap((element) =>
    {
        if (element instanceof HTMLImageElement) return [element];
        return element.shadowRoot ? allImages(element.shadowRoot) : [];
    });
}

/** The images the page has loaded so far, each address once. */
function listImages(): PageMedia[]
{
    const loaded = allImages().filter(({ naturalWidth, naturalHeight }) => Math.min(naturalWidth, naturalHeight) >= MIN_LISTED_SIZE);
    const byAddress = new Map(loaded.map((element) => [shownAddress(element), element]));
    return [...byAddress].map(([address, element]) => describe({ element, address }));
}

function exitPicker(): void
{
    document.getElementById(LAYER_ID)?.dispatchEvent(new Event("exit"));
}

function styled<K extends keyof HTMLElementTagNameMap>(tag: K, style: string, ...children: Array<Node | string>): HTMLElementTagNameMap[K]
{
    const element = document.createElement(tag);
    element.style.cssText = style;
    element.append(...children);
    return element;
}

function pick({ prompt, exit, exitHint }: PickerText): Promise<PageMedia | null>
{
    exitPicker();

    const outline = styled("div", "position: fixed; box-sizing: border-box; border: 3px solid #17694f; outline: 2px solid #fff; background: rgb(23 105 79 / .2); pointer-events: none;");
    outline.hidden = true;

    const exitButton = styled("button", "display: flex; align-items: center; gap: 8px; padding: 8px 14px; border: 0; border-radius: 8px; background: #fff; color: #17694f; font: 600 14px system-ui, sans-serif; cursor: pointer;",
        `✕ ${exit}`, styled("kbd", "padding: 1px 5px; border: 1px solid currentColor; border-radius: 4px; font: 11px system-ui, sans-serif;", exitHint));
    exitButton.type = "button";

    const toolbar = styled("div", "position: fixed; top: 16px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 16px; padding: 8px 8px 8px 16px; border-radius: 12px; background: #17694f; color: #fff; font: 14px system-ui, sans-serif; white-space: nowrap; box-shadow: 0 6px 24px rgb(0 0 0 / .35); cursor: default;",
        prompt, exitButton);

    // A popover sits above the page's own dialogs and keeps the click from reaching the page.
    const layer = styled("div", "all: initial; position: fixed; inset: 0; width: 100vw; height: 100vh; cursor: crosshair;");
    layer.id = LAYER_ID;
    layer.popover = "manual";
    // A closed shadow root keeps the page's styles and scripts out.
    layer.attachShadow({ mode: "closed" }).append(outline, toolbar);
    document.documentElement.append(layer);
    layer.showPopover();

    return new Promise((resolve) =>
    {
        const finish = (result: PageMedia | null) =>
        {
            window.removeEventListener("keydown", onKeyDown, true);
            layer.remove();
            resolve(result);
        };
        const onKeyDown = (event: KeyboardEvent) =>
        {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopImmediatePropagation();
            finish(null);
        };

        window.addEventListener("keydown", onKeyDown, true);
        layer.addEventListener("exit", () => finish(null));
        toolbar.addEventListener("click", (event) => event.stopPropagation());
        exitButton.addEventListener("click", () => finish(null));
        layer.addEventListener("pointermove", (event) =>
        {
            const found = mediaAt(event.clientX, event.clientY);
            outline.hidden = !found;
            if (!found) return;
            const box = found.element.getBoundingClientRect();
            Object.assign(outline.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        });
        layer.addEventListener("click", (event) =>
        {
            // The page can reach the layer and send it clicks of its own.
            if (!event.isTrusted) return;
            const found = mediaAt(event.clientX, event.clientY);
            if (found) finish(describe(found));
        });
    });
}

// Described right away, because opening the panel narrows the page and moves everything on it.
window.addEventListener("contextmenu", (event) =>
{
    if (!event.isTrusted) return;
    const found = mediaAt(event.clientX, event.clientY);
    rightClicked = { media: found && describe(found) };
}, true);

globalThis.calvinVerify = { locate, pick, exitPicker, listImages };
