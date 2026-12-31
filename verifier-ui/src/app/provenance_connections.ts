import type { OutputRecord, HistoryRecord } from "app/types";
import { manifestReportText } from "app/manifest_report";
import { ui } from "app/strings";

export type RecordConnection = { from: number; to: number; relationship: string | null };
type JsonObject = Record<string, unknown>;
const object = (value: unknown): JsonObject | null => value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : null;

/**
 * Presentation-only edges read from explicit SDK ingredient references. The core
 * history remains the node allowlist. Do not infer edges from ordering, action
 * times, titles, validation URLs, or the file's overall outcome.
 */
export function recordConnections(record: OutputRecord): RecordConnection[]
{
    let report: JsonObject | null;
    try { report = object(JSON.parse(manifestReportText(record) ?? "null")); }
    catch { return []; }
    const manifests = object(report?.manifests);
    if (!manifests) return [];
    const history = record.history ?? [];
    const indices = new Map(history.map((entry, index) => [entry.id, index]));
    const seen = new Set<string>();
    const edges: RecordConnection[] = [];
    history.forEach((entry, from) =>
    {
        // An unavailable node cannot supply its own outgoing claims.
        if (!entry.available || !Object.hasOwn(manifests, entry.id)) return;
        const manifest = object(manifests[entry.id]);
        if (!Array.isArray(manifest?.ingredients)) return;
        for (const value of manifest.ingredients)
        {
            const ingredient = object(value);
            if (typeof ingredient?.active_manifest !== "string") continue;
            const to = indices.get(ingredient.active_manifest);
            if (to === undefined) continue;
            const relationship = typeof ingredient.relationship === "string" ? ingredient.relationship : null;
            const key = JSON.stringify([from, to, relationship]);
            if (seen.has(key)) continue;
            seen.add(key);
            edges.push({ from, to, relationship });
        }
    });
    return edges;
}

export function connectionsHtml(history: HistoryRecord[], edges: RecordConnection[], selected: number, escape: (value: string) => string, id: string): string
{
    const copy = ui().history;
    const outgoing = edges.filter((edge) => edge.from === selected);
    const incoming = edges.filter((edge) => edge.to === selected);
    if (!incoming.length && !outgoing.length) return "";
    const link = (edge: RecordConnection, incoming: boolean) =>
    {
        const index = incoming ? edge.from : edge.to;
        const entry = history[index];
        const relationship = incoming ? copy.referencedBy : edge.relationship === "parentOf" ? copy.previousReference
            : edge.relationship === "componentOf" ? copy.sourceReference : copy.otherReference;
        return `<li><button type="button" class="history-connection" data-history-jump="${index}" aria-controls="${id}-record-${index}">
            <span class="connection-label">${escape(relationship)}</span>
            <strong>${escape(entry.title || entry.id)}</strong>
            ${!entry.available ? `<span class="connection-missing">${escape(copy.missing)}</span>` : ""}
            ${!incoming && edge.relationship && !["parentOf", "componentOf"].includes(edge.relationship) ? `<code>${escape(edge.relationship)}</code>` : ""}
        </button></li>`;
    };
    return `<section class="record-connections" aria-label="${escape(copy.connections)}">
        <h5>${escape(copy.connections)}</h5><p class="history-note">${escape(copy.connectionsNote)}</p>
        ${incoming.length ? `<ul class="connection-incoming">${incoming.map((edge) => link(edge, true)).join("")}</ul>` : ""}
        <div class="connection-origin"><span aria-hidden="true">${String(selected + 1).padStart(2, "0")}</span>${escape(copy.selectedReference)}</div>
        ${outgoing.length ? `<ul class="connection-branches">${outgoing.map((edge) => link(edge, false)).join("")}</ul>` : ""}
    </section>`;
}
