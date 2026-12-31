import type { PreviewController } from "app/preview";
import { sanitizeFilenameBase } from "app/exports";
import { downloadExportSnapshot } from "app/export_actions";
import { ui } from "app/strings";
import { maybe } from "app/render";

export function wireManifestActions(preview: PreviewController): void
{
    maybe<HTMLElement>("#results")?.addEventListener("click", (event) =>
    {
        const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-manifest-action]") : null;
        const history = button?.closest<HTMLElement>("[data-manifest-report]");
        const text = history?.dataset.manifestReport;
        if (!button || !text) return;
        const filename = `${sanitizeFilenameBase(history?.dataset.manifestName ?? "record")}.manifest.json`;
        if (button.dataset.manifestAction === "download") downloadExportSnapshot("JSON_PRETTY", text, filename);
        else preview.open("JSON_PRETTY", text, { filename, title: ui().history.manifestReport, description: ui().history.manifestNote });
    });
}
