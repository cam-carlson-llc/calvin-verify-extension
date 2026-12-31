export const browserName = "Chrome";

/** What Chrome's permission prompt says, so the panel can explain it. */
export const accessPrompt = "read and change your data";

export function openPanelFromToolbar(): void
{
    // Chrome can open the panel by itself, but then the click doesn't give access to the page.
    void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    chrome.action.onClicked.addListener(({ windowId }) => openPanel(windowId));
}

export function openPanel(windowId: number): void
{
    void chrome.sidePanel.open({ windowId });
}
