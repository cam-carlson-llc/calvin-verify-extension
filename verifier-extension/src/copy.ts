import { accessPrompt, browserName } from "this-browser";

/** Wording that only the extension needs. Results use the website's copy. */
export const copy = {
    menuItem: "Check with CalvinVerify",
    dropTitle: "Drop media here, or choose files",
    dropHint: "You can also right-click media on a page.",
    limits: "Files are checked on this device and are not uploaded. The result is about the file's signed record. It does not independently establish who created the content or whether its claims are accurate.",
    downloading: "Getting the file…",
    checking: "Checking…",
    needsAccess: (host: string) => `This file is on ${host}, which needs your permission first. ${browserName}'s prompt says "${accessPrompt}", but CalvinVerify only gets files you choose to check.`,
    picker: { prompt: "Click the image or video you want to check", exit: "Exit", exitHint: "Esc" },
    pickOnPage: "Click the image or video on the page that you want to check. Press Esc to exit.",
    offerDirectChecks: (host: string) => `Click the image or video you want on the page, or press Esc to exit. ${browserName} didn't say what you right-clicked. If you allow CalvinVerify on ${host}, it can tell by itself next time. ${browserName}'s prompt says "${accessPrompt}", but CalvinVerify only notes the media you right-click, on this device.`,
    directFromNowOn: (host: string) => `From now on, right-clicking an image on ${host} checks it directly. For this check, click the image on the page.`,
    pageBlocked: "CalvinVerify can't look for media here. Your browser protects this page, or the media is inside a frame from another site. Try saving the file and dropping it here.",
    checkingLarger: "The copy shown on the page has no signed record. Checking the larger version that the page offers…",
    largerNeedsAccess: (host: string) => `The copy shown on the page has no signed record. The page also offers a larger version on ${host}, which needs your permission first. ${browserName}'s prompt says "${accessPrompt}", but CalvinVerify only gets files you choose to check.`,
    largerFailed: "This is the copy shown on the page. The page also offers a larger version, but it couldn't be downloaded.",
    largerChecked: "The copy shown on the page has no signed record, so the larger version that the page offers was checked too. Its result is below.",
    neitherHasRecord: "Both the copy shown on the page and the larger version it offers were checked. No signed record was found in either.",
    shownCopy: (name: string) => `${name} (shown on the page)`,
    largerCopy: (name: string) => `${name} (larger version)`,
    allowSite: (host: string) => `Allow ${host}`,
    pageOnly: "This media exists only inside the page, so CalvinVerify can't get the file. If the site lets you save it, drop the saved file here.",
    notMedia: "The site sent a web page instead of the media file. Try saving the file and dropping it here.",
    downloadFailed: "The file couldn't be downloaded. Try saving it and dropping it here.",
    tooLarge: "Files over 500 MB can't be checked here. The calverify command-line tool has no size limit.",
    nothingToCheck: "Nothing here can be checked. Drop an image, video, audio file or PDF.",
    page: {
        button: "Check this page",
        hint: "Checks the images on the open page, only when you press this.",
        needsClick: `Click the CalvinVerify icon in ${browserName}'s toolbar to check this page. That click is how ${browserName} lets an extension look at it.`,
        blocked: "CalvinVerify can't look for images here. Your browser protects this page.",
        noImages: "No images big enough to check have loaded on this page. Scroll to the ones you want, then try again.",
        checking: (done: number, total: number) => `Checking images on this page: ${done} of ${total}`,
        stop: "Stop",
        stopped: "The page check was stopped.",
        checked: (count: number) => `${count === 1 ? "1 image" : `${count} images`} checked on this page.`,
        found: (count: number) => `${count === 1 ? "1 is" : `${count} are`} listed below. No signed record was found in the rest.`,
        allFound: "Results are below.",
        noneFound: "No signed record was found.",
        failed: (count: number) => `${count === 1 ? "1 image" : `${count} images`} couldn't be downloaded or checked.`,
        needsAccess: (count: number, hosts: string) => `${count === 1 ? "1 image needs" : `${count} images need`} your permission first, for ${hosts}. ${browserName}'s prompt says "${accessPrompt}", but CalvinVerify only gets this page's images, and gives the permission back after the check.`,
        allowSites: (count: number) => `Allow these ${count} sites`
    },
    noRecord: {
        title: "Why is there no record?",
        intro: "Most images on the web have none. Usually it's one of these:",
        reasons: [
            "The site removed it. Many sites drop signed records when they resize or re-save an image.",
            "There never was one. Many cameras and apps don't add signed records.",
            "This is a copy, such as a screenshot, that was saved without it."
        ],
        next: "To look further, find where the image first appeared, or ask for the original file, and drop that here. A missing record says nothing about where the image came from or whether it was edited."
    },
    save: { copy: "Copy summary", copied: "Copied", copyFailed: "Couldn't copy", report: "Save report" },
    summaryFooter: (version: string, when: string) => `Checked with CalvinVerify ${version} on ${when}. This is about the file's signed record. It does not independently establish who created the content or whether its claims are accurate.`,
    recent: {
        title: (count: number) => `Recent checks (${count})`,
        note: "Results only, without the files. They stay in this browser until you clear them.",
        clear: "Clear",
        more: (count: number) => `and ${count} more`
    },
    sites: {
        title: (count: number) => `Allowed sites (${count})`,
        note: "CalvinVerify can read these sites, so it can check files from them. A site stays allowed until you remove it.",
        remove: "Remove",
        removeSite: (site: string) => `Remove ${site}`
    }
};
