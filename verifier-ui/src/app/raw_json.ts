import type { OutputRecord } from "app/types";
import { ui } from "app/strings";

/** Shared code-panel presentation for both result views. */
export function rawJsonHtml(record: OutputRecord, escape: (text: string) => string): string
{
    const raw = JSON.stringify(record, null, 2);
    return `<details class="record-raw-data">
        <summary>${escape(ui().controls.rawJson)}</summary>
        <div class="raw-panel">
            <div class="raw-head">
                <span class="raw-panel-title">${escape(ui().controls.rawRecordHeading)} <span>JSON</span></span>
                <button type="button" class="raw-copy-btn" data-copy-raw-json="true" data-raw-json="${escape(raw)}">
                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg>
                    <span data-copy-label>${escape(ui().controls.copyJson)}</span>
                </button>
                <span class="sr-only raw-copy-feedback" role="status" aria-live="polite"></span>
            </div>
            <div class="raw-pre-wrap" role="region" tabindex="0" aria-label="${escape(`${ui().controls.rawJson}: ${record.path}`)}"><pre class="raw-pre">${escape(raw)}</pre></div>
        </div>
    </details>`;
}

export async function copyRawJson(button: HTMLButtonElement): Promise<void>
{
    if (button.dataset.copyPending === "true") return;
    button.dataset.copyPending = "true";
    const label = button.querySelector<HTMLElement>("[data-copy-label]");
    const feedback = button.closest(".raw-head")?.querySelector<HTMLElement>(".raw-copy-feedback");
    if (feedback) feedback.textContent = "";
    try
    {
        await navigator.clipboard.writeText(button.getAttribute("data-raw-json") ?? "");
        if (label) label.textContent = ui().controls.copied;
        if (feedback) feedback.textContent = ui().controls.copied;
    }
    catch
    {
        if (label) label.textContent = ui().controls.rawCopyFailed;
        if (feedback) feedback.textContent = ui().controls.previewCopyFailed;
    }
    finally
    {
        setTimeout(() =>
        {
            if (label) label.textContent = ui().controls.copyJson;
            delete button.dataset.copyPending;
        }, 2000);
    }
}
