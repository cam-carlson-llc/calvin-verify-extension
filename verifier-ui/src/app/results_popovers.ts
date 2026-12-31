/** Position transient panels next to their trigger without moving page content. */
export function popoverPosition(anchor: { left: number; right: number; top: number; bottom: number },
    width: number, height: number, viewportWidth: number, viewportHeight: number)
{
    const inset = 12;
    const left = Math.max(inset, Math.min(anchor.right - width, viewportWidth - width - inset));
    const below = anchor.bottom + 8;
    const top = below + height <= viewportHeight - inset
        ? below : Math.max(inset, anchor.top - height - 8);
    return { left, top };
}

export function wireResultsPopovers(): void
{
    for (const [buttonId, panelId] of [["sort-btn", "sort-panel"]])
    {
        const button = document.getElementById(buttonId);
        const panel = document.getElementById(panelId);
        if (!button || !panel) continue;
        const position = () =>
        {
            if (!panel.matches(":popover-open")) return;
            const location = popoverPosition(button.getBoundingClientRect(), panel.offsetWidth,
                panel.offsetHeight, window.innerWidth, window.innerHeight);
            panel.style.left = `${location.left}px`;
            panel.style.top = `${location.top}px`;
        };
        panel.addEventListener("toggle", (event) =>
        {
            const open = (event as ToggleEvent).newState === "open";
            button.setAttribute("aria-expanded", String(open));
            if (open) position();
        });
        window.addEventListener("resize", position);
        window.addEventListener("scroll", position, { capture: true, passive: true });
    }
}
