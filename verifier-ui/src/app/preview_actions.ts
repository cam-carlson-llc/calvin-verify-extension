// verifier-ui/src/app/preview_actions.ts

import { formatForExports, getDownloadFilename } from "app/exports";
import { type OutputRecord } from "app/types";
import { type PreviewController } from "app/preview";
import { getSelectedResultsLayout } from "app/export_actions";
import { EXPORT_FORMATS, loadExportFormat, saveExportFormat } from "app/export_formats";
import { ui } from "app/strings";

export function openExportForResults(preview: PreviewController, results: OutputRecord[]): void
{
    const layout = getSelectedResultsLayout();
    preview.openExport({
        formats: EXPORT_FORMATS,
        format: loadExportFormat(),
        textFor: (format) => formatForExports(format, results, layout),
        filenameFor: getDownloadFilename,
        title: ui().controls.exportTitle,
        description: ui().controls.exportSubtitle,
        scope: ui().controls.exportScope(results.length),
        editableFilename: true,
        onFormatChange: saveExportFormat
    });
}
