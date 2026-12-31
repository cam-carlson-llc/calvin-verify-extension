import type { OutputRecord } from "app/types";
import { thumbnailHtml } from "app/thumbnails";
import { escapeHtml as esc } from "app/render";
import { ui } from "app/strings";

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v && typeof v === "object" && !Array.isArray(v) ? v as Obj : {};
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const text = (v: unknown): string | null => typeof v === "string" && v.trim() ? v : null;
export const REGION_WINDOW = 10;
// Colors identify regions, never severity. Numbers remain the primary identifier.
export const REGION_COLORS = ["#35b99a", "#539fff", "#eea348", "#bd87ed", "#ec789a", "#49bccc", "#a3b647", "#e88759", "#8b96ee", "#bfa383"];
export type RecordedRegion = {
    name: string; action: string; unit: "pixel" | "percent";
    x: number; y: number; width: number; height: number;
    description: string | null; when: string | null; tool: string | null;
    actionIndex: number; assertion: string;
};

/** Read only explicit regions from the active record. A failed hash is never a location. */
export function recordedRegions(record: OutputRecord): RecordedRegion[] {
    if (record.status !== "VERIFIED_INTACT" || !/^image\/(jpeg|png|webp|gif|tiff)$/.test(record.media_type ?? "")) return [];
    const result: RecordedRegion[] = [];
    let actionIndex = 0;
    for (const value of record.assertions ?? []) {
        const assertion = obj(value);
        if (!/^c2pa\.actions(?:\.v[0-9]+)?$/.test(String(assertion.label))) continue;
        const data = obj(assertion.data);
        for (const item of list(data.actions)) {
            const action = obj(item);
            actionIndex++;
            const agentIndex = action.softwareAgentIndex;
            const agent = action.softwareAgent ?? (Number.isInteger(agentIndex) && Number(agentIndex) >= 0 ? list(data.softwareAgents)[Number(agentIndex)] : null);
            for (const change of list(action.changes)) {
                const roi = obj(change), ranges = list(roi.region);
                // Composite scopes and outside-shape regions cannot be projected as a single box.
                if (ranges.length !== 1) continue;
                const range = obj(ranges[0]), shape = obj(range.shape), origin = obj(shape.origin);
                if (range.type !== "spatial" || shape.type !== "rectangle" || (shape.inside !== undefined && shape.inside !== true) || !["percent", "pixel"].includes(String(shape.unit))) continue;
                const values = [origin.x, origin.y, shape.width, shape.height];
                if (!values.every(v => typeof v === "number" && Number.isFinite(v))) continue;
                const [x, y, width, height] = values as number[];
                if (x < 0 || y < 0 || width <= 0 || height <= 0) continue;
                if (shape.unit === "percent" && (x + width > 100 || y + height > 100)) continue;
                result.push({ name: text(roi.name) ?? "Unnamed region", action: text(action.action) ?? "Unspecified action",
                    unit: shape.unit as RecordedRegion["unit"], x, y, width, height,
                    description: text(roi.description), when: text(action.when), tool: text(agent) ?? text(obj(agent).name),
                    actionIndex, assertion: String(assertion.label) });
            }
        }
    }
    return result;
}

