import type { OutputRecord } from "app/types";
import { ui } from "app/strings";
import { escapeHtml } from "app/render";
import { glossaryHtml } from "app/provenance_glossary";
import { checkFacts, groupedFindings, findingCell, noteListHtml, notesHtml, type EvidenceCell, type NoteGroup } from "app/result_inspection";
import { historyChainHtml } from "app/provenance_history";
import { certificateChainHtml } from "app/certificate_chain";
import { identityClaimsHtml } from "app/identity_claims";
import { manifestReportText } from "app/manifest_report";
import { rawJsonHtml } from "app/raw_json";
import { regionsHtml } from "app/provenance_regions";
import { resultHighlights, type HighlightKind } from "app/result_highlights";
import { highlightIcon } from "app/icons";

let sequence = 0;

const CELLS: EvidenceCell[] = ["binding", "signature", "credential", "timestamp"];

/** Four check cells. A cell with reported notes gets a toggle that shows them beneath the cells. */
function evidenceHtml(record: OutputRecord, groups: NoteGroup[], id: string): string
{
    const facts = checkFacts(record, escapeHtml);
    const context = record.validation!;
    const states = [context.binding, context.signature, context.credential, context.timestamp];
    const notesFor = (cell: EvidenceCell) => groups.filter((group) => findingCell(group.code) === cell);
    // A failed check opens its notes, so the reason for the failure is visible without a click.
    const startsOpen = (cell: EvidenceCell) => (record.status === "TAMPERED" || record.status === "UNVERIFIABLE") && notesFor(cell).some((group) => group.failure);
    const opened = CELLS.find(startsOpen);

    const cells = facts.map(([label, value], i) =>
    {
        const cell = CELLS[i];
        const count = notesFor(cell).length;
        const toggle = count ? `<button type="button" class="fact-notes-toggle" data-fact-notes="${id}-${cell}" aria-controls="${id}-${cell}" aria-expanded="${cell === opened}">${escapeHtml(ui().detail.noteCount(count))}</button>` : "";
        return `<div class="detail-fact" data-evidence-state="${states[i]}"><dt>${label}</dt><dd>${value}${toggle}</dd></div>`;
    }).join("");

    const panels = CELLS.map((cell) =>
    {
        const notes = noteListHtml(notesFor(cell), escapeHtml);
        return notes ? `<div class="fact-notes" id="${id}-${cell}"${cell === opened ? "" : " hidden"}>${notes}</div>` : "";
    }).join("");

    return `<section class="evidence-overview"><h3>${escapeHtml(ui().experience.evidence)}</h3><dl class="detail-facts">${cells}</dl>${panels}
        <p class="validation-basis">${escapeHtml(ui().inspection.sdkBasis)}</p></section>`;
}

/** A one-line row that expands in place. Keeps long evidence out of the way until asked for. */
function evidenceRowHtml(title: string, note: string, body: string): string
{
    return `<details class="evidence-row"><summary><span>${escapeHtml(title)}</span><small>${escapeHtml(note)}</small></summary><div>${body}</div></details>`;
}

function signerHtml(record: OutputRecord): string
{
    const panel = certificateChainHtml(record, escapeHtml, true, true) + identityClaimsHtml(record, escapeHtml, true);
    return panel || `<p class="history-note">${escapeHtml(ui().detail.noSigner)}</p>`;
}

function technicalHtml(record: OutputRecord): string
{
    const copy = ui().history;
    const manifest = manifestReportText(record);
    return `${fileFactsHtml(record)}${manifest ? `<div class="history-manifest-actions" data-manifest-report="${escapeHtml(manifest)}" data-manifest-name="${escapeHtml(record.path)}">
            <button type="button" class="link-btn" data-manifest-action="view">${escapeHtml(copy.viewManifest)}</button>
            <button type="button" class="link-btn" data-manifest-action="download">${escapeHtml(copy.downloadManifest)}</button>
        </div>` : ""}
        ${rawJsonHtml(record, escapeHtml)}`;
}

