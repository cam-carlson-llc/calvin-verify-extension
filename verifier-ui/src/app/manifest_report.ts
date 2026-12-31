/** Structured provenance context is derived by verifier-core; this only exposes the report text. */
import type { OutputRecord } from "app/types";

/** Decoded SDK report text, not the original embedded C2PA binary. */
export function manifestReportText(record: OutputRecord): string | null
{
    if (typeof record.manifest_json === "string") return record.manifest_json || null;
    return record.manifest_json ? JSON.stringify(record.manifest_json, null, 2) : null;
}
