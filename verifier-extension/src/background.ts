import { openPanel, openPanelFromToolbar } from "this-browser";
import { copy } from "./copy";
import { stopWatchingRemovedSites } from "./page_access";
import { requestCheck } from "./pending_check";

const MENU_ID = "check-media";

openPanelFromToolbar();

chrome.runtime.onInstalled.addListener(async () =>
{
    // An update keeps the previous version's menu, so replace it.
    await chrome.contextMenus.removeAll();
    // Pages often cover images with links or empty layers, so the item is offered there too.
    chrome.contextMenus.create({ id: MENU_ID, title: copy.menuItem, contexts: ["image", "video", "audio", "link", "page"] });
});

chrome.contextMenus.onClicked.addListener((info, tab) =>
{
    if (info.menuItemId !== MENU_ID || tab?.id === undefined) return;

    // Browsers only open the panel while handling the click, so this can't wait for the storage write.
    openPanel(tab.windowId);
    void requestCheck(tab.windowId, { srcUrl: info.srcUrl, linkUrl: info.linkUrl, tabId: tab.id, frameId: info.frameId ?? 0 });
});

// Here rather than in the panel, because sites can also be removed in the browser's settings.
chrome.permissions.onRemoved.addListener(() => void stopWatchingRemovedSites());
