import path from "node:path";
import { defineConfig } from "vitest/config";

const fromHere = (relative: string) => path.resolve(import.meta.dirname, relative);

// The checks and the result view come from verifier-core and verifier-ui, so the extension and the website always agree.
export default defineConfig({
    resolve: {
        alias: {
            app: fromHere("../verifier-ui/src/app"),
            i18n: fromHere("../verifier-ui/src/i18n"),
            copy: fromHere("../verifier-core/copy"),
            "verifier-core": fromHere("../verifier-core/pkg")
        }
    },
    build: {
        rollupOptions: {
            input: { panel: fromHere("panel.html"), background: fromHere("src/background.ts"), page_script: fromHere("src/page_script.ts") },
            // The manifest and page_access.ts refer to these files by name.
            output: { entryFileNames: "[name].js" }
        }
    },
    test: { include: ["tests/**/*.test.ts"] }
});
