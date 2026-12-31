// src/i18n/en.ts

// Wording shared with the CLI (statuses, reasons, validation and history context).
// A relative path, because vite.config.ts also loads this file and has no aliases.
import shared from "../../../verifier-core/copy/en.json";

export const en =
{
    app:
    {
        title: "CalvinVerify",
        disclaimer:
            "Look for a supported signed content record and check its connection to your file. Files are processed on this device.",
        verifyHeading: "Look closer. Follow the record.",
        loadingVerifier: "Loading verifier…",
        startupFailed: "The verifier could not load.",
        reloadVerifier: "Reload verifier",
        howItWorks: "How this check works",
        howItWorksFirst: "CalvinVerify looks for a supported signed record inside the file and checks its connection to the content.",
        howItWorksSecond: "The result is about the file's signed record. It does not independently establish who created the content or whether its claims are accurate.",
        howItWorksThird: "Files are checked on this device and are not uploaded. Results are retained in this browser tab’s session."
    },

    experience:
    {
        eyebrow: "MEDIA PROVENANCE, MADE READABLE",
        learnLink: "Understand content provenance",
        workspaceEyebrow: "CALVINVERIFY / INSPECTION",
        intro: "A file is only part of the story. Inspect its signed record, follow its sources, and understand what the evidence actually establishes.",
        local: "Local analysis · Your files stay on this device",
        uploadEyebrow: "START WITH A FILE",
        uploadTitle: "Bring a file. Find its record.",
        uploadNote: "Images, video, audio & PDFs · No account required",
        principleTitle: "Evidence, with its limits in view.",
        principleOne: "Check the connection",
        principleOneBody: "Does the signed record still match the file you have?",
        principleTwo: "Explore the provenance",
        principleTwoBody: "Inspect recorded tools, actions, sources, and signing credentials.",
        principleThree: "Keep the distinction",
        principleThreeBody: "A signed record shows what the signer reported, not whether it is accurate. A missing record says nothing about the content.",
        workspaceTitle: "Your verification workspace",
        workspaceSub: "Select a file. Follow the evidence.",
        files: "Files in this view",
        fileHint: "Use ↑ and ↓ to inspect another file.",
        selected: (index: number, count: number) => `FILE ${index} OF ${count}`,
        evidence: "Evidence",
        previewUnavailable: "No local preview",
        emptyTitle: "Nothing in this view",
        emptyBody: "Select All above to return to your results."
    },

    navigation:
    {
        home: "CalvinVerify home",
        main: "Main navigation",
        verify: "Verify",
        howItWorks: "How it works",
        faq: "FAQ",
        cli: "CLI",
        extension: "Extension",
        skip: "Skip to verifier"
    },

    footer:
    {
        about: "About this service",
        privacy: "Privacy policy",
        verificationPolicy: "Verification policy",
        reportedRegions: "About reported regions",
        releases: "Releases",
        contact: "Contact"
    },

    display:
    {
        settings: "Display settings",
        close: "Close display settings",
        appearance: "Appearance",
        light: "Light",
        dark: "Dark",
        textSize: "Text size",
        textSizeValue: (size: number) => `${size} of 5`,
        language: "Language",
        english: "English",
        spanishPending: "Spanish (translation pending)",
        spanishUnavailable: "Spanish translations are not available yet. English is shown.",
        menuLabel: "Display",
        preview: "Text size preview",
        scaleLabels: ["Default", "Large", "Larger", "Extra large", "Largest"]
    },

    release:
    {
        about: (label: string) => `About the ${label} version`,
        newIn: (label: string) => `New in ${label}`,
        noChanges: "No notable differences right now.",
        switchTo: (label: string, version: string) => `Switch to ${label} (${version})`
    },

    labels:
    {
        reason: "Reason:",
        media: "Media:",
        bytes: "Bytes:",
        manifest: "Manifest:",
        present: "present",
        absent: "absent",
        total: "Total:"
    },

    controls:
    {
        resultsHeading: "Results",
        closePanel: "Close panel",
        previousRun: "Previous run",
        nextRun: "Next run",
        previewSnapshot: "This preview is a snapshot. Copy and download use this exact report.",
        copied: "Copied",
        previewCopyFailed: "Could not copy. Try downloading the report instead.",
        resultsView: "Results view",
        cardsView: "Inspect",
        listView: "Compare",
        fileColumn: "File",
        statusColumn: "Status",
        mediaColumn: "Type",
        sizeColumn: "Bytes",
        detailsColumn: "Details",
        resultDetails: (path: string) => `Details for ${path}`,
        selectRun: "Select run",
        noVisibleResults: "No results match the current filters.",
        chooseFiles: "Choose files",
        chooseFilesCount: (n: number) => `Choose files (${n} staged)`,
        runVerification: "Run verification",
        verificationProgress: (completed: number, total: number) => `${completed} of ${total} files processed locally`,
        verificationRunning: (count: number) => `Verifying ${count} file${count === 1 ? "" : "s"}...`,
        verificationComplete: (count: number) => `Checked ${count} file${count === 1 ? "" : "s"}.`,
        verificationFailed: "Verification could not be completed. Your staged files are still available to try again.",
        skippedUnsupported: (names: string) => `Not added: ${names}. JPEG, PNG, WebP, GIF, TIFF, HEIC, AVIF, MP4, MOV, M4A, WAV, and PDF files can be checked.`,
        skippedDuplicate: (names: string) => `Already added: ${names}.`,
        skippedLimit: (names: string) => `Not added: ${names}. The browser can check files up to 500 MB. The command-line tool has no limit.`,
        skippedMore: (count: number) => `and ${count} more`,
        dismissNotice: "Dismiss",
        trySamples: "No images handy? Explore seven examples (12 MB)",
        tryRegions: "Explore the tiger’s recorded regions",
        regionDemoNote: "Demonstration only: this tiger photo has three separate regions and three linked synthetic workflow records. Actions and dates are simulated, not reported by the photographer. Test signatures do not establish photographer identity. Photo: Bernard Landgraf; CC BY-SA 3.0.",
        samplesLoading: "Loading sample images…",
        samplesFailed: "The sample images couldn't be loaded. Reload the page and try again.",
        samplesNote: "Explore three separate regions on the tiger, flower, and fictional boy made with an AI tool. Each has a three-step synthetic history; the cat also has linked records. Compare intact, changed, damaged, and unsigned files. Demo actions and dates are simulated, not photographer-supplied history. Test signer recognition is not established.",
        addFilesAria: "Expand or collapse add-files panel",
        showingRunStatuses: "Run status summary",
        noMatches: "No matches",
        showing: "Showing",
        none: "none",
        runLabel: (number: number) => `Run ${number}`,
        runCount: (current: number, total: number) => `Run ${current} of ${total}`,
        filesChecked: (count: number) => `${count} file${count === 1 ? "" : "s"} checked`,
        fileCount: (count: number) => `${count} file${count === 1 ? "" : "s"}`,
        visibleCount: (count: number) => `Visible ${count}`,
        remove: "Remove",
        removeFile: (name: string) => `Remove ${name} from staged files`,
        unknownPath: "(unknown path)",
        copyJson: "Copy JSON",
        rawRecordHeading: "Result record",
        rawCopyFailed: "Copy failed",
        clear: "Clear",
        copy: "Copy",
        download: "Download",
        fileName: "File name",
        rawJson: "Raw JSON",
        checkDetails: "Check details",
        recordDetails: "Record details",

        formatJsonPretty: "JSON",
        formatJsonCompact: "JSON (compact)",
        formatJsonl: "JSON Lines",
        formatCsv: "CSV",
        formatHtml: "HTML report",
        formatMd: "Markdown",
        formatHuman: "Plain text",

        export: "Export",
        exportTitle: "Export results",
        exportSubtitle: "Choose a format. The preview shows what you'll copy or download.",
        exportFormats: "Export format",
        exportGroups: { report: "Share a report", data: "Use the data", text: "Plain text" },
        formatHints: {
            HTML: "A readable page that prints well",
            MD: "For docs, tickets, and wikis",
            JSON_PRETTY: "Every result field, indented",
            JSON_COMPACT: "Every result field, on one line",
            JSONL: "One result per line, for scripts",
            CSV: "A summary table for spreadsheets",
            HUMAN: "One line per file, for messages"
        },
        previewViews: { PAGE: "Preview", TREE: "Tree", TABLE: "Table", SOURCE: "Exact text" },
        exportScope: (count: number) => `${count} result${count === 1 ? "" : "s"} · current filters and order`,
        savesAs: (filename: string) => `Saves as ${filename}`,
        jsonTextExpanded: "Stored as JSON text, shown expanded",

        sortLabel: "Sort",
        sortDefault: "Default",
        sortPathAsc: "Path (A → Z)",
        sortPathDesc: "Path (Z → A)",
        sortBytesAsc: "Bytes (low → high)",
        sortBytesDesc: "Bytes (high → low)",


        fileTray: "File tray",
        stagedFiles: "Staged files",
        addMoreFiles: "Add more files",
        collapse: "Collapse",

        traySub: "Drop supported files anytime, or add more files",
        trayFooter: "Drag files, or click, here to add more",

        dropFilesToAdd: "Add images, video, audio, or PDFs",
        jpegOrPng: "JPEG, PNG, WebP, GIF, TIFF, HEIC, AVIF, MP4, MOV, M4A, WAV, or PDF",
        clickAnywhereToAdd: "Or click anywhere in this area",

        clearRuns: "Clear runs",

        runHistory: "Run history",

        resultsRegion: "Results",

        inputSection: "Input",
        resultsSection: "Results and exports",

        fileControls: "File controls",

        stagedFilesAria: "Staged files",

        runNavigation: "Run navigation",

        resultsTools: "Results tools",
        sortResults: "Sort results",
        runs: "Runs",
    },

    aria:
    {
        fileTray: "File tray. Click to expand or collapse.",
        stagedFiles: "Staged files",
        results: "Results",
        previewView: "Preview view",
        previewMode: "Preview mode",
        runNavigation: "Run navigation",
        runHistory: "Run history",
        clearRunHistory: "Clear run history",
        closePreview: "Close preview",
        exportFormat: "Export format",
        settingsPanel: "Display and accessibility settings"
    },

    titles:
    {
        runHistory: "Run history",
        clearRunHistory: "Clear run history",
        exportPreview: "Export preview"
    },

    placeholders:
    {
        downloadName: "results_YYYYMMDD"
    },

    sections:
    {
        stagedFiles: "Staged files"
    },

    status: {
        VERIFIED_INTACT: { ...shared.status.VERIFIED_INTACT, iconAlt: "Cryptographic binding validated" },
        TAMPERED: { ...shared.status.TAMPERED, iconAlt: "Cryptographic binding failed" },
        UNSIGNED: { ...shared.status.UNSIGNED, iconAlt: "" },
        UNVERIFIABLE: { ...shared.status.UNVERIFIABLE, iconAlt: "Cryptographic binding not established" },
        UNSUPPORTED: { ...shared.status.UNSUPPORTED, iconAlt: "Cryptographic binding not established" }
    },

    errors:
    {   
        wasmInitFailedSummary: "The checker couldn't start, so no files were checked.",
        clipboard: "Clipboard operation failed."
    },

    inspection:
    {
        ...shared.inspection,
        scope: "These notes are about the signed record, not whether the content or its claims are accurate.",
        technicalReference: "Technical reference",
        noLocation: "No part of the record was named for this note.",
        suppliedNotes: "Reported notes",
        credentialNote: "There's a note about the signer for this record.",
        signatureNote: "There's a problem with this record's signature.",
        timestampNote: "There's a note about this record's time stamp.",
        sourceNotes: (count: number) => `${count} additional reported note${count === 1 ? "" : "s"} relate to this record.`
    },

    resultContext: shared.resultContext,

    certificates: shared.certificates,

    identity: shared.identity,

    history:
    {
        ...shared.history,
        viewManifest: "View manifest", downloadManifest: "Download manifest",
        manifestReport: "Manifest report (JSON)",
        manifestNote: "The full record this tool read from the file, including check results. It's a readable copy, not the file's original data.",
        validationFindings: "Validation findings",
        earlierPage: "Next records", laterPage: "Previous records",
        page: (first: number, last: number, total: number) => `Records ${first}–${last} of ${total}`,
        exportLimit: (total: number) => `Showing the first 3 of ${total} reported records. The raw report contains the remaining records.`,
        glossary: "Provenance terms",
        explorer: "Explore the provenance",
        connections: "Recorded connections",
        connectionsNote: "Lines show explicit references recorded in the manifest. They do not indicate that a link passed verification. Select a linked record to inspect it.",
        referencedBy: "Referenced by",
        previousReference: "References an earlier version",
        sourceReference: "References a source asset",
        otherReference: "References a record",
        selectedReference: "Selected record",
        singleRecordNote: "One record is available. No earlier or source records are available in this history.",
        currentChecks: "This file’s check results are summarized above.",
        explorerNote: "Select a record to inspect its claims and checks. Records follow references in the file, not a timeline; the list does not establish direct links between adjacent records.",
        recordCount: (count: number) => `${count} referenced record${count === 1 ? "" : "s"}`,
        selectedRecord: (index: number, count: number) => `Inspecting record ${index} of ${count}`,
        keyboardHint: "Use ↑ and ↓ to move between records.",
        recordChecks: "Checks for this record",
        recordCheckNote: "Only checks explicitly reported for this record appear here. A missing result is not a pass or a failure.",
        missingRecordNote: "This record is referenced, but its contents are not available in the report. Its claims and checks cannot be inspected here.",
        reportedActionsNote: "Actions appear in reported order. They are recorded claims, not independently observed events.",
        failureLocationNote: "A failed check does not identify who changed the file or when a change occurred.",
        checksFailed: "Integrity check failed",
        checksMixed: "Mixed integrity findings",
        checksPassed: "Binding and signature passed",
        checksPartial: "Partial check evidence",
        checksUnknown: "Checks not reported"
    },

    detail:
    {
        tabs: "Result details",
        noteCount: (count: number) => `${count} note${count === 1 ? "" : "s"}`,
        otherNotes: "Other notes",
        regionsRow: (count: number) => `${count} region${count === 1 ? "" : "s"} reported by the signer`,
        regionsRowNote: "Signer-reported areas, not detected changes",
        historyRow: (count: number) => `${count} linked records`,
        historyRowNote: "Records referenced by this file's record",
        fullRecord: "Full record",
        signer: "Signer & identity",
        history: "History",
        technical: "File & raw data",
        noNotes: "No problems or notes were reported for this file.",
        noSigner: "This file has no signer or identity details.",
        showMoreActions: (count: number) => `Show ${count} more action${count === 1 ? "" : "s"}`,
        showFewer: "Show fewer",
        reportedTimes: (count: number) => `Reported ${count} times`,
        appliesTo: (records: string) => `Applies to: ${records}`
    },

    // Counts at the top of a result. Regions are the signer's report, never something this tool found.
    highlights:
    {
        regions: (count: number) => `reported region${count === 1 ? "" : "s"}`,
        records: (count: number) => `linked record${count === 1 ? "" : "s"}`
    },

    // One line on the card face: who signed, and what failed. Facts from the report only.
    glance:
    {
        signedBy: (name: string) => `Signed by ${name}`,
        recognized: "a signer this tool recognizes",
        notRecognized: "recognition not established by the verifier",
        didNotPass: (checks: string) => `Did not pass: ${checks}`
    },

    // Next steps after a result. Keep the limits; never imply fakery or intent.
    guidance:
    {
        heading: "What you can do",
        VERIFIED_INTACT: "Look at who signed it and whether you know that source. The record says what the signer claimed; check other reporting before you rely on it.",
        TAMPERED: "Try to find the original from its source. Resizing or re-saving a copy can make this check fail.",
        UNSIGNED: "A file may have no supported signed record, or the record may have been removed. Look for the original source and other evidence.",
        UNVERIFIABLE: "Try the original file if you can get it. A damaged or partly downloaded file can stop the check.",
        UNSUPPORTED: "JPEG, PNG, WebP, GIF, TIFF, HEIC, AVIF, MP4, MOV, M4A, WAV, and PDF files can be checked here. Converting a file usually removes its signed record, so look for the original in one of those formats."
    },

    statusStrip:
    {
        label: "Results by outcome",
        all: "All",
        hint: "Select an outcome to show only those results. Select it again to show all."
    },

    glossary:
    {
        provenance: { label: "provenance", definition: "Information about where a file came from and how it changed. It can be incomplete, and it doesn't show whether what the content claims is accurate." },
        manifest: { label: "manifest", definition: "A signed record attached to content. It may include a signing credential, reported tools, actions, and sources; those details can be incomplete." },
        signer: { label: "signer", definition: "The person, company, device, or app that signed the record. It isn't necessarily who created the content." },
        credential: { label: "Content Credential", definition: "A common name for signed records attached to images and other media. It doesn't show whether the content is accurate." },
        ingredient: { label: "ingredient", definition: "Another file used to make this one, like an original photo before editing. Its record may not be included." },
        composite: { label: "composite", definition: "An image made by combining several files, like adding a logo. That's a common way to make an image." },
        binding: { label: "cryptographic binding", definition: "A cryptographic connection between the record and the covered parts of the file. A mismatch means the checked content does not match the signed record; it does not establish why." },
        assertion: { label: "assertion", definition: "A single statement inside the record, such as an edit that was made. A signature shows the statement hasn't changed, not that it is accurate." },
        signature: { label: "valid signature", definition: "Shows that the record hasn't changed since it was signed. It doesn't show who created the content or whether it is accurate." },
        tampered: { label: "tampered", definition: "The code used for \"Validation failed\" in exported data. It means the check didn't pass. It doesn't say what changed or why." },
        validated: { label: "Integrity validated", definition: "The signed record passed the integrity check for this file. It doesn't show whether the content is accurate." },
        absent: { label: "No provenance found", definition: "No supported signed record was found in this file. That says nothing about the content or its source." },
        unchecked: { label: "Could not verify", definition: "The check couldn't be finished, for example because the record couldn't be read. It says nothing about the content itself." },
        unsupported: { label: "Unsupported", definition: "This file type can't be checked. JPEG, PNG, WebP, GIF, TIFF, HEIC, AVIF, MP4, MOV, M4A, WAV, and PDF files are supported, so nothing inside it was looked at." },
        reported: { label: "Unconfirmed history", definition: "The check didn't pass, so this history isn't confirmed. It shows what the file says happened. The order shown doesn't prove when things happened." },
        trustList: { label: "trust list", definition: "A set of certificates used to decide which signing credentials a verifier accepts. CalvinVerify does not load a separate signer trust list; its results are not endorsements of people or content." },
        signingCredential: { label: "signing credential", definition: "The digital certificate used to sign the record, like an ID card for the signer. Its name might be a company, app, or device, not the content's creator." },
        issuer: { label: "certificate issuer", definition: "The organization that issued the signer's certificate. It isn't the signer, and it isn't the person who created the content." },
        timestamp: { label: "recognized timestamp", definition: "A time stamp from an outside time service this tool recognizes. It shows when the record was signed, not when the photo was taken." },
        timestampCheck: { label: "timestamp check", definition: "Checks that the record's time stamp is valid. Whether the time service is recognized is a separate result. It doesn't show when the photo was taken." },
        signingTime: { label: "signing time", definition: "The time the record says it was signed. It may not be verified, and it isn't when the photo was taken." },
        validity: { label: "certificate validity period", definition: "The dates a certificate is meant to be used between. What matters is whether it was valid when the record was signed, not today." },
        revocation: { label: "revocation", definition: "When an issuer cancels a certificate before its end date. If this check wasn't done, that's not the same as passing it." },
        redaction: { label: "redaction", definition: "Information deliberately removed from a record, often for privacy. It doesn't mean the image was changed." },
        hardBinding: { label: "hard binding", definition: "A cryptographic connection to the covered parts of a file. A match means those parts agree with the signed record; it doesn't show whether the record's claims are accurate." },
        softBinding: { label: "soft binding", definition: "A watermark or fingerprint used to find a related record elsewhere. CalvinVerify doesn't search for records online." },
        wellFormed: { label: "well-formed record", definition: "A record put together the way the C2PA standard requires. That alone doesn't mean the signature is valid or the content is accurate." },
        notReported: { label: "not reported", definition: "The check didn't give a result for this item. It's not a pass and not a fail." }
    },

    reasons: shared.reasons

} as const;
