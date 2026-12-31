// src/i18n/index.ts

import { en } from "./en";
import { es, esTranslationsAvailable } from "./es";

export type Locale = "en" | "es";

const DICTS =
{
    en,
    es
} as const;

export type Dict = typeof DICTS.en;

let currentLocale: Locale = "en";

try
{
    const stored = localStorage.getItem("calvinverify:locale");
    if (stored === "en" || stored === "es")
    {
        currentLocale = stored;
    }
}
catch
{
    // Storage may be unavailable in private browsing contexts.
}

export function getLocale(): Locale
{
    return currentLocale;
}

export function dict(): Dict
{
    return DICTS[currentLocale];
}

export function contentLanguage(): "en" | "es"
{
    return currentLocale === "es" && esTranslationsAvailable ? "es" : "en";
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function onLocaleChange(fn: Listener): () => void
{
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function setLocale(locale: Locale): void
{
    if (locale === currentLocale)
    {
        return;
    }

    currentLocale = locale;

    try
    {
        localStorage.setItem("calvinverify:locale", locale);
    }
    catch
    {
        // Keep the selection for this session if storage is unavailable.
    }

    for (const fn of listeners)
    {
        fn();
    }
}

