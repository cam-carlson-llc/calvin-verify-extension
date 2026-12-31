// verifier-ui/src/app/preview.ts

import { marked } from "marked";
import { type OutputFormat } from "app/types";
import { ui } from "app/strings";
import { contentLanguage } from "i18n/index";
import { escapeHtml, maybe, query } from "app/render";
import { downloadExportSnapshot } from "app/export_actions";
import { getDownloadFilename } from "app/exports";
import { EXPORT_CHOICES, previewViewsFor, type PreviewView } from "app/export_formats";
import { csvTableHtml, formatByteSize, jsonTreeHtml } from "app/preview_views";

export type ExportRequest =
{
    formats: OutputFormat[];
    format: OutputFormat;
    // Called once per format choice; copy and download use that exact snapshot.
    textFor: (format: OutputFormat) => string;
    filenameFor: (format: OutputFormat) => string;
    title: string;
    description: string;
    scope?: string;
    editableFilename?: boolean;
    onFormatChange?: (format: OutputFormat) => void;
};

export type PreviewController =
{
    open: (format: OutputFormat, text: string, options?: { filename?: string; title?: string; description?: string }) => void;
    openExport: (request: ExportRequest) => void;
    close: () => void;
    wire: () => void;
};

export function formatLabel(format: OutputFormat): string
{
    const c = ui().controls;
    const labels: Record<OutputFormat, string> = {
        HTML: c.formatHtml,
        MD: c.formatMd,
        JSON_PRETTY: c.formatJsonPretty,
        JSON_COMPACT: c.formatJsonCompact,
        JSONL: c.formatJsonl,
        CSV: c.formatCsv,
        HUMAN: c.formatHuman
    };
    return labels[format];
}

function markdownPreviewDoc(markdown: string): string
{
    const body = marked.parse(markdown) as string;
    return `<!doctype html>
<html lang="${contentLanguage()}">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(ui().titles.exportPreview)}</title>
<style>
    body { margin: 0; padding: 16px 18px; font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; line-height: 1.5; color: #111; background: #fff; }
    pre { padding: 12px; background: #f6f8fa; border-radius: 10px; overflow: auto; }
    code, pre { font-family: ui-monospace, Menlo, Consolas, monospace; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; }
</style>
</head>
<body>${body}</body>
</html>`;
}

function formatListHtml(formats: OutputFormat[], selected: OutputFormat): string
{
    const c = ui().controls;
    const choices = EXPORT_CHOICES.filter((choice) => formats.includes(choice.format));
    let group = "";
    return choices.map((choice) =>
    {
        const heading = choice.group === group ? "" : `<p class="export-group">${escapeHtml(c.exportGroups[choice.group])}</p>`;
        group = choice.group;
        const checked = choice.format === selected;
        return `${heading}<button type="button" class="export-format" role="radio" data-format="${choice.format}"`
            + ` aria-checked="${checked}" tabindex="${checked ? 0 : -1}">`
            + `<span class="export-format-name">${escapeHtml(formatLabel(choice.format))}</span>`
            + `<span class="export-format-hint">${escapeHtml(c.formatHints[choice.format])}</span></button>`;
    }).join("");
}

