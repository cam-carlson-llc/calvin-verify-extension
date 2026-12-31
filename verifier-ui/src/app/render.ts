// verifier-ui/src/app/render.ts

import { syncStagedPreviews } from "app/staged_previews";
import { resultsWorkspaceHtml } from "app/results_workspace";
import { type VerificationStatus, type StagedFile, type OutputRecord } from "app/types";
import { reasonLine, statusSummary, ui } from "app/strings";
import { type BatchSnapshot } from "app/batches";

export function query<T extends HTMLElement>(selector: string): T
{
    const node = document.querySelector(selector);
    if (!node)
    {
        throw new Error(`Missing element: ${selector}`);
    }
    return node as T;
}

export function renderStaged(staged: StagedFile[], isVerifying = false): void
{
    const list = query<HTMLUListElement>("#staged-list");
    const runBtn = query<HTMLButtonElement>("#run");

    const clearBtn =
        maybe<HTMLButtonElement>("#clear")
        ?? maybe<HTMLButtonElement>("#clear-staged");

    list.innerHTML = "";
    const stagedPreviews = syncStagedPreviews(staged);

    for (const item of staged)
    {
        const li = document.createElement("li");
        li.className = "staged-item";
        li.setAttribute("data-staged-id", item.id);

        const icon = document.createElement("img");
        icon.className = "staged-preview";
        icon.src = stagedPreviews.get(item.id) ?? "/icons/image-01.svg";
        icon.loading = "lazy";
        icon.addEventListener("error", () => { icon.src = "/icons/image-01.svg"; }, { once: true });
        icon.alt = "";
        icon.setAttribute("aria-hidden", "true");

        const name = document.createElement("span");
        name.className = "staged-item-name";
        name.textContent = item.path ?? item.file.name;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "staged-remove";
        remove.setAttribute("data-remove-staged-id", item.id);
        remove.setAttribute("aria-label", ui().controls.removeFile(item.path ?? item.file.name));
        remove.title = ui().controls.remove;
        remove.disabled = isVerifying;

        const x = document.createElement("img");
        x.className = "staged-remove-icon";
        x.src = "/icons/x.svg";
        x.alt = "";
        x.setAttribute("aria-hidden", "true");

        remove.appendChild(x);

        li.appendChild(icon);
        li.appendChild(name);
        li.appendChild(remove);

        list.appendChild(li);
    }

    const count = maybe<HTMLElement>("#staged-count");
    if (count)
    {
        count.textContent = staged.length > 0 ? `(${staged.length})` : "";
    }

    const empty = staged.length === 0;

    runBtn.disabled = empty || isVerifying;

    if (clearBtn)
    {
        clearBtn.disabled = empty || isVerifying;
    }
}

/** Inspect mode replaces the former repeated result-card layout. */
export function renderResultsCards(results: OutputRecord[], selectedIndex = 0): void
{
    query<HTMLDivElement>("#results").innerHTML = resultsWorkspaceHtml(results, selectedIndex);
}

export function must<T extends HTMLElement>(selector: string): T
{
    const el = document.querySelector(selector);
    if (!el)
    {
        throw new Error(`Missing element: ${selector}`);
    }
    return el as T;
}

export function maybe<T extends HTMLElement>(selector: string): T | null
{
    return document.querySelector(selector) as T | null;
}

export function escapeHtml(s: unknown): string
{
    const v = String(s ?? "");

    return v
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export function summaryLineForRecord(r: OutputRecord): string
{
    const reasonMsg = reasonLine(r.reason);

    if (reasonMsg && r.status !== "VERIFIED_INTACT")
    {
        return reasonMsg;
    }

    if (r.reason === "WASM_INIT_FAILED")
    {
        return ui().errors?.wasmInitFailedSummary
            ?? "The verifier failed to initialize; no files were evaluated.";
    }

    return statusSummary(r.status);
}

export function statusClass(status: VerificationStatus): string
{
    // Keep styling hooks minimal; you can make these subtle in CSS.
    switch (status)
    {
        case "VERIFIED_INTACT":
            return "status verified";

        case "TAMPERED":
            return "status tampered";

        case "UNSIGNED":
            return "status unsigned";

        case "UNVERIFIABLE":
            return "status unverifiable";

        case "UNSUPPORTED":
        default:
            return "status unsupported";
    }
}

export type RunTabItem =
{
    id: string;
    label: string;
    //subtitle: string;
    isActive: boolean;
};

export function renderRunTabs(items: RunTabItem[]): void
{
    const nav = maybe<HTMLElement>("#run-nav");
    const tabs = maybe<HTMLElement>("#run-tabs");

    if (!nav || !tabs)
    {
        return;
    }

    if (items.length === 0)
    {
        nav.hidden = true;
        tabs.innerHTML = "";
        return;
    }

    nav.hidden = false;

    tabs.innerHTML = items.map((t) =>
    {
        const selected = t.isActive ? "true" : "false";
        const tabIndex = t.isActive ? "0" : "-1";

        return `
            <button
                type="button"
                class="run-tab"
                role="tab"
                id="run-tab-${escapeHtml(t.id)}"
                aria-controls="results-pane"
                aria-selected="${selected}"
                tabindex="${tabIndex}"
                data-run-tab-id="${escapeHtml(t.id)}"
                title="${escapeHtml(t.label)}"
            >
                <div class="run-tab-title">${escapeHtml(t.label)}</div>
            </button>
        `;
    }).join("\n");

    const panel = maybe<HTMLElement>("#results-pane");
    const active = items.find((item) => item.isActive);
    if (panel && active)
    {
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", `run-tab-${active.id}`);
    }
}

export function buildRunTabItems(
    runs: BatchSnapshot[],
    activeId: string | null
): RunTabItem[]
{
    return runs.map((r) =>
    {
        return {
            id: r.batch_id,
            label: ui().controls.runLabel(r.batch_number),
            isActive: (r.batch_id === activeId)
        };
    });
}
