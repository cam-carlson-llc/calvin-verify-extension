# CalvinVerify browser extension

A Chrome extension that checks the signed content record (C2PA) of images, video and audio without leaving the page. Files are checked on your device.

This repository holds the source code of each published version, so you can read what the extension does and check that the download was built from it. To install it, follow the guide at [calverify.com/extension](https://calverify.com/extension).

A result is about a file's signed record. It does not independently establish who created the content or whether its claims are accurate.

## What's here

| Folder | What it does |
| --- | --- |
| `verifier-extension/` | The extension: menu item, side panel, and the script that finds media on a page |
| `verifier-core/` | The checks, written in Rust and compiled to WebAssembly. The [command-line tool](https://github.com/cam-carlson-llc/calvin-verify-cli) uses the same code, and its repository has the tests |
| `verifier-ui/` | The parts of calverify.com that show results. Only the files the extension uses are included |

Good places to start reading:

- [`manifest.json`](verifier-extension/manifest.json) and [`browsers/chrome/manifest.json`](verifier-extension/browsers/chrome/manifest.json): the permissions the extension asks for. The build combines them
- [`src/background.ts`](verifier-extension/src/background.ts): what happens when you choose the menu item
- [`src/page_script.ts`](verifier-extension/src/page_script.ts): the code that runs inside web pages
- [`src/page_check.ts`](verifier-extension/src/page_check.ts): what **Check this page** does
- [`src/site_access.ts`](verifier-extension/src/site_access.ts): how access to a site is requested and given back
- [`src/page_access.ts`](verifier-extension/src/page_access.ts) and [`src/page_media.ts`](verifier-extension/src/page_media.ts): how that code is started, and how the chosen file is downloaded

## Check that the download matches this code

You need [Rust](https://rustup.rs), [wasm-pack](https://github.com/wasm-bindgen/wasm-pack) and Node.js 22. On Linux, run:

```sh
scripts/build.sh
scripts/compare_with_download.sh
```

The first script builds the extension into `verifier-extension/dist/chrome`. The second downloads the same version from calverify.com and compares every file inside the zip.

Compare the files, not the zip itself: a zip also stores the time it was made, so two zips of the same files differ. The match has been tested on Linux (x86-64). On other systems the compiler may produce a slightly different `.wasm` file from the same code.

To use your own build, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `verifier-extension/dist/chrome`.

## Permissions

| Permission | Why |
| --- | --- |
| `contextMenus`, `sidePanel` | The menu item and the panel |
| `storage` | Passes the clicked address to the panel, in memory only. Keeps recent checks, and the sites whose access is to be given back, on your device |
| `activeTab`, `scripting` | Finds the media on the page and reads it from the page's own site, only after you choose the menu item or click the toolbar icon |
| Access to chosen sites | Requested when media is on another site that blocks other origins, or to note right-clicks on a site from the start. Chrome names the sites and you can refuse. Access that **Check this page** asked for is given back when the check ends |

## Privacy

- The extension downloads the file you chose from the site that holds it, without cookies, and checks it on your device.
- It sends nothing to calverify.com and counts nothing.
- It keeps your last 20 results on your device, without the files, until you clear them. Checks in Incognito windows are not kept.
- On a page, nothing runs until you choose the menu item or **Check this page**, except on sites you allowed one at a time. The script then keeps the address of the media you last right-clicked, in the page's memory. It looks at a page's other images only when you choose **Check this page**.

## Contributing

We don't accept outside pull requests, but bug reports and questions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md) for security problems.

## License

[MIT](LICENSE)
