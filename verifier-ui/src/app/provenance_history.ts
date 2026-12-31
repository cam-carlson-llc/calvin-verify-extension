import type { OutputRecord, HistoryRecord } from "app/types";
import { ui } from "app/strings";
import { definitionTerm } from "app/provenance_glossary";
import { timestampContextText } from "app/validation_context";
import { recordConnections, connectionsHtml } from "app/provenance_connections";
import { limitedItems } from "app/show_more";

export type { HistoryAction, HistoryRecord } from "app/types";

type Escape = (text: string) => string;

// Feng et al. (2023): provenance panels stay readable at two or three records.
const PAGE = 3;
// Recorded actions shown per record before "Show more"; exports list them all.
const ACTIONS = 4;

export function recordedTime(value: string, escape: Escape): string
{
    const date = new Date(value);
    const display = Number.isNaN(date.getTime()) ? value : date.toLocaleString(undefined,
        { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
    return `<time datetime="${escape(value)}" title="${escape(value)}">${escape(display)}</time>`;
}

/** Linked records derived by verifier-core from explicit ingredient references. */
export function provenanceRecords(record: OutputRecord): HistoryRecord[]
{
    return record.history ?? [];
}

function relationshipLabel(entry: HistoryRecord): string
{
    const copy = ui().history;
    return !entry.available ? copy.missing : entry.relationship === "current" ? copy.thisFile : entry.relationship === "source" ? copy.sourceRecord : copy.earlierRecord;
}

function recordTitle(record: OutputRecord, entry: HistoryRecord): string
{
    return entry.title || (entry.relationship === "current" ? record.path : ui().history.untitled);
}

/**
 * One record's reported metadata. The current record's checks are omitted when
 * `withCurrentChecks` is false because the result summary already shows them.
 */
function historyEntryHtml(record: OutputRecord, entry: HistoryRecord, escape: Escape, interactive: boolean, withCurrentChecks: boolean, actionsId = "", includeChecks = true): string
{
    const copy = ui().history;
    const inspection = ui().inspection;
    const term = (key: "signingCredential" | "issuer" | "signingTime" | "timestampCheck" | "trustList", label: string) => interactive ? definitionTerm(key, escape, label) : escape(label);
    const context = entry.validation;
    const checks = includeChecks && (withCurrentChecks || entry.relationship !== "current");
    const actions = limitedItems(entry.actions.map((action) => `<li>
            <strong>${escape(Object.hasOwn(copy.actions, action.code) ? copy.actions[action.code as keyof typeof copy.actions] : action.code)}</strong>
            ${action.when ? `<div>${escape(copy.actionTime)}: ${recordedTime(action.when, escape)}</div>` : ""}
            ${action.tool ? `<div>${escape(copy.tool)}: ${escape(action.tool)}</div>` : ""}
            ${action.actors.length ? `<div>${escape(copy.actor)}: ${escape(action.actors.join(", "))}</div>` : ""}
        </li>`), escape, actionsId, (hidden) => ui().detail.showMoreActions(hidden), interactive && actionsId ? ACTIONS : undefined);
    return `<div class="history-entry-heading"><div>
            <span class="history-relationship">${escape(relationshipLabel(entry))}</span>
            <strong>${escape(recordTitle(record, entry))}</strong>
            <span class="history-relation-detail">${escape(copy[entry.relationship])}</span>
        </div></div>
        <dl>
            <dt>${term("signingCredential", copy.signer)}</dt><dd>${escape(entry.signer || copy.unknownSigner)}</dd>
            ${entry.issuer ? `<dt>${term("issuer", copy.issuer)}</dt><dd>${escape(entry.issuer)}</dd>` : ""}
            ${entry.signing_time ? `<dt>${term("signingTime", copy.signingTime)}</dt><dd>${recordedTime(entry.signing_time, escape)}</dd>` : ""}
            ${entry.recording_tool ? `<dt>${escape(copy.tool)}</dt><dd>${escape(entry.recording_tool)}</dd>` : ""}
            ${checks && context.credential !== "not_reported" ? `<dt>${term("trustList", inspection.credential)}</dt><dd>${escape(inspection[context.credential])}</dd>` : ""}
            ${checks && context.timestamp !== "not_reported" ? `<dt>${term("timestampCheck", inspection.timestamp)}</dt><dd>${escape(timestampContextText(context))}</dd>` : ""}
        </dl>
        ${entry.actions.length ? `<div class="history-actions-heading">${escape(copy.recordedActions)}</div><ul class="history-actions"${actionsId ? ` id="${escape(actionsId)}"` : ""}>${actions.items}</ul>${actions.toggle}` : `<p class="history-note">${escape(copy.noActions)}</p>`}
        <details class="history-reference"><summary>${escape(copy.reference)}</summary><code>${escape(entry.id)}</code></details>`;
}

/** Static vertical list for standalone exports: first three records, no controls. */
export function historyHtml(record: OutputRecord, escape: Escape): string
{
    const history = provenanceRecords(record);
    const copy = ui().history;
    const invalid = record.status !== "VERIFIED_INTACT";
    return `<section class="provenance-history">
        <div class="history-header">
            <div><h4>${escape(copy.heading)}</h4>${invalid && history.length ? `<span class="history-reported">${escape(copy.reported)}</span>` : ""}</div>
        </div>
        ${history.length ? `<ol class="history-records">${history.slice(0, PAGE).map((entry, index) => `<li data-history-index="${index}">
            <span class="history-step" aria-hidden="true">${index + 1}</span>
            ${historyEntryHtml(record, entry, escape, false, true)}
        </li>`).join("")}</ol>` : `<p class="history-note">${escape(copy.empty)}</p>`}
        ${history.length > PAGE ? `<p>${escape(copy.exportLimit(history.length))}</p>` : ""}
    </section>`.replace(/^[ \t]+$/gm, "");
}

/** A record's visual cue uses only its own binding/signature evidence. */
export function recordIntegrity(entry: HistoryRecord): { state: string; label: string }
{
    const copy = ui().history;
    if (!entry.available) return { state: "missing", label: copy.missing };
    const checks = [entry.validation.binding, entry.validation.signature];
    if (checks.includes("failed")) return { state: "failed", label: copy.checksFailed };
    if (checks.includes("mixed")) return { state: "mixed", label: copy.checksMixed };
    if (checks.every((check) => check === "passed")) return { state: "passed", label: copy.checksPassed };
    if (checks.includes("passed")) return { state: "partial", label: copy.checksPartial };
    return { state: "unknown", label: copy.checksUnknown };
}

function recordChecksHtml(entry: HistoryRecord, escape: Escape): string
{
    const c = entry.validation;
    const copy = ui().inspection;
    const checks = [
        ["hardBinding", copy.binding, c.binding, c.binding === "passed" ? copy.bindingMatch : copy[c.binding]],
        ["signature", copy.signature, c.signature, copy[c.signature]],
        ["trustList", copy.credential, c.credential, copy[c.credential]],
        ["timestampCheck", copy.timestamp, c.timestamp, timestampContextText(c)]
    ] as const;
    return `<div class="record-checks"><h5>${escape(ui().history.recordChecks)}</h5><dl>${checks.map(([term, label, state, text]) => `<div class="record-check" data-check-state="${state}"><dt>${definitionTerm(term, escape, label)}</dt><dd>${escape(text)}</dd></div>`).join("")}</dl>
        <p class="history-note">${escape(ui().history.recordCheckNote)}</p></div>`;
}

/**
 * A navigable record atlas with a local map of explicit report references.
 * Never turn list adjacency or signing dates into a claimed edit chain.
 * Native buttons and a labelled region also serve as the accessible alternative.
 */
export function historyChainHtml(record: OutputRecord, escape: Escape, id: string): string
{
    const history = provenanceRecords(record);
    const connections = recordConnections(record);
    const copy = ui().history;
    if (!history.length) return `<section class="provenance-history"><h4>${escape(copy.explorer)}</h4><p class="history-note">${escape(copy.empty)}</p></section>`;
    return `<section class="provenance-history history-chain" aria-labelledby="${id}-history-heading">
        <header class="history-explorer-heading"><h4 id="${id}-history-heading">${escape(copy.explorer)}</h4><span>${escape(copy.recordCount(history.length))}</span></header>
        <p class="history-note">${escape(history.length === 1 ? copy.singleRecordNote : copy.explorerNote)}</p>
        <div class="history-workspace${history.length === 1 ? " history-workspace-single" : ""}">
            <nav class="history-navigator" aria-label="${escape(copy.heading)}">
                <ol class="history-chain-steps">${history.map((entry, index) => {
                    const cue = recordIntegrity(entry);
                    return `<li data-history-index="${index}"><button type="button" class="history-chip" data-history-select="${index}" aria-controls="${id}-record-${index}" aria-pressed="${index === 0}" id="${id}-choice-${index}" data-record-state="${cue.state}">
                        <span class="history-node" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><span class="history-chip-copy">
                        <span class="history-relationship">${escape(relationshipLabel(entry))}</span>
                        <span class="history-chip-title">${escape(recordTitle(record, entry))}</span>
                        <span class="history-chip-meta">${escape(cue.label)}</span></span>
                    </button></li>`;
                }).join("")}</ol>
                ${history.length > 1 ? `<p class="history-keyboard-hint">${escape(copy.keyboardHint)}</p>` : ""}
            </nav>
            <div class="history-inspector">
                <p class="history-selection" data-history-selection role="status">${escape(copy.selectedRecord(1, history.length))}</p>
                ${history.map((entry, index) => `<section class="history-detail" role="region" aria-labelledby="${id}-choice-${index}" id="${id}-record-${index}" data-history-detail="${index}" ${index ? "hidden" : ""}>
                    ${!entry.available ? `<p class="history-missing">${escape(copy.missingRecordNote)}</p><code class="history-missing-id">${escape(entry.id)}</code>` : `${entry.relationship === "current" ? `<p class="history-note">${escape(copy.currentChecks)}</p>` : recordChecksHtml(entry, escape)}
                    <p class="history-note">${escape(copy.reportedActionsNote)}</p>
                    ${historyEntryHtml(record, entry, escape, true, false, `${id}-record-${index}-actions`, false)}`}
                    ${connectionsHtml(history, connections, index, escape, id)}
                </section>`).join("")}
            </div>
        </div>
    </section>`;
}

function selectRecord(section: HTMLElement, index: number): void
{
    const chips = Array.from(section.querySelectorAll<HTMLButtonElement>("[data-history-select]"));
    if (!chips[index]) return;
    chips.forEach((chip, i) => chip.setAttribute("aria-pressed", String(i === index)));
    section.querySelectorAll<HTMLElement>("[data-history-detail]").forEach((detail) => { detail.hidden = Number(detail.dataset.historyDetail) !== index; });
    const announcement = section.querySelector<HTMLElement>("[data-history-selection]");
    if (announcement) announcement.textContent = ui().history.selectedRecord(index + 1, chips.length);
}

export function wireHistoryChain(): void
{
    document.addEventListener("click", (event) =>
    {
        const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-history-select]") : null;
        const section = target?.closest<HTMLElement>(".history-chain");
        if (target && section) { selectRecord(section, Number(target.dataset.historySelect)); return; }
        const jump = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-history-jump]") : null;
        const workspace = jump?.closest<HTMLElement>(".history-chain");
        if (jump && workspace)
        {
            const index = Number(jump.dataset.historyJump);
            selectRecord(workspace, index);
            // Move focus out of the panel that just became hidden.
            const choice = workspace.querySelector<HTMLButtonElement>(`[data-history-select="${index}"]`);
            choice?.focus({ preventScroll: true });
            choice?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
            workspace.scrollIntoView({ block: "start", behavior: "instant" });
        }
    });
    document.addEventListener("keydown", (event) =>
    {
        const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-history-select]") : null;
        const section = target?.closest<HTMLElement>(".history-chain");
        if (!target || !section || !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        const chips = Array.from(section.querySelectorAll<HTMLButtonElement>("[data-history-select]"));
        const current = chips.indexOf(target);
        const next = event.key === "Home" ? 0 : event.key === "End" ? chips.length - 1
            : (current + (event.key === "ArrowDown" ? 1 : -1) + chips.length) % chips.length;
        event.preventDefault();
        selectRecord(section, next);
        chips[next].focus({ preventScroll: true });
        chips[next].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    });
}
