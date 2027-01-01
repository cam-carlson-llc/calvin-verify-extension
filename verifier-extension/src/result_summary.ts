import { glanceParts } from "app/result_glance";
import { statusBadge, statusLine } from "app/strings";
import type { OutputRecord } from "app/types";
import { copy } from "./copy";
import type { RecentCheck } from "./recent_checks";

/** Names come from the file, so one can't be allowed to start a new line that looks like a result. */
function oneLine(text: string): string
{
    return text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").trim();
}

function recordSummary(record: OutputRecord): string
{
    return [record.path, statusBadge(record.status), statusLine(record.status), ...glanceParts(record)].map(oneLine).join("\n");
}

/** Plain text to paste into an email, article or report. */
export function resultSummary({ checkedAt, records }: RecentCheck, version: string): string
{
    const when = new Date(checkedAt).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });
    return [...records.map(recordSummary), copy.summaryFooter(version, when)].join("\n\n");
}
