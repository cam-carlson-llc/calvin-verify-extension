// verifier-ui/src/app/file_intake.ts

import { isSupportedFileName } from "app/media_files";

export type RejectionKind = "unsupported" | "duplicate" | "limit";

export type RejectedFile =
{
    file: File;
    kind: RejectionKind;
    reason: string;
};

export type FileIntakeResult =
{
    accepted: File[];
    rejected: RejectedFile[];
};

function fileKey(file: File): string
{
    // Best-effort dedupe key (stable enough for a single session)
    return `${file.name}::${file.size}::${file.lastModified}`;
}

export type IntakeOptions =
{
    // Guardrails (optional, defaults are permissive)
    maxFiles?: number;          // e.g. 200
    maxFileBytes?: number;      // e.g. 25 * 1024 * 1024
    maxTotalBytes?: number;     // e.g. 200 * 1024 * 1024

    // If true, dedupe by name+size+lastModified
    dedupe?: boolean;
};

export function intakeFiles(files: FileList | File[], opts: IntakeOptions = {}): FileIntakeResult
{
    const maxFiles = opts.maxFiles ?? Number.POSITIVE_INFINITY;
    const maxFileBytes = opts.maxFileBytes ?? Number.POSITIVE_INFINITY;
    const maxTotalBytes = opts.maxTotalBytes ?? Number.POSITIVE_INFINITY;
    const dedupe = opts.dedupe ?? true;

    const accepted: File[] = [];
    const rejected: RejectedFile[] = [];

    let totalBytes = 0;
    const seen = new Set<string>();

    for (const file of Array.from(files))
    {
        if (!isSupportedFileName(file.name))
        {
            rejected.push({ file, kind: "unsupported", reason: "Unsupported file type" });
            continue;
        }

        if (dedupe)
        {
            const key = fileKey(file);
            if (seen.has(key))
            {
                rejected.push({ file, kind: "duplicate", reason: "Duplicate file" });
                continue;
            }
            seen.add(key);
        }

        if (accepted.length >= maxFiles)
        {
            rejected.push({ file, kind: "limit", reason: `Too many files (limit: ${maxFiles})` });
            continue;
        }

        if (file.size > maxFileBytes)
        {
            rejected.push({ file, kind: "limit", reason: `File too large (limit: ${maxFileBytes} bytes)` });
            continue;
        }

        if (totalBytes + file.size > maxTotalBytes)
        {
            rejected.push({ file, kind: "limit", reason: `Total size limit exceeded (limit: ${maxTotalBytes} bytes)` });
            continue;
        }

        accepted.push(file);
        totalBytes += file.size;
    }

    return { accepted, rejected };
}