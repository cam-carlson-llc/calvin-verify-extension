import { downloadExportSnapshot } from "app/export_actions";
import { sanitizeFilenameBase, toHtml } from "app/exports";
import { query } from "app/render";
import { statusBadge } from "app/strings";
import { copy } from "./copy";
import { clearRecentChecks, onRecentChecksChanged, recentChecks, type RecentCheck } from "./recent_checks";
import { resultSummary } from "./result_summary";
import { allowedSites, onAllowedSitesChanged, removeAccess } from "./site_access";

function element(tag: string, ...children: Array<Node | string>): HTMLElement
{
    const created = document.createElement(tag);
    created.append(...children);
    return created;
}

/** The buttons above a result. `getShown` gives the check that is on screen. */
export function wireSaving(getShown: () => RecentCheck): void
{
    const copyButton = query("#copy-summary");
    copyButton.textContent = copy.save.copy;
    copyButton.addEventListener("click", async () =>
    {
        const summary = resultSummary(getShown(), chrome.runtime.getManifest().version);
        const copied = await navigator.clipboard.writeText(summary).then(() => true, () => false);
        copyButton.textContent = copied ? copy.save.copied : copy.save.copyFailed;
        setTimeout(() => { copyButton.textContent = copy.save.copy; }, 2000);
    });

    query("#save-report").textContent = copy.save.report;
    query("#save-report").addEventListener("click", () =>
    {
        const { records } = getShown();
        downloadExportSnapshot("HTML", toHtml(records), `calvinverify_${sanitizeFilenameBase(records[0].path)}.html`);
    });
}

export function fillNoRecordHelp(): void
{
    const { title, intro, reasons, next } = copy.noRecord;
    query("#no-record-title").textContent = title;
    query("#no-record-intro").textContent = intro;
    query("#no-record-reasons").replaceChildren(...reasons.map((reason) => element("li", reason)));
    query("#no-record-next").textContent = next;
}

function recentCheckItem(check: RecentCheck, reopen: (check: RecentCheck) => void): HTMLElement
{
    const [first, ...others] = check.records;
    const when = new Date(check.checkedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    const details = [statusBadge(first.status), others.length && copy.recent.more(others.length), when].filter(Boolean).join(" · ");

    const button = element("button", element("strong", first.path), element("span", details));
    button.addEventListener("click", () => reopen(check));
    return element("li", button);
}

export function wireRecentChecks(reopen: (check: RecentCheck) => void): void
{
    const render = async () =>
    {
        const checks = await recentChecks();
        query("#recent").hidden = !checks.length;
        query("#recent-title").textContent = copy.recent.title(checks.length);
        query("#recent-list").replaceChildren(...checks.map((check) => recentCheckItem(check, reopen)));
    };

    query("#recent-note").textContent = copy.recent.note;
    query("#recent-clear").textContent = copy.recent.clear;
    query("#recent-clear").addEventListener("click", () => void clearRecentChecks());
    onRecentChecksChanged(() => void render());
    void render();
}

function allowedSiteItem(pattern: string): HTMLElement
{
    const site = pattern.replace(/\/\*$/, "");
    const button = element("button", copy.sites.remove);
    button.setAttribute("aria-label", copy.sites.removeSite(site));
    button.addEventListener("click", () => void removeAccess(pattern));
    return element("li", element("span", site), button);
}

export function wireAllowedSites(): void
{
    const render = async () =>
    {
        const sites = await allowedSites();
        query("#sites").hidden = !sites.length;
        query("#sites-title").textContent = copy.sites.title(sites.length);
        query("#sites-list").replaceChildren(...sites.map(allowedSiteItem));
    };

    query("#sites-note").textContent = copy.sites.note;
    onAllowedSitesChanged(() => void render());
    void render();
}
