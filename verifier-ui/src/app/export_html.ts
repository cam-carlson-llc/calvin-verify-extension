import type { OutputRecord, ResultsLayout } from "app/types";
import { ui, statusBadge, statusLine, reasonLine } from "app/strings";
import { countByStatusBadge } from "app/export_shared";
import { inspectionHtml } from "app/result_inspection";
import { historyHtml } from "app/provenance_history";
import { manifestReportText } from "app/manifest_report";

// Standalone report documents: inline styles, escaped content, no app controls.
function htmlEscape(text: string): string
{
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function toHtml(items: OutputRecord[], layout: ResultsLayout = "cards"): string
{
    const strings = ui();
    const labels = strings.labels;

    // Summary counts by badge text
    const counts = countByStatusBadge(items);
    const countLis = Array.from(counts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `<li><strong>${htmlEscape(k)}:</strong> ${v}</li>`)
        .join("");

    const cards = layout === "cards" ? items.map((r) =>
    {
        const badge = statusBadge(r.status);
        const line = statusLine(r.status);
        const reason = reasonLine(r.reason);
        const media = r.media_type;
        const manifestPresent = r.manifest_json !== null;

        const metaParts: string[] = [];
        metaParts.push(`<div class="meta"><span class="k">${htmlEscape(labels.bytes)}</span> ${r.byte_length}</div>`);
        if (media)
        {
            metaParts.push(`<div class="meta"><span class="k">${htmlEscape(labels.media)}</span> ${htmlEscape(media)}</div>`);
        }
        if (reason)
        {
            metaParts.push(`<div class="meta"><span class="k">${htmlEscape(labels.reason)}</span> ${htmlEscape(reason)}</div>`);
        }

        const rawJsonBlock = manifestPresent
            ? (() =>
            {
                const raw = manifestReportText(r) ?? "";
                return `
<details>
    <summary>${htmlEscape(strings.controls.rawJson)}</summary>
    <pre>${htmlEscape(raw)}</pre>
</details>`;
            })()
            : "";

        return `
<section class="card">
    <div class="path">${htmlEscape(r.path)}</div>
    <div class="badge">${htmlEscape(badge)}</div>
    <p class="meta">${htmlEscape(strings.resultContext[r.status])}</p>
    <div class="line">${htmlEscape(line)}</div>${inspectionHtml(r, htmlEscape, false)}
    <div class="meta-row">
        ${metaParts.join("\n")}
        <div class="meta"><span class="k">${htmlEscape(labels.manifest)}</span> ${htmlEscape(manifestPresent ? labels.present : labels.absent)}</div>
    </div>
    ${rawJsonBlock}
    <details><summary>${htmlEscape(strings.controls.recordDetails)}</summary>${historyHtml(r, htmlEscape)}</details>
</section>`;
    }).join("\n") : "";

    const table = layout === "list" ? `<div class="table-scroll"><table>
        <caption>${htmlEscape(strings.controls.resultsHeading)}</caption>
        <thead><tr><th scope="col">${htmlEscape(strings.controls.fileColumn)}</th><th scope="col">${htmlEscape(strings.controls.statusColumn)}</th><th scope="col">${htmlEscape(strings.controls.mediaColumn)}</th><th scope="col">${htmlEscape(strings.controls.sizeColumn)}</th><th scope="col">${htmlEscape(strings.controls.detailsColumn)}</th></tr></thead>
        <tbody>${items.map((r) => `<tr>
            <th scope="row" class="path">${htmlEscape(r.path)}</th>
            <td><span class="badge">${htmlEscape(statusBadge(r.status))}</span></td>
            <td>${htmlEscape(r.media_type ?? "—")}</td><td class="number">${r.byte_length}</td>
            <td><details><summary>${htmlEscape(strings.controls.detailsColumn)}</summary>
                <p>${htmlEscape(statusLine(r.status))}</p>${inspectionHtml(r, htmlEscape, false)}
                <p>${htmlEscape(strings.resultContext[r.status])}</p>${historyHtml(r, htmlEscape)}
                ${reasonLine(r.reason) ? `<p>${htmlEscape(reasonLine(r.reason)!)}</p>` : ""}<p>${htmlEscape(labels.manifest)} ${htmlEscape(r.manifest_json !== null ? labels.present : labels.absent)}</p>
                <details><summary>${htmlEscape(strings.controls.rawJson)}</summary><pre>${htmlEscape(JSON.stringify(r, null, 2))}</pre></details>
            </details></td>
        </tr>`).join("")}</tbody></table></div>` : "";

    // Inline CSS only, no JS or layout-switch controls.
    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${htmlEscape(strings.app.title)}</title>
    <style>
        :root { color-scheme: light dark; }
        html, body { margin: 0; padding: 0; background: #ffffff; color: #484852ff; }
        body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; margin: 24px auto; padding: 0 24px; max-width: 1080px; line-height: 1.5; }
        h1 { margin: 0 0 8px 0; font-size: 22px; }
        .disclaimer { margin: 0 0 16px 0; opacity: 0.85; }
        .summary { margin: 16px 0 24px 0; padding: 12px; border: 1px solid rgba(127,127,127,0.35); border-radius: 10px; }
        .cards { display: grid; gap: 12px; }
        .card { padding: 12px; border: 1px solid rgba(127,127,127,0.35); border-radius: 10px; }
        .path { font-weight: 600; overflow-wrap: anywhere; }
        .badge { display: inline-block; margin-top: 6px; padding: 2px 8px; border-radius: 999px; border: 1px solid rgba(127,127,127,0.45); font-size: 12px; }
        .line { margin-top: 6px; }
        .meta-row { margin-top: 10px; display: grid; gap: 4px; }
        .meta { font-size: 13px; opacity: 0.9; }
        .k { font-weight: 600; }
        details { margin-top: 10px; }
        pre { white-space: pre-wrap; overflow-wrap: anywhere; padding: 10px; border-radius: 8px; border: 1px solid rgba(127,127,127,0.35); }
        .table-scroll { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; font-size: 14px; }
        caption { text-align: left; font-weight: 600; margin-bottom: 12px; }
        th, td { text-align: left; vertical-align: top; padding: 12px; border-bottom: 1px solid rgba(127,127,127,0.3); }
        thead { background: rgba(127,127,127,0.08); }
        tbody th { min-width: 140px; }
        .number { text-align: right; font-variant-numeric: tabular-nums; }
        td details { min-width: 100px; margin: 0; }
        summary { cursor: pointer; }
        @media print { body { margin: 0; } .table-scroll { overflow: visible; } }
        @media (prefers-color-scheme: dark) {
            html, body { background: #202a24; color: #e2ede5; }
            .summary, .card, pre { border-color: rgba(255,255,255,0.18); }
            .badge { border-color: rgba(255,255,255,0.22); }
        }
    </style>
</head>
<body>
    <h1>${htmlEscape(strings.app.title)}</h1>
    <p class="disclaimer">${htmlEscape(strings.app.disclaimer)}</p>

    <section class="summary">
        <div><strong>${htmlEscape(labels.total)}</strong> ${items.length}</div>
        <ul>${countLis}</ul>
    </section>

    ${layout === "list" ? table : `<div class="cards">
        ${cards}
    </div>`}
</body>
</html>`;
}
