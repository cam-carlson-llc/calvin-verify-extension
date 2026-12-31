import { ui } from "app/strings";

type Escape = (text: string) => string;

/**
 * Show the first `limit` list items and reveal the rest in place on request.
 * Count-based rather than measured, so it works inside hidden tabs and list rows,
 * and avoids a nested scroll area on touch screens. `limit` undefined shows all.
 */
export function limitedItems(items: string[], escape: Escape, id: string, label: (hidden: number) => string, limit?: number): { items: string; toggle: string }
{
    const hidden = limit === undefined ? 0 : Math.max(0, items.length - limit);
    return {
        items: items.map((item, index) => hidden && index >= limit! ? item.replace(/^<li\b/, "<li hidden data-more-extra") : item).join(""),
        toggle: hidden ? `<button type="button" class="link-btn show-more" data-more-toggle aria-controls="${escape(id)}" aria-expanded="false" data-more-label="${escape(label(hidden))}">${escape(label(hidden))}</button>` : ""
    };
}

export function wireShowMore(): void
{
    document.addEventListener("click", (event) =>
    {
        const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-more-toggle]") : null;
        const list = button ? document.getElementById(button.getAttribute("aria-controls") ?? "") : null;
        if (!button || !list) return;
        const open = button.getAttribute("aria-expanded") !== "true";
        list.querySelectorAll<HTMLElement>("[data-more-extra]").forEach((item) => { item.hidden = !open; });
        button.setAttribute("aria-expanded", String(open));
        button.textContent = open ? ui().detail.showFewer : button.dataset.moreLabel ?? "";
    });
}
