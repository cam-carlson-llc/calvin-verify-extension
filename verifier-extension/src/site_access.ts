const BORROWED = "borrowed-sites";

/** The match pattern for a site. Patterns have no port: one covers every port of the host. */
export function sitePattern(origin: string): string
{
    const { protocol, hostname } = new URL(origin);
    return `${protocol}//${hostname}/*`;
}

export function hasAccess(origin: string): Promise<boolean>
{
    return chrome.permissions.contains({ origins: [sitePattern(origin)] });
}

/** Must be called directly from a click, or the browser refuses to ask. */
export function requestAccess(origin: string): Promise<boolean>
{
    return chrome.permissions.request({ origins: [sitePattern(origin)] });
}

/** Like `requestAccess`, for sites that are needed for one check only. */
export async function borrowAccess(origins: string[]): Promise<boolean>
{
    const patterns = [...new Set(origins.map(sitePattern))];
    const allowed = await chrome.permissions.request({ origins: patterns });
    // Written down, so that access can still be given back if the panel closes during the check.
    if (allowed) await chrome.storage.local.set({ [BORROWED]: patterns });
    return allowed;
}

async function borrowedSites(): Promise<string[]>
{
    return (await chrome.storage.local.get<Record<string, string[]>>(BORROWED))[BORROWED] ?? [];
}

export async function returnBorrowedAccess(): Promise<void>
{
    const patterns = await borrowedSites();
    if (!patterns.length) return;
    await chrome.permissions.remove({ origins: patterns });
    await chrome.storage.local.remove(BORROWED);
}

/** The match patterns of sites that stay allowed until the person removes them. */
export async function allowedSites(): Promise<string[]>
{
    const [{ origins = [] }, borrowed] = await Promise.all([chrome.permissions.getAll(), borrowedSites()]);
    return origins.filter((pattern) => !borrowed.includes(pattern)).sort();
}

export async function removeAccess(pattern: string): Promise<void>
{
    await chrome.permissions.remove({ origins: [pattern] });
}

export function onAllowedSitesChanged(listener: () => void): void
{
    chrome.permissions.onAdded.addListener(listener);
    chrome.permissions.onRemoved.addListener(listener);
    // Access is granted just before it is written down as borrowed.
    chrome.storage.local.onChanged.addListener((changes) =>
    {
        if (BORROWED in changes) listener();
    });
}
