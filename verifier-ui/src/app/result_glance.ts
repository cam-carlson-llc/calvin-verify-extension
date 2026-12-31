import type { OutputRecord } from "app/types";
import { ui, reasonLine } from "app/strings";
import { validationContext } from "app/validation_context";

type Escape = (value: string) => string;

/**
 * The facts a reader needs before deciding whether to open the details:
 * who signed the record (and whether this tool recognizes them), which checks
 * failed, or why the check could not run. Everything comes from the report;
 * nothing is inferred from the headline status.
 */
export function glanceParts(record: OutputRecord): string[]
{
    const copy = ui().glance;
    const inspection = ui().inspection;
    const parts: string[] = [];
    const context = validationContext(record);

    const name = record.signer?.common_name;
    if (name)
    {
        const recognition = context.credential === "recognized" ? copy.recognized
            : context.credential === "not_accepted" ? copy.notRecognized : "";
        parts.push(recognition ? `${copy.signedBy(name)} · ${recognition}` : copy.signedBy(name));
    }

    const failed: string[] = [];
    if (context.binding === "failed") failed.push(inspection.binding);
    if (context.signature === "failed") failed.push(inspection.signature);
    if (context.timestamp === "failed") failed.push(inspection.timestamp);
    if (failed.length) parts.push(copy.didNotPass(failed.join(", ")));

    // "Could not verify" covers several causes; the reason says which. For other
    // outcomes without a report, the reason only repeats the result sentence.
    if (!record.validation && record.status === "UNVERIFIABLE")
    {
        const reason = reasonLine(record.reason);
        if (reason) parts.push(reason);
    }

    return parts;
}

export function glanceHtml(record: OutputRecord, escape: Escape): string
{
    const parts = glanceParts(record);
    return parts.length ? `<p class="result-glance">${parts.map(escape).join("<br>")}</p>` : "";
}

/** A next step for the reader, shown with the answer. */
export function guidanceHtml(record: OutputRecord, escape: Escape): string
{
    const copy = ui().guidance;
    return `<p class="result-guidance"><strong>${escape(copy.heading)}:</strong> ${escape(copy[record.status])}</p>`;
}
