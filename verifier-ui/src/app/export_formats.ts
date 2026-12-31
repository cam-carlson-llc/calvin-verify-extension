// verifier-ui/src/app/export_formats.ts

import { type OutputFormat } from "app/types";

// How a preview can show an export. SOURCE is always the exact text that is copied or downloaded.
export type PreviewView = "PAGE" | "TREE" | "TABLE" | "SOURCE";

export type ExportGroup = "report" | "data" | "text";

export type ExportChoice =
{
    format: OutputFormat;
    group: ExportGroup;
    views: PreviewView[];
};

export const EXPORT_CHOICES: ExportChoice[] = [
    { format: "HTML", group: "report", views: ["PAGE", "SOURCE"] },
    { format: "MD", group: "report", views: ["PAGE", "SOURCE"] },
    { format: "JSON_PRETTY", group: "data", views: ["TREE", "SOURCE"] },
    { format: "JSON_COMPACT", group: "data", views: ["TREE", "SOURCE"] },
    { format: "JSONL", group: "data", views: ["SOURCE"] },
    { format: "CSV", group: "data", views: ["TABLE", "SOURCE"] },
    { format: "HUMAN", group: "text", views: ["SOURCE"] }
];

export const EXPORT_FORMATS: OutputFormat[] = EXPORT_CHOICES.map((choice) => choice.format);

export function previewViewsFor(format: OutputFormat): PreviewView[]
{
    return EXPORT_CHOICES.find((choice) => choice.format === format)?.views ?? ["SOURCE"];
}

const FORMAT_KEY = "calvinverify:export-format";
const DEFAULT_FORMAT: OutputFormat = "HTML";

export function loadExportFormat(): OutputFormat
{
    try
    {
        const saved = localStorage.getItem(FORMAT_KEY);
        if (EXPORT_FORMATS.includes(saved as OutputFormat)) return saved as OutputFormat;
    }
    catch { /* Use the default when browser storage is unavailable. */ }
    return DEFAULT_FORMAT;
}

export function saveExportFormat(format: OutputFormat): void
{
    try { localStorage.setItem(FORMAT_KEY, format); }
    catch { /* The choice lasts for this page only. */ }
}
