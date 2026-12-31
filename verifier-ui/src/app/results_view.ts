// verifier-ui/src/app/results_view.ts

import { openExportForResults } from "app/preview_actions";
import { type OutputRecord } from "app/types";
import { renderResultsCards, maybe } from "app/render";
import { type PreviewController } from "app/preview";
import { resultsTableHtml } from "app/results_table";
import { selectedResultIndex } from "app/results_workspace";
import { resultDetailHtml } from "app/result_detail";
import { wireManifestActions } from "app/manifest_actions";
import { copyRawJson } from "app/raw_json";

export type ResultsViewController =
{
    render: (visible: OutputRecord[]) => void;
    wire: (deps: { preview: PreviewController; getVisibleResults: () => OutputRecord[] }) => void;
};

export function createResultsViewController(): ResultsViewController
{
    let view: "cards" | "list" = "cards";
    let currentResults: OutputRecord[] = [];
    let selected: OutputRecord | null = null;
    const expanded = new WeakSet<OutputRecord>();
    try
    {
        if (localStorage.getItem("calvinverify:results-view") === "list") view = "list";
    }
    catch { /* Use cards when storage is unavailable. */ }

    function setActionsEnabled(hasResults: boolean): void
    {
        const exportBtn = maybe<HTMLButtonElement>("#export-open");
        if (exportBtn) exportBtn.disabled = !hasResults;
    }

    function render(visible: OutputRecord[]): void
    {
        currentResults = visible;
        const selectedIndex = selectedResultIndex(visible, selected);
        selected = visible[selectedIndex] ?? null;
        const area = maybe<HTMLElement>(".results-area");
        if (area) area.dataset.resultsView = view;
        document.querySelectorAll<HTMLButtonElement>("button[data-results-view]").forEach((button) =>
        {
            button.setAttribute("aria-pressed", String(button.dataset.resultsView === view));
        });
        const host = maybe<HTMLElement>("#results");
        if (view === "list" && host) host.innerHTML = resultsTableHtml(visible, expanded);
        else renderResultsCards(visible, selectedIndex);

        setActionsEnabled(visible.length > 0);
    }

    function selectFile(index: number): void
    {
        if (!currentResults[index] || selected === currentResults[index]) return;
        selected = currentResults[index];
        render(currentResults);
        const choice = document.querySelector<HTMLButtonElement>(`[data-file-select="${index}"]`);
        // On small screens the file cards are hidden and the picker keeps focus instead.
        const focusTarget = choice?.offsetParent ? choice : document.querySelector<HTMLSelectElement>("[data-file-jump]");
        focusTarget?.focus({ preventScroll: true });
        choice?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
        document.querySelector<HTMLElement>(".inspection-workspace")?.scrollIntoView({ block: "start", behavior: "instant" });
    }

    function wire(deps: { preview: PreviewController; getVisibleResults: () => OutputRecord[] }): void
    {
        wireManifestActions(deps.preview);
        document.querySelectorAll<HTMLButtonElement>("button[data-results-view]").forEach((button) =>
        {
            button.addEventListener("click", () =>
            {
                view = button.dataset.resultsView === "list" ? "list" : "cards";
                try { localStorage.setItem("calvinverify:results-view", view); }
                catch { /* Keep the selection for this session. */ }
                render(deps.getVisibleResults());
                window.dispatchEvent(new Event("resize"));
            });
        });
        const resultsHost = maybe<HTMLElement>("#results");
        if (resultsHost)
        {
            resultsHost.addEventListener("click", (e) =>
            {
                const target = e.target as HTMLElement | null;
                const file = target?.closest<HTMLButtonElement>("[data-file-select]");
                if (file)
                {
                    selectFile(Number(file.dataset.fileSelect));
                    return;
                }
                const disclosure = target?.closest<HTMLButtonElement>("[data-result-details]");
                if (disclosure)
                {
                    const record = currentResults[Number(disclosure.dataset.resultDetails)];
                    const detail = document.getElementById(disclosure.getAttribute("aria-controls") ?? "");
                    if (!record || !detail) return;
                    const open = disclosure.getAttribute("aria-expanded") !== "true";
                    disclosure.setAttribute("aria-expanded", String(open));
                    disclosure.closest("tr")?.setAttribute("data-expanded", String(open));
                    detail.hidden = !open;
                    if (open)
                    {
                        expanded.add(record);
                        detail.querySelector(".result-list-detail")!.innerHTML = resultDetailHtml(record);
                    }
                    else expanded.delete(record);
                    return;
                }
                const btn = target?.closest<HTMLButtonElement>("[data-copy-raw-json]");
                if (!btn)
                {
                    return;
                }

                void copyRawJson(btn);
            });
        }

        resultsHost?.addEventListener("change", (event) =>
        {
            const picker = (event.target as HTMLElement | null)?.closest<HTMLSelectElement>("[data-file-jump]");
            if (picker) selectFile(Number(picker.value));
        });

        resultsHost?.addEventListener("keydown", (event) =>
        {
            const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-file-select]");
            if (!target || !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
            const current = Number(target.dataset.fileSelect);
            const next = event.key === "Home" ? 0 : event.key === "End" ? currentResults.length - 1
                : (current + (event.key === "ArrowDown" ? 1 : -1) + currentResults.length) % currentResults.length;
            event.preventDefault();
            selectFile(next);
        });

        maybe<HTMLButtonElement>("#export-open")?.addEventListener("click", () =>
        {
            openExportForResults(deps.preview, deps.getVisibleResults());
        });
    }

    return {
        render,
        wire
    };
}
