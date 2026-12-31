import wasmUrl from "verifier-core/verifier_core_bg.wasm?url";
import initWasm, { verify_image } from "verifier-core";
import { type OutputRecord, type VerificationReason, type VerificationResult } from "app/types";

export type VerifyItem =
{
    path: string;
    file: File;
};

let wasmReady = false;

export async function ensureWasmReady(): Promise<void>
{
    if (wasmReady)
    {
        return;
    }

    try
    {
        await initWasm(wasmUrl);
        wasmReady = true;
    }
    catch
    {
        throw new Error("WASM_INIT_FAILED");
    }
}

function buildFailureRecord(
    item: VerifyItem,
    reason: Extract<VerificationReason, "WASM_INIT_FAILED" | "UNEXPECTED_ERROR">
): OutputRecord
{
    return {
        schema_version: "1.2",
        path: item.path,
        media_type: item.file.type || null,
        byte_length: item.file.size,
        status: "UNVERIFIABLE",
        reason,
        manifest_json: null,

        checks: [
            {
                type: "c2pa_integrity",
                result: "warn"
            }
        ],
        warnings: [],

        signer: null,
        certificates: null,
        assertions: null,
        identities: [],
        validation: null,
        history: []
    };
}

export function buildOutputRecord(path: string, r: VerificationResult): OutputRecord
{
    return {
        path,
        ...r,

        media_type: r.media_type ?? null,
        reason: r.reason ?? null,
        manifest_json: r.manifest_json ?? null,

        checks: r.checks ?? [],
        warnings: r.warnings ?? [],

        signer: r.signer ?? null,
        certificates: r.certificates ?? null,
        assertions: r.assertions ?? null,
        identities: r.identities ?? [],
        validation: r.validation ?? null,
        history: r.history ?? []
    };
}

export async function verifyFiles(items: VerifyItem[], onProgress?: (completed: number, total: number) => void): Promise<OutputRecord[]>
{
    try
    {
        await ensureWasmReady();
    }
    catch
    {
        return items.map((item) => buildFailureRecord(item, "WASM_INIT_FAILED"));
    }

    const next: OutputRecord[] = [];

    for (const item of items)
    {
        // Let the browser paint real progress before synchronous WASM work.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        try
        {
            const buf = await item.file.arrayBuffer();
            const bytes = new Uint8Array(buf);

            const r = verify_image(bytes) as unknown as VerificationResult;
            next.push(buildOutputRecord(item.path, r));
        }
        catch
        {
            next.push(buildFailureRecord(item, "UNEXPECTED_ERROR"));
        }
        onProgress?.(next.length, items.length);
    }

    return next;
}