// verifier-ui/src/app/export_actions.ts

import { type OutputFormat, type ResultsLayout } from "app/types";
import { maybe } from "app/render";
import { getDownloadFilename } from "app/exports";

export function getSelectedResultsLayout(): ResultsLayout
{
    return maybe<HTMLElement>(".results-area")?.dataset.resultsView === "list" ? "list" : "cards";
}

export function downloadExportSnapshot(format: OutputFormat, text: string, filename = getDownloadFilename(format)): void
{
    const type = format === "HTML" ? "text/html;charset=utf-8"
        : format === "JSON_PRETTY" || format === "JSON_COMPACT" ? "application/json;charset=utf-8"
        : "text/plain;charset=utf-8";
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
