// verifier-ui/src/app/batches.ts

import { type OutputRecord } from "app/types";

export type BatchSnapshot =
{
    batch_id: string;
    batch_number: number;
    created_at_utc: string;
    results: OutputRecord[];
};

export type BatchesStore =
{
    getBatches: () => BatchSnapshot[];
    getActiveBatchId: () => string | null;
    getActiveBatch: () => BatchSnapshot | null;
    getActiveResults: () => OutputRecord[];

    ensureActiveValid: () => void;

    commitBatch: (results: OutputRecord[]) => BatchSnapshot;

    setActiveBatch: (batchId: string) => void;

    getActiveIndex: () => number;
    setActiveIndex: (index: number) => void;

    getPrevBatchId: () => string | null;
    getNextBatchId: () => string | null;

    clearBatches: () => void;
};

type PersistedStateV1 =
{
    version: 1;
    batches: BatchSnapshot[];
    active_batch_id: string | null;
    next_batch_number: number;
};

const SESSION_KEY_PREFIX = "calvinverify:batches:";
// Change this with the record schema, so Alpha and Beta never read runs the other saved in a different one.
const SESSION_KEY = `${SESSION_KEY_PREFIX}v3`;

function isoUtcNow(): string
{
    return new Date().toISOString();
}

function safeParseState(raw: string): PersistedStateV1 | null
{
    try
    {
        const parsed = JSON.parse(raw) as PersistedStateV1;

        if (!parsed || parsed.version !== 1)
        {
            return null;
        }

        if (!Array.isArray(parsed.batches))
        {
            return null;
        }

        if (typeof parsed.next_batch_number !== "number")
        {
            return null;
        }

        if (
            parsed.active_batch_id !== null
            && typeof parsed.active_batch_id !== "string"
        )
        {
            return null;
        }

        return parsed;
    }
    catch
    {
        return null;
    }
}

function loadFromSession(): PersistedStateV1 | null
{
    try
    {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (!raw)
        {
            return null;
        }

        return safeParseState(raw);
    }
    catch
    {
        return null;
    }
}

function saveToSession(state: PersistedStateV1): void
{
    try
    {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    }
    catch
    {
        // ignore
    }
}

function removeFromSession(): void
{
    try
    {
        // Alpha and Beta share this tab's storage, so clear the runs saved by either version.
        for (const key of Object.keys(sessionStorage))
        {
            if (key.startsWith(SESSION_KEY_PREFIX)) sessionStorage.removeItem(key);
        }
    }
    catch
    {
        // ignore
    }
}

export function createBatchesStore(): BatchesStore
{
    let batches: BatchSnapshot[] = [];
    let activeBatchId: string | null = null;
    let nextBatchNumber = 1;

    // -------------------------------------------------------------------------
    // Bootstrap from sessionStorage (persist across refresh)
    // -------------------------------------------------------------------------

    const loaded = loadFromSession();
    if (loaded)
    {
        batches = loaded.batches;
        activeBatchId = loaded.active_batch_id;
        nextBatchNumber = loaded.next_batch_number;

        if (!Number.isFinite(nextBatchNumber) || nextBatchNumber < 1)
        {
            nextBatchNumber = 1;
        }
    }

    function setActiveIndex(index: number): void
    {
        if (batches.length === 0)
        {
            activeBatchId = null;
            persist();
            return;
        }

        const safeIndex = Math.max(0, Math.min(index, batches.length - 1));
        activeBatchId = batches[safeIndex].batch_id;
        persist();
    }

    function persist(): void
    {
        const state: PersistedStateV1 =
        {
            version: 1,
            batches,
            active_batch_id: activeBatchId,
            next_batch_number: nextBatchNumber
        };

        saveToSession(state);
    }

    function getBatches(): BatchSnapshot[]
    {
        return batches;
    }

    function getActiveBatchId(): string | null
    {
        return activeBatchId;
    }

    function getActiveBatch(): BatchSnapshot | null
    {
        if (!activeBatchId)
        {
            return null;
        }

        for (const b of batches)
        {
            if (b.batch_id === activeBatchId)
            {
                return b;
            }
        }

        return null;
    }

    function getActiveResults(): OutputRecord[]
    {
        const b = getActiveBatch();
        return b ? b.results : [];
    }

    function ensureActiveValid(): void
    {
        if (batches.length === 0)
        {
            activeBatchId = null;
            persist();
            return;
        }

        if (!activeBatchId || !batches.some((b) => b.batch_id === activeBatchId))
        {
            activeBatchId = batches[batches.length - 1].batch_id;
            persist();
        }
    }

    function commitBatch(results: OutputRecord[]): BatchSnapshot
    {
        const snap: BatchSnapshot =
        {
            batch_id: crypto.randomUUID(),
            batch_number: nextBatchNumber,
            created_at_utc: isoUtcNow(),
            results
        };

        nextBatchNumber += 1;

        batches = [...batches, snap];
        activeBatchId = snap.batch_id;

        persist();
        return snap;
    }

    function setActiveBatch(batchId: string): void
    {
        activeBatchId = batchId;
        persist();
    }

    function getActiveIndex(): number
    {
        if (!activeBatchId)
        {
            return -1;
        }
        return batches.findIndex((b) => b.batch_id === activeBatchId);
    }

    function getPrevBatchId(): string | null
    {
        const idx = getActiveIndex();
        if (idx > 0)
        {
            return batches[idx - 1].batch_id;
        }
        return null;
    }

    function getNextBatchId(): string | null
    {
        const idx = getActiveIndex();
        if (idx >= 0 && idx < batches.length - 1)
        {
            return batches[idx + 1].batch_id;
        }
        return null;
    }

    function clearBatches(): void
    {
        batches = [];
        activeBatchId = null;
        nextBatchNumber = 1;

        removeFromSession();
    }

    ensureActiveValid();

        return {
        getBatches,
        getActiveBatchId,
        getActiveBatch,
        getActiveResults,
        ensureActiveValid,
        commitBatch,
        setActiveBatch,
        getActiveIndex,
        setActiveIndex,
        getPrevBatchId,
        getNextBatchId,
        clearBatches
    };
}
