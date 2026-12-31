// verifier-ui/src/app/strings.ts

import { dict, type Dict } from "i18n/index";
import { type VerificationReason, type VerificationStatus } from "app/types";

export function ui(): Dict
{
    return dict();
}

export function statusBadge(status: VerificationStatus): string
{
    return dict().status[status].badge;
}

export function statusLine(status: VerificationStatus): string
{
    return dict().status[status].line;
}

export function statusSummary(status: VerificationStatus): string
{
    return dict().status[status].summary;
}

export function reasonLine(reason: VerificationReason | null): string | null
{
    if (!reason)
    {
        return null;
    }

    return dict().reasons[reason] ?? null;
}

export function statusIconAlt(status: VerificationStatus): string
{
    return dict().status[status].iconAlt;
}