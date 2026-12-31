import type { CheckOutcome, OutputRecord } from "app/types";
import { ui, reasonLine } from "app/strings";
import { validationEvidence, validationContext, timestampContextText } from "app/validation_context";
import { definitionTerm, type GlossaryTerm } from "app/provenance_glossary";
import { certificateChainHtml } from "app/certificate_chain";
import { identityClaimsHtml } from "app/identity_claims";

type Finding = { code: string; location: string | null; explanation: string | null; scope: string; failure: boolean };
type Escape = (value: string) => string;

/** Human summaries retain every supplied failure/information note, including on passing files. */
export function reportedFindings(record: OutputRecord): Finding[]
{
    const copy = ui().inspection;
    return validationEvidence(record).filter((entry) => entry.category !== "success").map((entry) => ({
        code: entry.code, location: entry.location, explanation: entry.explanation,
        scope: entry.scope === "active" ? copy.activeRecord : entry.scope === "ingredient" ? copy.ingredientRecord : copy.sdkReport,
        failure: entry.category === "failure"
    }));
}

/** The four explicit check outcomes as label/value pairs; empty when no report was supplied. */
export function checkFacts(record: OutputRecord, escape: Escape, interactive = true): Array<[string, string]>
{
    if (!record.validation) return [];
    const copy = ui().inspection;
    const context = validationContext(record);
    const term = (key: GlossaryTerm, label: string) => interactive ? definitionTerm(key, escape, label) : escape(label);
    const checkText = (result: CheckOutcome) => escape(copy[result]);
    return [
        [term("hardBinding", copy.binding), context.binding === "passed" ? escape(copy.bindingMatch) : checkText(context.binding)],
        [term("signature", copy.signature), checkText(context.signature)],
        [term("trustList", copy.credential), escape(copy[context.credential])],
        [term("timestampCheck", copy.timestamp), escape(timestampContextText(context))]
    ];
}

export type NoteGroup = { code: string; failure: boolean; scopes: string[]; sources: Array<{ location: string | null; explanation: string | null }> };

// The same failure, named by how each format's contents are hashed.
const CONTENT_MISMATCHES = new Set(["assertion.dataHash.mismatch", "assertion.bmffHash.mismatch", "assertion.boxesHash.mismatch"]);

// These notes have their own heading, so the record scope is listed separately instead.
const NAMED_NOTES = new Set(["signingCredential.untrusted", ...CONTENT_MISMATCHES]);

/**
 * One note per code (and per scope where the scope is the heading).
 * Repeated reports keep every scope and component reference.
 */
export function groupedFindings(record: OutputRecord): NoteGroup[]
{
    const groups = new Map<string, NoteGroup>();
    for (const finding of reportedFindings(record))
    {
        const key = NAMED_NOTES.has(finding.code) ? finding.code : `${finding.scope}|${finding.code}`;
        const group = groups.get(key) ?? { code: finding.code, failure: false, scopes: [], sources: [] };
        group.failure ||= finding.failure;
        if (!group.scopes.includes(finding.scope)) group.scopes.push(finding.scope);
        group.sources.push({ location: finding.location, explanation: finding.explanation });
        groups.set(key, group);
    }
    // The cause of a failure comes first, then recognition-list notes, then the rest (stable within each).
    return [...groups.values()].sort((a, b) => notePriority(a) - notePriority(b));
}

// Not being on a recognized list is policy, not a broken record; it should not hide the actual failure.
const POLICY_NOTES = new Set(["signingCredential.untrusted", "timeStamp.untrusted"]);

function notePriority(group: NoteGroup): number
{
    if (POLICY_NOTES.has(group.code)) return 1;
    return group.failure ? 0 : 2;
}

export type EvidenceCell = "binding" | "signature" | "credential" | "timestamp";

/** The check a reported code belongs to, so its note can sit with that check; null for anything else. */
export function findingCell(code: string): EvidenceCell | null
{
    if (code.startsWith("signingCredential.")) return "credential";
    if (code.startsWith("timeStamp.")) return "timestamp";
    if (code.startsWith("claimSignature.")) return "signature";
    if (/^assertion\.(dataHash|boxesHash|bmffHash|collectionHash)\./.test(code)) return "binding";
    return null;
}

function noteItemHtml(group: NoteGroup, escape: Escape): string
{
    const copy = ui().inspection;
    const explanation = group.sources.find((source) => source.explanation)?.explanation ?? null;
    const message = Object.hasOwn(copy.messages, group.code) ? copy.messages[group.code as keyof typeof copy.messages] : explanation || group.code;
    const named = NAMED_NOTES.has(group.code);
    const heading = group.code === "signingCredential.untrusted" ? copy.trustNote : CONTENT_MISMATCHES.has(group.code) ? copy.hashCheck : group.scopes[0];
    const explanations = [...new Set(group.sources.map((source) => source.explanation).filter(Boolean))];
    const repeated = named && group.scopes.length > 1 ? ui().detail.appliesTo(group.scopes.join(", "))
        : group.sources.length > 1 ? ui().detail.reportedTimes(group.sources.length) : "";
    return `<li><strong>${escape(heading)}</strong>${repeated ? ` <span class="note-count">${escape(repeated)}</span>` : ""}<p>${escape(message)}</p>
        ${group.code === "signingCredential.untrusted" ? `<p class="validation-basis">${escape(copy.trustExplanation)}</p>` : ""}
        <details class="finding-reference"><summary>${escape(copy.technicalReference)}</summary>
            <div>${escape(copy.sdkCode)} <code>${escape(group.code)}</code></div>
            ${explanations.map((text) => `<p>${escape(copy.sdkExplanation)} ${escape(text!)}</p>`).join("")}
            ${group.sources.filter((source) => source.location).map((source) => `<div>${escape(copy.location)} <code>${escape(source.location!)}</code></div>`).join("")}
        </details>
    </li>`;
}

export function noteListHtml(groups: NoteGroup[], escape: Escape): string
{
    return groups.length ? `<ul class="validation-notes">${groups.map((group) => noteItemHtml(group, escape)).join("")}</ul>` : "";
}

/** Reported failure/information notes, or the explicit absence of a failure location. */
export function notesHtml(record: OutputRecord, escape: Escape): string
{
    const groups = groupedFindings(record);
    if (!groups.length) return record.status === "TAMPERED" || record.status === "UNVERIFIABLE" ? `<p>${escape(ui().inspection.noFindings)}</p>` : "";
    return noteListHtml(groups, escape);
}

/** Sequential layout used by standalone exports, which have no tabs or scripts. */
export function inspectionHtml(record: OutputRecord, escape: Escape, interactive = true): string
{
    const report = record.validation;
    if (!report && record.status !== "TAMPERED" && record.status !== "UNVERIFIABLE") return "";
    const copy = ui().inspection;
    const notes = groupedFindings(record).length;
    const reason = reasonLine(record.reason);
    return `<details class="result-inspection"><summary>${escape(copy.details)}${notes ? ` · ${notes}` : ""}</summary><div>
        ${reason ? `<p>${escape(reason)}</p>` : ""}
        ${report ? `<dl class="validation-overview">
            ${checkFacts(record, escape, interactive).map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("\n            ")}
        </dl><p class="validation-basis">${escape(copy.sdkBasis)}</p>${certificateChainHtml(record, escape, interactive)}${identityClaimsHtml(record, escape)}` : ""}
        ${notesHtml(record, escape)}
    </div></details>`.replace(/^[ \t]+$/gm, "");
}
