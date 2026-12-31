import type { IdentityClaim, OutputRecord } from "app/types";
import { ui } from "app/strings";
import { recordedTime } from "app/provenance_history";

/** Decoded identity content, labeled as reported; nothing here is confirmed or fetched. */
export function identityClaimsHtml(record: OutputRecord, escape: (text: string) => string, open = false): string
{
    const claims = record.identities ?? [];
    if (!claims.length) return "";
    const copy = ui().identity;
    const row = (label: string, value: string) => `<dt>${escape(label)}</dt><dd>${value}</dd>`;
    const body = (claim: IdentityClaim) =>
    {
        if (claim.certificate)
        {
            const cert = claim.certificate;
            return [copy.certificateIdentity, `<dl>${row(copy.signedBy, escape(cert.common_name ?? cert.subject))}
                ${cert.organization ? row(ui().certificates.organization, escape(cert.organization)) : ""}</dl>`] as const;
        }
        if (!claim.issuer && !claim.identities.length) return [copy.otherClaim, `<p class="history-note">${escape(copy.unreadable)}</p>`] as const;
        return [copy.linkedAccounts, `<dl>
            ${claim.issuer ? row(copy.service, `<code>${escape(claim.issuer)}</code>`) : ""}
            ${claim.valid_from ? row(copy.issued, recordedTime(claim.valid_from, escape)) : ""}
            ${claim.identities.map((identity) =>
            {
                const who = identity.name ?? identity.username ?? "";
                const provider = identity.provider_name ?? identity.provider_id;
                return row(copy.account, `${escape(provider ? `${provider}: ${who}` : who)}
                    ${identity.uri ? `<div><code>${escape(identity.uri)}</code></div>` : ""}
                    ${identity.verified_at ? `<div class="history-relation-detail">${escape(copy.verifiedAt)}: ${recordedTime(identity.verified_at, escape)}</div>` : ""}`);
            }).join("")}
        </dl>`] as const;
    };
    return `<details class="certificate-chain identity-claims"${open ? " open" : ""}><summary>${escape(copy.heading)} · ${claims.length} · ${escape(copy.reported)}</summary>
        <p class="validation-basis">${escape(copy.note)}</p>
        <ol class="history-records certificate-records">${claims.map((claim, index) =>
        {
            const [kind, details] = body(claim);
            return `<li>
                <div class="history-entry-heading"><span class="history-step" aria-hidden="true">${index + 1}</span><div>
                    <span class="history-relationship">${escape(copy.reported)}</span>
                    <strong>${escape(kind)}</strong>
                </div></div>
                ${details}
            </li>`;
        }).join("")}</ol>
    </details>`.replace(/^[ \t]+$/gm, "");
}
