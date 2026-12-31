# Security policy

The CalvinVerify extension is used to make decisions about media integrity and can be given access to websites, so we take reports about it seriously.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report them privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. You'll get an acknowledgement within 5 business days.

Useful things to include:

- the extension version from `chrome://extensions`, and your Chrome version
- a page, sample file or steps that reproduce the problem
- what you expected to happen

Examples of what counts: a file reported as intact when its C2PA record does not match it, a web page that can make the extension run code or read data from another site, or the extension reading or sending anything the README says it doesn't.

## Supported versions

Only the latest release receives fixes.