export function regionWindow(total: number, requestedStart: number): { start: number; end: number } {
    const start = Math.max(0, Math.min(Math.max(0, total - REGION_WINDOW), Math.trunc(requestedStart) || 0));
    return { start, end: Math.min(total, start + REGION_WINDOW) };
}
function actionName(code: string): string {
    const names = ui().history.actions;
    return Object.hasOwn(names, code) ? names[code as keyof typeof names] : "Custom recorded action";
}
function timeLabel(when: string | null): string {
    if (!when) return "Time not recorded";
    // Keep ambiguous/invalid timestamps verbatim; never invent a date or chronology.
    if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(when)) return when;
    const date = new Date(when);
    return Number.isNaN(date.getTime()) ? when : date.toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"});
}
function color(i: number): string { return REGION_COLORS[i % REGION_COLORS.length]; }
function detailHtml(r: RecordedRegion, index: number): string {
    return `<div class="region-detail-heading"><span class="region-number" style="--region-color:${color(index)}">${index + 1}</span><div><p class="region-kicker">Selected region · recorded action ${r.actionIndex}</p><h4>${esc(r.name)}</h4></div></div>
        <p class="region-description">${esc(r.description ?? "The record names this area but supplies no description.")}</p>
        <dl class="region-facts"><div><dt>Recorded action</dt><dd>${esc(actionName(r.action))}</dd></div><div><dt>Reported time</dt><dd>${esc(timeLabel(r.when))}</dd></div><div><dt>Reported tool</dt><dd>${esc(r.tool ?? "Not recorded")}</dd></div></dl>
        <details class="region-evidence"><summary>View source fields</summary><dl><dt>Assertion</dt><dd><code>${esc(r.assertion)}</code> · action ${r.actionIndex}</dd><dt>Action code</dt><dd><code>${esc(r.action)}</code></dd><dt>Rectangle</dt><dd>Origin ${r.x}, ${r.y} · size ${r.width} × ${r.height} ${r.unit}</dd>${r.when ? `<dt>Original time value</dt><dd><code>${esc(r.when)}</code></dd>` : ""}</dl></details>`;
}
function choicesHtml(regions: RecordedRegion[], start: number, end: number, selected: number): string {
    return regions.slice(start, end).map((r, offset) => {
        const i = start + offset;
        return `<button type="button" class="region-choice" data-region-select="${i}" aria-pressed="${i === selected}" style="--region-color:${color(i)}"><span class="region-number">${i + 1}</span><span><strong>${esc(r.name)}</strong><small>${esc(actionName(r.action))} · ${esc(timeLabel(r.when))}</small></span></button>`;
    }).join("");
}
function boxesHtml(regions: RecordedRegion[], start: number, end: number, selected: number): string {
    return regions.slice(start, end).map((r, offset) => {
        const i = start + offset, unit = r.unit === "percent" ? "%" : "";
        return `<g class="region-box${i === selected ? " is-selected" : ""}" data-region-select="${i}" style="--region-color:${color(i)}"><rect data-unit="${r.unit}" x="${r.x}${unit}" y="${r.y}${unit}" width="${r.width}${unit}" height="${r.height}${unit}"/><text x="${r.x}${unit}" y="${r.y}${unit}" dx="6" dy="19">${i + 1}</text></g>`;
    }).join("");
}
export function regionsHtml(record: OutputRecord): string {
    const regions = recordedRegions(record), preview = thumbnailHtml(record);
    if (!regions.length) return "";
    const end = Math.min(REGION_WINDOW, regions.length);
    return `<section class="recorded-regions" aria-label="Regions reported in provenance" data-region-model="${esc(JSON.stringify(regions))}" data-region-start="0" data-region-selected="0">
        <header class="region-header"><div><p class="region-kicker">Explore the recorded areas</p><h3>Regions reported in provenance</h3></div><span class="region-count">${regions.length} ${regions.length === 1 ? "region" : "regions"}</span></header>
        <p class="region-intro">Select a numbered area to see what the record says. Colors help you follow each area; they do not rate its credibility.</p>
        <div class="region-toolbar"><button type="button" data-region-play aria-pressed="false" ${regions.length < 2 ? "disabled" : ""}>▶ Walk through</button><button type="button" data-region-isolate aria-pressed="false">Focus selected</button><span class="region-live" role="status" aria-live="polite">Region 1 of ${regions.length}</span></div>
        <div class="region-explorer"><div class="region-canvas"><div class="recorded-region-image">${preview || '<div class="region-preview-missing">Add the original file again to see these areas on the image. The recorded details are still available below.</div>'}<svg class="recorded-region-overlay" aria-hidden="true" hidden>${boxesHtml(regions, 0, end, 0)}</svg></div><p class="region-image-note">Overlapping areas? Select one in the list, or use Focus selected.</p></div><div class="region-inspector"><div class="region-detail">${detailHtml(regions[0], 0)}</div></div></div>
        <div class="region-sequence"><div class="region-sequence-heading"><div><strong>Recorded sequence</strong><p>Record order, not elapsed time. Dates appear only when supplied.</p></div><output class="region-window-label">Regions 1–${end} of ${regions.length}</output></div>
        <div class="region-window-controls"><button type="button" data-region-shift="-10" aria-label="Previous region window" disabled>←</button><label class="region-scrubber">Move through the record<input type="range" aria-label="First region in visible window" min="1" max="${Math.max(1, regions.length - REGION_WINDOW + 1)}" value="1" step="1" ${regions.length <= REGION_WINDOW ? "disabled" : ""}/></label><button type="button" data-region-shift="10" aria-label="Next region window" ${regions.length <= REGION_WINDOW ? "disabled" : ""}>→</button></div><div class="region-choices" aria-label="Choose a recorded region">${choicesHtml(regions, 0, end, 0)}</div></div>
        <p class="region-disclaimer">Areas reported by the signer, not changes this tool detected. Earlier actions may use a different coordinate space. Only supported rectangular regions in this file’s active, intact record are shown.</p></section>`;
}

/** Fit the overlay to the decoded image and avoid projecting invalid pixel coordinates. */
export function fitRegionOverlay(image: HTMLImageElement): void {
    const root = image.closest<HTMLElement>(".recorded-regions");
    const overlay = image.parentElement?.querySelector<SVGSVGElement>("svg");
    if (!root || !overlay || !image.naturalWidth || !image.naturalHeight) return;
    overlay.setAttribute("viewBox", `0 0 ${image.naturalWidth} ${image.naturalHeight}`);
    for (const rect of overlay.querySelectorAll<SVGRectElement>('rect[data-unit="pixel"]')) {
        const n = (key: string) => Number(rect.getAttribute(key));
        if (n("x") + n("width") > image.naturalWidth || n("y") + n("height") > image.naturalHeight) rect.parentElement?.setAttribute("data-unprojectable", "true");
    }
    overlay.removeAttribute("hidden");
}

