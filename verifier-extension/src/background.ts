import { copy } from "./copy";
import { requestCheck } from "./pending_check";

const MENU_ID = "check-media";

chrome.runtime.onInstalled.addListener(async () =>
{
    // An update keeps the previous version's menu, so replace it.
    await chrome.contextMenus.removeAll();
    // Pages often cover images with links or empty layers, so the item is offered there too.
    chrome.contextMenus.create({ id: MENU_ID, title: copy.menuItem, contexts: ["image", "video", "audio", "link", "page"] });
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener((info, tab) =>
{
    if (info.menuItemId !== MENU_ID || tab?.id === undefined) return;

    // Chrome only opens the panel while handling the click, so this can't wait for the storage write.
    void chrome.sidePanel.open({ windowId: tab.windowId });
    void requestCheck(tab.windowId, { srcUrl: info.srcUrl, linkUrl: info.linkUrl, tabId: tab.id, frameId: info.frameId ?? 0 });
});
