import type { OutputRecord } from "app/types";
import { ui, statusBadge } from "app/strings";
import { escapeHtml } from "app/render";
import { statusShape } from "app/icons";
import { thumbnailHtml } from "app/thumbnails";
import { glanceHtml, guidanceHtml } from "app/result_glance";
import { highlightButtonsHtml } from "app/result_highlights";
import { resultDetailHtml } from "app/result_detail";

export function selectedResultIndex(records: OutputRecord[], selected: OutputRecord | null): number
{
    const index = selected ? records.indexOf(selected) : -1;
    return index < 0 ? 0 : index;
}

export function resultsWorkspaceHtml(records: OutputRecord[], selectedIndex = 0): string
{
    const copy = ui().experience;
    if (!records.length) return `<div class="workspace-empty"><h3>${escapeHtml(copy.emptyTitle)}</h3><p>${escapeHtml(copy.emptyBody)}</p></div>`;
    const index = Math.max(0, Math.min(selectedIndex, records.length - 1));
    const record = records[index];
    const preview = thumbnailHtml(record);
    return `<div class="inspection-workspace${records.length === 1 ? " inspection-workspace-single" : ""}">
        <nav class="file-navigator" aria-label="${escapeHtml(copy.files)}">
            <header><span>${escapeHtml(copy.files)}</span><strong>${records.length}</strong></header>
            <ol class="file-choices">${records.map((item, i) => `<li><button type="button" class="file-choice" data-file-select="${i}" aria-pressed="${i === index}" aria-controls="selected-file-inspection" data-outcome="${escapeHtml(item.status)}">
                <span class="file-choice-thumb">${thumbnailHtml(item)}${statusShape(item.status)}</span>
                <span class="file-choice-copy"><strong>${escapeHtml(item.path)}</strong><span>${escapeHtml(statusBadge(item.status))}</span></span>
                <span class="file-choice-arrow" aria-hidden="true">↗</span>
            </button></li>`).join("")}</ol>
            <p class="file-nav-hint">${escapeHtml(copy.fileHint)}</p>
            <label class="file-jump"><span>${escapeHtml(copy.files)} · ${records.length}</span>
                <select data-file-jump aria-controls="selected-file-inspection">${records.map((item, i) => `<option value="${i}"${i === index ? " selected" : ""}>${i + 1}. ${escapeHtml(item.path)} · ${escapeHtml(statusBadge(item.status))}</option>`).join("")}</select>
            </label>
        </nav>
        <article class="inspection-sheet" id="selected-file-inspection" aria-labelledby="selected-file-name" data-outcome="${escapeHtml(record.status)}">
            <header class="asset-heading"><div><p class="experience-eyebrow">${escapeHtml(copy.selected(index + 1, records.length))}</p><h2 id="selected-file-name">${escapeHtml(record.path)}</h2><p class="asset-meta">${escapeHtml(record.media_type || "—")} <span>·</span> ${Number(record.byte_length).toLocaleString()} bytes</p>${highlightButtonsHtml(record)}</div>
                <div class="asset-preview">${preview}<span class="preview-fallback"><span class="preview-placeholder" aria-hidden="true">▧</span><span>${escapeHtml(copy.previewUnavailable)}</span></span></div>
            </header>
            <section class="outcome-statement" aria-label="${escapeHtml(statusBadge(record.status))}"><div class="outcome-symbol">${statusShape(record.status)}</div><div><h3>${escapeHtml(statusBadge(record.status))}</h3><p>${escapeHtml(ui().resultContext[record.status])}</p>${glanceHtml(record, escapeHtml)}${guidanceHtml(record, escapeHtml)}</div></section>
            ${resultDetailHtml(record)}
        </article>
    </div>`;
}