/** Size and detected type: useful for checking you have the right file, secondary to the result. */
function fileFactsHtml(record: OutputRecord): string
{
    const labels = ui().labels;
    return `<dl class="detail-file-facts">
        <div><dt>${escapeHtml(labels.bytes.replace(":", ""))}</dt><dd>${Number(record.byte_length ?? 0).toLocaleString()}</dd></div>
        ${record.media_type ? `<div><dt>${escapeHtml(labels.media.replace(":", ""))}</dt><dd><code>${escapeHtml(record.media_type)}</code></dd></div>` : ""}
    </dl>`;
}

function fullRecordHtml(sections: Array<[string, string]>): string
{
    return `<details class="full-record"><summary>${escapeHtml(ui().detail.fullRecord)}</summary>
        ${sections.map(([heading, body]) => `<section>${heading ? `<h4>${escapeHtml(heading)}</h4>` : ""}${body}</section>`).join("")}
    </details>`;
}

/** Records without a manifest report have no checks to show: any notes, then the file and raw data. */
function plainDetailHtml(record: OutputRecord): string
{
    return `<div class="result-detail result-detail-plain">
        ${notesHtml(record, escapeHtml)}
        ${fullRecordHtml([[ui().detail.technical, technicalHtml(record)]])}
    </div>`;
}

/** A row that the matching count at the top of the result opens. */
function highlightRowHtml(kind: HighlightKind, title: string, note: string, body: string): string
{
    return `<details class="evidence-row evidence-row-highlight" data-evidence-row="${kind}"><summary>${highlightIcon(kind)}<span>${escapeHtml(title)}</span><small>${escapeHtml(note)}</small></summary><div>${body}</div></details>`;
}

/** Evidence, then optional rows, then the full record. The answer is rendered above this by the workspace. */
export function resultDetailHtml(record: OutputRecord): string
{
    if (!record.validation) return plainDetailHtml(record);
    const id = `result-detail-${++sequence}`;
    const copy = ui().detail;
    const groups = groupedFindings(record);
    const otherNotes = groups.filter((group) => findingCell(group.code) === null);
    const highlights = resultHighlights(record);
    const hasLinkedRecords = highlights.some(({ kind }) => kind === "records");
    const hasFailure = record.status === "TAMPERED" || record.status === "UNVERIFIABLE";
    const history = historyChainHtml(record, escapeHtml, id);

    return `<div class="result-detail">
        ${evidenceHtml(record, groups, id)}
        ${hasFailure ? `<p class="detail-failure-scope">${escapeHtml(ui().history.failureLocationNote)}</p>` : ""}
        ${otherNotes.length ? evidenceRowHtml(copy.otherNotes, copy.noteCount(otherNotes.length), noteListHtml(otherNotes, escapeHtml)) : ""}
        ${highlights.map(({ kind, count }) => kind === "regions"
            ? highlightRowHtml(kind, copy.regionsRow(count), copy.regionsRowNote, regionsHtml(record))
            : highlightRowHtml(kind, copy.historyRow(count), copy.historyRowNote, history)).join("")}
        ${fullRecordHtml([
            [copy.signer, signerHtml(record)],
            ...(hasLinkedRecords ? [] : [["", history]] as Array<[string, string]>),
            [copy.technical, technicalHtml(record)],
            ["", glossaryHtml(escapeHtml)]
        ])}
    </div>`.replace(/^[ \t]+$/gm, "");
}

/** Shows one cell's notes at a time; selecting the open cell again hides them. */
export function wireFactNotes(): void
{
    document.addEventListener("click", (event) =>
    {
        const toggle = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-fact-notes]") : null;
        const section = toggle?.closest<HTMLElement>(".evidence-overview");
        if (!toggle || !section) return;
        const opening = toggle.getAttribute("aria-expanded") !== "true";
        for (const other of section.querySelectorAll<HTMLButtonElement>("[data-fact-notes]"))
        {
            const show = opening && other === toggle;
            other.setAttribute("aria-expanded", String(show));
            const panel = document.getElementById(other.dataset.factNotes!);
            if (panel) panel.hidden = !show;
        }
    });
}