export function createPreviewController(): PreviewController
{
    let request: ExportRequest | null = null;
    let format: OutputFormat = "HTML";
    let view: PreviewView = "SOURCE";
    let snapshot = "";
    let returnFocus: HTMLElement | null = null;

    function showView(next: PreviewView): void
    {
        const frame = query<HTMLIFrameElement>("#preview-frame");
        const structured = query<HTMLElement>("#preview-structured");
        const pre = query<HTMLPreElement>("#preview-text");

        let html: string | null = null;
        if (next === "TREE") html = jsonTreeHtml(snapshot);
        if (next === "TABLE") html = csvTableHtml(snapshot);
        // A tree that can't be built falls back to the exact text.
        view = (next === "TREE" && html === null) ? "SOURCE" : next;

        frame.hidden = view !== "PAGE";
        structured.hidden = view !== "TREE" && view !== "TABLE";
        pre.hidden = view !== "SOURCE";

        frame.srcdoc = view !== "PAGE" ? "" : format === "MD" ? markdownPreviewDoc(snapshot) : snapshot;
        structured.innerHTML = html ?? "";

        maybe<HTMLElement>("#preview-mode-toggle")?.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) =>
        {
            button.setAttribute("aria-pressed", String(button.dataset.view === view));
        });
    }

    function render(): void
    {
        if (!request) return;
        const c = ui().controls;
        snapshot = request.textFor(format);
        query<HTMLPreElement>("#preview-text").textContent = snapshot;

        const formats = query<HTMLElement>("#export-formats");
        formats.hidden = request.formats.length < 2;
        formats.innerHTML = formats.hidden ? "" : formatListHtml(request.formats, format);

        const views = previewViewsFor(format);
        const toggle = query<HTMLElement>("#preview-mode-toggle");
        toggle.hidden = views.length < 2;
        toggle.innerHTML = views.length < 2 ? "" : views
            .map((v) => `<button type="button" class="preview-toggle-btn" data-view="${v}" aria-pressed="false">${escapeHtml(c.previewViews[v])}</button>`)
            .join("");

        query<HTMLElement>("#preview-meta").textContent = `${formatLabel(format)} · ${formatByteSize(snapshot)}`;
        updateFilename();
        showView(views[0]);
    }

    function updateFilename(): void
    {
        if (!request) return;
        const savesAs = maybe<HTMLElement>("#export-saves-as");
        if (savesAs) savesAs.textContent = ui().controls.savesAs(request.filenameFor(format));
    }

    function chooseFormat(next: OutputFormat): void
    {
        if (!request || next === format || !request.formats.includes(next)) return;
        format = next;
        request.onFormatChange?.(next);
        render();
        maybe<HTMLButtonElement>(`#export-formats [data-format="${next}"]`)?.focus();
    }

    function openExport(next: ExportRequest): void
    {
        const modal = query<HTMLDialogElement>("#preview-modal");
        request = next;
        format = next.format;
        returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

        query<HTMLElement>("#preview-title").textContent = next.title;
        query<HTMLElement>("#preview-subtitle").textContent = next.description;
        const scope = maybe<HTMLElement>("#export-scope");
        if (scope)
        {
            scope.textContent = next.scope ?? "";
            scope.hidden = !next.scope;
        }
        const filename = maybe<HTMLElement>("#export-filename");
        if (filename) filename.hidden = !next.editableFilename;
        const feedback = maybe<HTMLElement>("#preview-feedback");
        if (feedback) feedback.textContent = "";

        render();

        modal.hidden = false;
        modal.setAttribute("aria-hidden", "false");
        modal.showModal();
        document.body.classList.add("has-modal");
        query<HTMLButtonElement>("#preview-close").focus();
    }

    function open(snapshotFormat: OutputFormat, text: string, options: { filename?: string; title?: string; description?: string } = {}): void
    {
        const filename = options.filename ?? getDownloadFilename(snapshotFormat);
        openExport({
            formats: [snapshotFormat],
            format: snapshotFormat,
            textFor: () => text,
            filenameFor: () => filename,
            title: options.title ?? ui().controls.exportTitle,
            description: options.description ?? ""
        });
    }

    function close(): void
    {
        const modal = maybe<HTMLDialogElement>("#preview-modal");
        if (!modal) return;

        modal.close();
        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("has-modal");

        const frame = maybe<HTMLIFrameElement>("#preview-frame");
        if (frame) frame.srcdoc = "";
        const pre = maybe<HTMLElement>("#preview-text");
        if (pre) pre.textContent = "";
        const structured = maybe<HTMLElement>("#preview-structured");
        if (structured) structured.innerHTML = "";
        request = null;
        snapshot = "";
        returnFocus?.focus();
    }

    function wireFormatList(): void
    {
        const list = maybe<HTMLElement>("#export-formats");
        list?.addEventListener("click", (event) =>
        {
            const button = (event.target as Element | null)?.closest<HTMLButtonElement>("[data-format]");
            if (button) chooseFormat(button.dataset.format as OutputFormat);
        });
        // Arrow keys move through the formats, as in any radio group.
        list?.addEventListener("keydown", (event) =>
        {
            if (!request || !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
            event.preventDefault();
            const order = EXPORT_CHOICES.map((choice) => choice.format).filter((f) => request!.formats.includes(f));
            const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
            chooseFormat(order[(order.indexOf(format) + step + order.length) % order.length]);
        });
    }

    function wire(): void
    {
        wireFormatList();

        maybe<HTMLElement>("#preview-mode-toggle")?.addEventListener("click", (event) =>
        {
            const button = (event.target as Element | null)?.closest<HTMLButtonElement>("[data-view]");
            if (button) showView(button.dataset.view as PreviewView);
        });
        maybe<HTMLInputElement>("#download-name")?.addEventListener("input", updateFilename);

        maybe<HTMLDialogElement>("#preview-modal")?.addEventListener("cancel", (event) =>
        {
            event.preventDefault();
            close();
        });
        maybe<HTMLElement>("#preview-modal")?.addEventListener("click", (event) =>
        {
            if ((event.target as HTMLElement | null)?.getAttribute("data-close") === "true") close();
        });
        maybe<HTMLButtonElement>("#preview-close")?.addEventListener("click", () => close());

        maybe<HTMLButtonElement>("#preview-copy")?.addEventListener("click", () =>
        {
            const feedback = maybe<HTMLElement>("#preview-feedback");
            navigator.clipboard.writeText(snapshot).then(() =>
            {
                if (feedback) feedback.textContent = ui().controls.copied;
            }).catch(() =>
            {
                if (feedback) feedback.textContent = ui().controls.previewCopyFailed;
            });
        });
        maybe<HTMLButtonElement>("#preview-download")?.addEventListener("click", () =>
        {
            if (request) downloadExportSnapshot(format, snapshot, request.filenameFor(format));
        });
    }

    return { open, openExport, close, wire };
}
