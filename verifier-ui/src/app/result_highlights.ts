import type { OutputRecord } from "app/types";
import { ui } from "app/strings";
import { escapeHtml } from "app/render";
import { highlightIcon } from "app/icons";
import { recordedRegions } from "app/provenance_regions";
import { provenanceRecords } from "app/provenance_history";

export type HighlightKind = "regions" | "records";
type Highlight = { kind: HighlightKind; count: number };

/** Optional evidence worth pointing out. Absent evidence is left out rather than shown as zero. */
export function resultHighlights(record: OutputRecord): Highlight[]
{
    if (!record.validation) return [];
    const highlights: Highlight[] = [];
    const regions = recordedRegions(record).length;
    const records = provenanceRecords(record).length;
    if (regions) highlights.push({ kind: "regions", count: regions });
    // A single record is the file's own, so nothing is linked to it.
    if (records > 1) highlights.push({ kind: "records", count: records });
    return highlights;
}

function contentHtml({ kind, count }: Highlight): string
{
    return `${highlightIcon(kind)}<span><strong>${count}</strong> ${escapeHtml(ui().highlights[kind](count))}</span>`;
}

function groupHtml(items: string[]): string
{
    return items.length ? `<div class="result-highlights">${items.join("")}</div>` : "";
}

/** Counts that open the matching section of the result below. */
export function highlightButtonsHtml(record: OutputRecord): string
{
    return groupHtml(resultHighlights(record).map((highlight) =>
        `<button type="button" class="result-highlight" data-highlight="${highlight.kind}">${contentHtml(highlight)}</button>`));
}

/** The same counts as plain text, for list rows whose details may be closed. */
export function highlightLabelsHtml(record: OutputRecord): string
{
    return groupHtml(resultHighlights(record).map((highlight) =>
        `<span class="result-highlight">${contentHtml(highlight)}</span>`));
}

export function wireHighlights(): void
{
    document.addEventListener("click", (event) =>
    {
        const button = event.target instanceof Element ? event.target.closest<HTMLElement>("button[data-highlight]") : null;
        const row = button?.closest(".inspection-sheet")?.querySelector<HTMLDetailsElement>(`[data-evidence-row="${button.dataset.highlight}"]`);
        if (!row) return;
        row.open = true;
        row.querySelector("summary")?.focus({ preventScroll: true });
        row.scrollIntoView({ block: "start" });
    });
}