export function wireRegions(): void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let playing: HTMLElement | null = null;
    const models = new WeakMap<HTMLElement, RecordedRegion[]>();
    function model(root: HTMLElement): RecordedRegion[] {
        if (!models.has(root)) models.set(root, JSON.parse(root.dataset.regionModel ?? "[]") as RecordedRegion[]);
        return models.get(root)!;
    }
    function stop(): void {
        clearTimeout(timer);
        if (playing) {
            const button = playing.querySelector<HTMLButtonElement>("[data-region-play]");
            if (button) { button.textContent = "▶ Walk through"; button.setAttribute("aria-pressed", "false"); }
        }
        playing = null;
    }
    function update(root: HTMLElement, requested: number, selected: number): void {
        const regions = model(root), {start, end} = regionWindow(regions.length, requested);
        selected = Math.max(start, Math.min(end - 1, selected));
        root.dataset.regionStart = String(start); root.dataset.regionSelected = String(selected);
        root.querySelector(".region-choices")!.innerHTML = choicesHtml(regions, start, end, selected);
        root.querySelector(".recorded-region-overlay")!.innerHTML = boxesHtml(regions, start, end, selected);
        root.querySelector(".region-detail")!.innerHTML = detailHtml(regions[selected], selected);
        root.querySelector(".region-window-label")!.textContent = `Regions ${start + 1}–${end} of ${regions.length}`;
        root.querySelector(".region-live")!.textContent = `Region ${selected + 1} of ${regions.length}`;
        root.querySelector<HTMLInputElement>('input[type="range"]')!.value = String(start + 1);
        root.querySelector<HTMLButtonElement>('[data-region-shift="-10"]')!.disabled = start === 0;
        root.querySelector<HTMLButtonElement>('[data-region-shift="10"]')!.disabled = end === regions.length;
        const overlay = root.querySelector(".recorded-region-overlay")!;
        const chosen = overlay.querySelector(`[data-region-select="${selected}"]`);
        if (chosen) overlay.appendChild(chosen); // Raise the selection above overlapping boxes.
        const image = root.querySelector<HTMLImageElement>(".recorded-region-image img");
        if (image) fitRegionOverlay(image);
    }
    function tick(): void {
        const root = playing;
        if (!root?.isConnected || document.hidden) { stop(); return; }
        const selected = Number(root.dataset.regionSelected), regions = model(root);
        if (selected >= regions.length - 1) { stop(); return; }
        const start = Number(root.dataset.regionStart);
        update(root, selected + 1 >= start + REGION_WINDOW ? selected + 1 : start, selected + 1);
        timer = setTimeout(tick, 2600);
    }
    document.addEventListener("click", event => {
        const target = event.target instanceof Element ? event.target : null;
        const root = target?.closest<HTMLElement>(".recorded-regions");
        if (!root) return;
        const selected = Number(root.dataset.regionSelected), start = Number(root.dataset.regionStart);
        if (target!.closest("[data-region-play]")) {
            if (playing === root) { stop(); return; }
            stop(); playing = root;
            if (selected === model(root).length - 1) update(root, 0, 0);
            const button = root.querySelector<HTMLButtonElement>("[data-region-play]")!;
            button.textContent = "Ⅱ Pause"; button.setAttribute("aria-pressed", "true");
            timer = setTimeout(tick, 2600); return;
        }
        const choice = target!.closest<HTMLElement>("[data-region-select]");
        const shift = target!.closest<HTMLElement>("[data-region-shift]");
        if (choice) {
            stop(); const next = Number(choice.dataset.regionSelect);
            const fromList = choice.classList.contains("region-choice");
            update(root, start, next);
            if (fromList) root.querySelector<HTMLButtonElement>(`.region-choice[data-region-select="${next}"]`)?.focus({preventScroll: true});
        } else if (shift) {
            stop(); const next = regionWindow(model(root).length, start + Number(shift.dataset.regionShift)).start;
            update(root, next, next);
        } else if (target!.closest("[data-region-isolate]")) {
            const isolated = root.classList.toggle("region-isolated");
            const button = root.querySelector<HTMLButtonElement>("[data-region-isolate]")!;
            button.setAttribute("aria-pressed", String(isolated)); button.textContent = isolated ? "Show window" : "Focus selected";
        }
    });
    document.addEventListener("input", event => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || input.type !== "range") return;
        const root = input.closest<HTMLElement>(".recorded-regions");
        if (!root) return;
        stop(); update(root, Number(input.value) - 1, Number(input.value) - 1);
    });
    document.addEventListener("load", event => {
        if (event.target instanceof HTMLImageElement && event.target.parentElement?.classList.contains("recorded-region-image")) fitRegionOverlay(event.target);
    }, true);
    document.addEventListener("error", event => {
        if (event.target instanceof HTMLImageElement && event.target.parentElement?.classList.contains("recorded-region-image")) {
            const root = event.target.closest(".recorded-regions")!;
            root.querySelector(".region-image-note")!.textContent = "Image preview unavailable. You can still explore the recorded regions and their source fields.";
            root.querySelector("svg")?.setAttribute("hidden", "");
        }
    }, true);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
}
