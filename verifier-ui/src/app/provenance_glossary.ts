import { ui } from "app/strings";
import type { VerificationStatus } from "app/types";
import { popoverPosition } from "app/results_popovers";

export type GlossaryTerm = keyof ReturnType<typeof ui>["glossary"];
export const STATUS_TERMS: Record<VerificationStatus, GlossaryTerm> = {
    VERIFIED_INTACT: "validated", TAMPERED: "tampered", UNSIGNED: "absent", UNVERIFIABLE: "unchecked", UNSUPPORTED: "unsupported"
};

export function definitionTerm(term: GlossaryTerm, escape: (text: string) => string, label?: string, className = ""): string
{
    const entry = ui().glossary[term];
    return `<button type="button" class="definition-term${className ? ` ${escape(className)}` : ""}" data-glossary-term="${term}">${escape(label ?? entry.label)}</button>`;
}

export function glossaryHtml(escape: (text: string) => string): string
{
    const terms: GlossaryTerm[] = ["provenance", "manifest", "signer", "credential", "ingredient", "composite", "binding", "assertion", "signature", "tampered", "signingCredential", "issuer", "trustList", "timestamp", "timestampCheck", "signingTime", "validity", "revocation", "redaction", "hardBinding", "softBinding", "wellFormed", "notReported"];
    return `<details class="provenance-glossary"><summary>${escape(ui().history.glossary)}</summary><div>${terms.map((term) => definitionTerm(term, escape)).join(" · ")}</div></details>`;
}

/** Mouse, keyboard, and touch share definitions; Escape dismisses without moving focus. */
export function wireProvenanceGlossary(): void
{
    const tooltip = document.createElement("div");
    tooltip.id = "provenance-definition";
    tooltip.className = "provenance-definition";
    tooltip.setAttribute("role", "dialog");
    tooltip.setAttribute("aria-label", "Provenance help");
    tooltip.hidden = true;
    document.body.appendChild(tooltip);
    let active: HTMLElement | null = null;
    let dismissed: HTMLElement | null = null;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const close = () =>
    {
        clearTimeout(pending);
        active?.removeAttribute("aria-describedby");
        active = null;
        tooltip.hidden = true;
    };
    const show = (target: HTMLElement, explicit = false) =>
    {
        if (dismissed === target && !explicit) return;
        if (explicit) dismissed = null;
        const term = target.dataset.glossaryTerm as GlossaryTerm;
        if (!Object.hasOwn(ui().glossary, term)) return;
        const entry = ui().glossary[term];
        if (!entry) return;
        clearTimeout(pending);
        active?.removeAttribute("aria-describedby");
        active = target;
        tooltip.textContent = `${entry.label}: ${entry.definition}`;
        const faqLinks: Partial<Record<GlossaryTerm, string>> = {
            provenance: "provenance", credential: "verification-meaning", validated: "verification-meaning",
            absent: "no-provenance", tampered: "metadata-changes", signer: "verification-meaning",
            manifest: "what-we-verify", binding: "metadata-changes", hardBinding: "metadata-changes"
        };
        const answer = faqLinks[term];
        if (answer) {
            const link = document.createElement("a");
            link.href = `/learn#${answer}`;
            link.textContent = "Read the related FAQ →";
            tooltip.appendChild(link);
        }
        tooltip.hidden = false;
        target.setAttribute("aria-describedby", tooltip.id);
        const position = popoverPosition(target.getBoundingClientRect(), tooltip.offsetWidth, tooltip.offsetHeight, window.innerWidth, window.innerHeight);
        tooltip.style.left = `${position.left}px`;
        tooltip.style.top = `${position.top}px`;
    };
    const targetOf = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>("[data-glossary-term]") : null;
    document.addEventListener("pointerover", (event) =>
    {
        if (tooltip.contains(event.target as Node)) { clearTimeout(pending); return; }
        const target = targetOf(event.target);
        if (target) show(target);
    });
    document.addEventListener("pointerout", (event) =>
    {
        if (dismissed?.contains(event.target as Node) && !dismissed.contains(event.relatedTarget as Node)) dismissed = null;
        if (!active || active.contains(event.relatedTarget as Node) || tooltip.contains(event.relatedTarget as Node)) return;
        if (active.contains(event.target as Node) || tooltip.contains(event.target as Node))
        {
            pending = setTimeout(() => { if (document.activeElement !== active && !tooltip.contains(document.activeElement)) close(); }, 180);
        }
    });
    document.addEventListener("focusin", (event) => { const target = targetOf(event.target); if (target) show(target); });
    document.addEventListener("focusout", (event) => { if ((targetOf(event.target) || tooltip.contains(event.target as Node)) && !active?.contains(event.relatedTarget as Node) && !tooltip.contains(event.relatedTarget as Node)) { dismissed = null; close(); } });
    document.addEventListener("click", (event) =>
    {
        const target = targetOf(event.target);
        if (target) show(target, true);
        else if (!tooltip.contains(event.target as Node)) close();
    });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && active) { event.preventDefault(); dismissed = active; close(); } });
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
}
