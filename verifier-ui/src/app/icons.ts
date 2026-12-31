import type { VerificationStatus } from "app/types";
import type { HighlightKind } from "app/result_highlights";
/** Shapes identify outcome categories, not image credibility or slope difficulty. */
export const STATUS_SHAPES: Record<VerificationStatus, string> = {
    VERIFIED_INTACT: '<circle cx="10" cy="10" r="6.5"/>',
    UNSIGNED: '<rect x="4" y="4" width="12" height="12" rx="0.5"/>',
    TAMPERED: '<path d="M10 2.5 17.5 10 10 17.5 2.5 10Z"/>',
    UNVERIFIABLE: '<path d="M6 3.5h8l4 6.5-4 6.5H6L2 10Z"/>',
    UNSUPPORTED: '<rect x="2.5" y="6" width="15" height="8" rx="4"/>'
};

export function statusShape(status: VerificationStatus): string
{
    return `<svg class="status-shape" data-shape-status="${status}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${STATUS_SHAPES[status]}</svg>`;
}

const HIGHLIGHT_ICONS: Record<HighlightKind, string> = {
    regions: '<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    records: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
};

export function highlightIcon(kind: HighlightKind): string
{
    return `<svg class="highlight-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${HIGHLIGHT_ICONS[kind]}</svg>`;
}
