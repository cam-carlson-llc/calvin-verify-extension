import type { CheckSummary, OutputRecord, ValidationEvidence } from "app/types";
import { ui } from "app/strings";

export type { CheckOutcome, PolicyOutcome, CheckSummary, ValidationEvidence } from "app/types";

// verifier-core derives these from explicit SDK codes; the headline never fills missing evidence.
const NOT_REPORTED: CheckSummary = {
    binding: "not_reported", signature: "not_reported", timestamp: "not_reported",
    credential: "not_reported", timestamp_authority: "not_reported"
};

/** Grouped SDK outcomes, including notes accompanying successful validation. */
export function validationEvidence(record: OutputRecord): ValidationEvidence[]
{
    return record.validation?.evidence ?? [];
}

/** Active-record checks. Per-record checks are carried on each history entry. */
export function validationContext(record: OutputRecord): CheckSummary
{
    return record.validation ?? NOT_REPORTED;
}

export function timestampContextText(context: CheckSummary): string
{
    const copy = ui().inspection;
    if (context.timestamp !== "passed") return copy[context.timestamp];
    return context.timestamp_authority === "recognized" ? copy.timestampRecognized
        : context.timestamp_authority === "not_accepted" ? copy.timestampNotAccepted
        : context.timestamp_authority === "mixed" ? copy.timestampMixed : copy.timestampNotReported;
}
