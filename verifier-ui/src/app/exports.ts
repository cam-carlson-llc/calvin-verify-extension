import { toHtml } from "app/export_html";
export { toHtml } from "app/export_html";
import { countByStatusBadge } from "app/export_shared";
// verifier-ui/src/app/exports.ts

import { type OutputRecord, type OutputFormat, type ResultsLayout } from "app/types";
import { maybe } from "app/render"
import { ui, statusBadge, statusLine, reasonLine } from "app/strings";
import { manifestReportText } from "app/manifest_report";

export function getFormatSuffix(format: OutputFormat): string
{
    switch (format)
    {
        case "JSON_PRETTY":
        case "JSON_COMPACT":
            return "json";

        case "JSONL":
            return "jsonl";

        case "CSV":
            return "csv";

        case "HTML":
            return "html";

        case "MD":
            return "md";

        case "HUMAN":
        default:
            return "txt";
    }
}

export function toJsonPretty(items: OutputRecord[]): string
{
    return JSON.stringify(items, null, 2);
}

export function toJsonCompact(items: OutputRecord[]): string
{
    return JSON.stringify(items);
}

export function toJsonl(items: OutputRecord[]): string
{
    return items.map((r) => JSON.stringify(r)).join("\n");
}

export function formatForExports(format: OutputFormat, items: OutputRecord[], layout: ResultsLayout = "cards"): string
{
    switch (format)
    {
        case "JSON_PRETTY":
            return toJsonPretty(items);

        case "JSON_COMPACT":
            return toJsonCompact(items);

        case "JSONL":
            return toJsonl(items);

        case "HUMAN":
        default:
            return items.map((r) =>
            {
                const labels = ui().labels;

                const parts: string[] = [];

                // <path> — <badge>. <line>
                parts.push(`${r.path} — ${statusBadge(r.status)}. ${statusLine(r.status)}`);

                // Optional reason (mapped, never raw)
                const reason = reasonLine(r.reason);
                if (reason)
                {
                    parts.push(`${labels.reason} ${reason}`);
                }

                // Bytes (always)
                parts.push(`${labels.bytes} ${r.byte_length}`);

                // Optional media
                if (r.media_type)
                {
                    parts.push(`${labels.media} ${r.media_type}`);
                }

                return parts.join(" ");
            }).join("\n");

        case "CSV":
            return toCsv(items);
        
        case "HTML":
            return toHtml(items, layout);

        case "MD":
            return toMarkdown(items);
    }
}

export function yyyymmdd(d: Date): string
{
    const y = String(d.getFullYear());
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
}

export function hhmm(d: Date): string
{
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h}${m}`;
}

export function sanitizeFilenameBase(name: string): string
{
    // Keep it simple and cross-platform safe.
    const trimmed = name.trim();

    // Replace invalid filename characters and whitespace runs.
    const cleaned = trimmed
        .replace(/[\/\\?%*:|"<>]/g, "_")
        .replace(/\s+/g, "_");

    // Avoid empty or dot-only names.
    const safe = cleaned.replace(/^\.+/, "").replace(/\.+$/, "");
    return safe.length > 0 ? safe : `results_${yyyymmdd(new Date())}`;
}

export function getFilenameBaseOrDefault(): string
{
    const input = maybe<HTMLInputElement>("#download-name");
    const raw = input?.value ?? "";
    if (raw.trim().length === 0)
    {
        const now = new Date();
        return `results_${yyyymmdd(now)}`;
    }

    return sanitizeFilenameBase(raw);
}

export function getExtensionForFormat(format: OutputFormat): string
{
    switch (format)
    {
        case "JSONL":
            return "jsonl";

        case "JSON_PRETTY":
        case "JSON_COMPACT":
            return "json";
        case "CSV":
            return "csv";

        case "HTML":
            return "html";

        case "MD":
            return "md";

        case "HUMAN":
        default:
            return "txt";
    }
}

export function getDownloadFilename(format: OutputFormat): string
{
    const base = getFilenameBaseOrDefault();
    const prefix = getFormatSuffix(format);
    const ext = getExtensionForFormat(format);

    return `calvin_${prefix}_${base}.${ext}`;
}

/*
* CSV Exports
*/

function csvEscape(value: string): string
{
    // CSV per RFC 4180-ish: quote if contains comma, quote, CR, LF.
    if (/[",\r\n]/.test(value))
    {
        return `"${value.replace(/"/g, "\"\"")}"`;
    }
    return value;
}

function csvCell(value: unknown): string
{
    if (value === null || value === undefined)
    {
        return "";
    }
    return csvEscape(String(value));
}

export function toCsv(items: OutputRecord[]): string
{
    // Stable column order. Derived from v1 fields + presence indicator.
    const header = [
        "schema_version",
        "path",
        "status",
        "status_line",
        "reason",
        "byte_length",
        "media_type",
        "manifest_present"
    ].join(",");

    const rows = items.map((r) =>
    {
        const reason = reasonLine(r.reason) ?? "";
        const manifestPresent = r.manifest_json !== null;

        // NOTE: status uses badge (approved UI language), not raw enum.
        const cols = [
            r.schema_version,
            r.path,
            statusBadge(r.status),
            statusLine(r.status),
            reason,
            r.byte_length,
            r.media_type ?? "",
            manifestPresent ? "true" : "false"
        ];

        return cols.map(csvCell).join(",");
    });

    return [header, ...rows].join("\n");
}

/*
*   Markdown exports
*/

function mdEscape(text: string): string
{
    // Keep table stable by escaping pipes and newlines.
    return text.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function toMarkdown(items: OutputRecord[]): string
{
    const strings = ui();
    const disclaimer = strings.app.disclaimer;

    const counts = countByStatusBadge(items);
    const countLines = Array.from(counts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `- ${k}: ${v}`)
        .join("\n");

    const header = [
        `# ${strings.app.title}`,
        ``,
        disclaimer,
        ``,
        `## Summary`,
        ``,
        `- Total: ${items.length}`,
        countLines.length > 0 ? countLines : `- (none)`,
        ``,
        `## Results`,
        ``,
        `| Path | Status | Reason | Bytes | Media | Manifest |`,
        `| --- | --- | --- | ---: | --- | --- |`
    ].join("\n");

    const rows = items.map((r) =>
    {
        const reason = reasonLine(r.reason) ?? "";
        const manifestPresent = r.manifest_json !== null ? "yes" : "no";

        return `| ${mdEscape(r.path)} | ${mdEscape(statusBadge(r.status))} | ${mdEscape(reason)} | ${r.byte_length} | ${mdEscape(r.media_type ?? "")} | ${manifestPresent} |`;
    }).join("\n");

    // Optional appendix with raw JSON (only when present)
    const appendixItems = items
        .filter((r) => r.manifest_json !== null)
        .map((r) =>
        {
            // The SDK report is already JSON text; re-stringifying would escape it into one quoted line.
            const raw = manifestReportText(r) ?? "";

            return [
                ``,
                `### Raw JSON: ${r.path}`,
                ``,
                "```json",
                raw,
                "```"
            ].join("\n");
        })
        .join("\n");

    const appendix = appendixItems.length > 0
        ? `\n\n## Raw JSON\n${appendixItems}`
        : "";

    return `${header}\n${rows}${appendix}\n`;
}
