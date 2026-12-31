import type { OutputRecord } from "app/types";
import { ui } from "app/strings";
import { definitionTerm } from "app/provenance_glossary";
import { recordedTime } from "app/provenance_history";

/** Supplied chain facts only. Dates are stated validity periods, never compared with today. */
export function certificateChainHtml(record: OutputRecord, escape: (text: string) => string, interactive = true, open = false): string
{
    const chain = record.certificates?.chain ?? [];
    if (!chain.length) return "";
    const copy = ui().certificates;
    const term = (key: "issuer" | "validity", label: string) => interactive ? definitionTerm(key, escape, label) : escape(label);
    return `<details class="certificate-chain"${open ? " open" : ""}><summary>${escape(copy.heading)} · ${chain.length}</summary>
        <p class="validation-basis">${escape(copy.note)}</p>
        <ol class="history-records certificate-records">${chain.map((cert, index) => `<li>
            <div class="history-entry-heading"><span class="history-step" aria-hidden="true">${index + 1}</span><div>
                <span class="history-relationship">${escape(index === 0 ? copy.signingCertificate : copy.issuingCertificate)}</span>
                <strong>${escape(cert.common_name ?? cert.subject)}</strong>
            </div></div>
            <dl>
                ${cert.organization ? `<dt>${escape(copy.organization)}</dt><dd>${escape(cert.organization)}</dd>` : ""}
                <dt>${term("issuer", copy.issuer)}</dt><dd>${escape(cert.issuer_common_name ?? cert.issuer)}</dd>
                <dt>${term("validity", copy.validFrom)}</dt><dd>${recordedTime(cert.not_before, escape)}</dd>
                <dt>${escape(copy.validUntil)}</dt><dd>${recordedTime(cert.not_after, escape)}</dd>
            </dl>
            <details class="history-reference"><summary>${escape(ui().inspection.technicalReference)}</summary>
                <div>${escape(copy.subject)}: <code>${escape(cert.subject)}</code></div>
                <div>${escape(copy.issuer)}: <code>${escape(cert.issuer)}</code></div>
                <div>${escape(copy.serialNumber)}: <code>${escape(cert.serial_number)}</code></div>
            </details>
        </li>`).join("")}</ol>
    </details>`.replace(/^[ \t]+$/gm, "");
}
