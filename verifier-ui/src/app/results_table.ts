import { type OutputRecord } from "app/types";
import { ui, statusBadge } from "app/strings";
import { escapeHtml, statusClass } from "app/render";
import { statusShape } from "app/icons";
import { STATUS_TERMS } from "app/provenance_glossary";
import { resultDetailHtml } from "app/result_detail";
import { glanceHtml } from "app/result_glance";
import { highlightLabelsHtml } from "app/result_highlights";

export function resultsTableHtml(records: OutputRecord[], expanded: WeakSet<OutputRecord>): string
{
    const labels = ui().controls;
    if (!records.length) return `<p class="results-empty">${escapeHtml(labels.noVisibleResults)}</p>`;
    return `<div class="results-table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(labels.listView)}">
        <table class="results-table" role="table">
            <caption class="sr-only">${escapeHtml(labels.resultsHeading)}</caption>
            <thead role="rowgroup"><tr role="row">
                <th scope="col" role="columnheader">${escapeHtml(labels.fileColumn)}</th>
                <th scope="col" role="columnheader">${escapeHtml(labels.statusColumn)}</th>
                <th scope="col" role="columnheader">${escapeHtml(labels.mediaColumn)}</th>
                <th scope="col" role="columnheader" class="result-list-size">${escapeHtml(labels.sizeColumn)}</th>
                <th scope="col" role="columnheader"><span class="sr-only">${escapeHtml(labels.detailsColumn)}</span></th>
            </tr></thead>
            <tbody role="rowgroup">${records.map((record, index) =>
            {
                const open = expanded.has(record);
                const path = record.path ?? ui().controls.unknownPath;
                // Explicit roles keep table semantics when narrow screens reflow rows with CSS grid.
                return `<tr class="result-list-row" role="row" data-expanded="${open}">
                    <th scope="row" role="rowheader" class="result-list-file"><div class="result-list-name">${statusShape(record.status)}<span>${escapeHtml(path)}</span></div><div class="result-context">${escapeHtml(ui().resultContext[record.status])}</div>${glanceHtml(record, escapeHtml)}${highlightLabelsHtml(record)}</th>
                    <td role="cell" class="result-list-status"><button type="button" class="${statusClass(record.status)} definition-term" data-glossary-term="${STATUS_TERMS[record.status]}">${escapeHtml(statusBadge(record.status))}</button></td>
                    <td role="cell" class="result-list-media">${escapeHtml(record.media_type ?? "—")}</td>
                    <td role="cell" class="result-list-size" data-label="${escapeHtml(labels.sizeColumn)}">${Number(record.byte_length).toLocaleString()}</td>
                    <td role="cell" class="result-list-action"><button type="button" class="result-list-toggle" data-result-details="${index}" aria-expanded="${open}" aria-controls="result-detail-${index}" aria-label="${escapeHtml(labels.resultDetails(path))}"><span aria-hidden="true">›</span></button></td>
                </tr>
                <tr id="result-detail-${index}" class="result-list-detail-row" role="row" ${open ? "" : "hidden"}><td role="cell" colspan="5"><div class="result-list-detail">${open ? resultDetailHtml(record) : ""}</div></td></tr>`;
            }).join("")}</tbody>
        </table>
    </div>`;
}
