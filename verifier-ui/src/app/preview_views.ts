// verifier-ui/src/app/preview_views.ts
// Readable renderings of export text. They change how the text is shown, never what is exported.

import { escapeHtml } from "app/render";
import { ui, statusBadge } from "app/strings";
import { type VerificationStatus } from "app/types";

export function parseCsv(text: string): string[][]
{
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++)
    {
        const c = text[i];
        if (quoted)
        {
            if (c === "\"" && text[i + 1] === "\"") { cell += "\""; i++; }
            else if (c === "\"") quoted = false;
            else cell += c;
        }
        else if (c === "\"") quoted = true;
        else if (c === ",") { row.push(cell); cell = ""; }
        else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
        else if (c !== "\r") cell += c;
    }
    if (cell || row.length > 0)
    {
        row.push(cell);
        rows.push(row);
    }
    return rows;
}

export function csvTableHtml(text: string): string
{
    const [head = [], ...rows] = parseCsv(text);
    const headHtml = head.map((name) => `<th scope="col">${escapeHtml(name)}</th>`).join("");
    const bodyHtml = rows
        .map((row) => `<tr>${row.map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`)
        .join("");
    return `<table class="preview-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
}

// Some fields hold JSON as text (the SDK's manifest report). The tree shows them expanded and says so.
function parseEmbeddedJson(value: string): unknown
{
    const trimmed = value.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return undefined;
    try { return JSON.parse(trimmed); }
    catch { return undefined; }
}

function keyHtml(key: string | null): string
{
    return key === null ? "" : `<span class="tree-key">${escapeHtml(key)}</span>: `;
}

function leafHtml(key: string | null, value: unknown): string
{
    const cls = typeof value === "string" ? "tree-string" : "tree-value";
    return `<div class="tree-leaf">${keyHtml(key)}<span class="${cls}">${escapeHtml(JSON.stringify(value))}</span></div>`;
}

function resultLabel(value: Record<string, unknown>): string | null
{
    const known = typeof value.status === "string" && value.status in ui().status;
    return typeof value.path === "string" && known
        ? `${value.path} · ${statusBadge(value.status as VerificationStatus)}`
        : null;
}

function nodeHtml(key: string | null, value: unknown, depth: number): string
{
    if (typeof value === "string")
    {
        const embedded = parseEmbeddedJson(value);
        if (embedded !== undefined)
        {
            return nodeHtml(key, embedded, depth).replace(
                "</summary>",
                ` <span class="tree-note">${escapeHtml(ui().controls.jsonTextExpanded)}</span></summary>`
            );
        }
    }
    if (value === null || typeof value !== "object") return leafHtml(key, value);

    const isArray = Array.isArray(value);
    const entries = isArray ? value.map((v, i) => [String(i), v] as const) : Object.entries(value);
    const label = (!isArray && resultLabel(value as Record<string, unknown>))
        || (isArray ? `[${entries.length}]` : `{${entries.length}}`);
    const children = entries.map(([k, v]) => nodeHtml(k, v, depth + 1)).join("");
    const open = depth === 0 ? " open" : "";
    return `<details class="tree-node"${open}><summary>${keyHtml(key)}<span class="tree-label">${escapeHtml(label)}</span></summary>${children}</details>`;
}

export function jsonTreeHtml(text: string): string | null
{
    try
    {
        return `<div class="preview-tree">${nodeHtml(null, JSON.parse(text), 0)}</div>`;
    }
    catch
    {
        return null;
    }
}

export function formatByteSize(text: string): string
{
    const bytes = new TextEncoder().encode(text).length;
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}
