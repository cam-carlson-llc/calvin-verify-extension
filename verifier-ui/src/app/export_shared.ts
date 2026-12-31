import type { OutputRecord } from "app/types";
import { statusBadge } from "app/strings";

export function countByStatusBadge(items: OutputRecord[]): Map<string, number>
{
    const m = new Map<string, number>();
    for (const r of items)
    {
        const key = statusBadge(r.status);
        m.set(key, (m.get(key) ?? 0) + 1);
    }
    return m;
}
