import { readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const fromHere = (relative: string) => path.resolve(import.meta.dirname, relative);
const readJson = (relative: string) => JSON.parse(readFileSync(fromHere(relative), "utf8"));

/** The shared manifest plus the browser's own keys and permissions. */
function manifest(browser: string): Plugin
{
    return {
        name: "manifest",
        generateBundle()
        {
            const shared = readJson("manifest.json");
            const own = readJson(`browsers/${browser}/manifest.json`);
            const merged = { ...shared, ...own, permissions: [...shared.permissions, ...own.permissions] };
            this.emitFile({ type: "asset", fileName: "manifest.json", source: JSON.stringify(merged, null, 4) + "\n" });
        }
    };
}

// The checks and the result view come from verifier-core and verifier-ui, so the extension and the website always agree.
export default defineConfig(({ mode }) =>
{
    // The mode names the browser to build for. Unit tests use Chrome's files.
    const browser = mode === "test" ? "chrome" : mode;
    return {
        plugins: [manifest(browser)],
        resolve: {
            alias: {
                "this-browser": fromHere(`browsers/${browser}/browser.ts`),
                app: fromHere("../verifier-ui/src/app"),
                i18n: fromHere("../verifier-ui/src/i18n"),
                copy: fromHere("../verifier-core/copy"),
                "verifier-core": fromHere("../verifier-core/pkg")
            }
        },
        build: {
            outDir: `dist/${browser}`,
            rollupOptions: {
                input: { panel: fromHere("panel.html"), background: fromHere("src/background.ts"), page_script: fromHere("src/page_script.ts") },
                // The manifest and page_access.ts refer to these files by name.
                output: { entryFileNames: "[name].js" }
            }
        },
        test: { include: ["tests/**/*.test.ts"] }
    };
});
