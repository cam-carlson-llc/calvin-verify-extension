import { wireProvenanceGlossary } from "app/provenance_glossary";
import { wireHistoryChain } from "app/provenance_history";
import { wireRegions } from "app/provenance_regions";
import { wireFactNotes } from "app/result_detail";
import { wireHighlights } from "app/result_highlights";
import { wireShowMore } from "app/show_more";
import { wireThumbnails } from "app/thumbnails";

/** Everything clickable inside a result. Shared by the website and the browser extension. */
export function wireResultInteractions(): void
{
    wireProvenanceGlossary();
    wireFactNotes();
    wireHighlights();
    wireHistoryChain();
    wireThumbnails();
    wireRegions();
    wireShowMore();
}
