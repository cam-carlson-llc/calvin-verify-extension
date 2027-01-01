#!/usr/bin/env bash
# Compares verifier-extension/dist/chrome with the same version's download from calverify.com.
# Run scripts/build.sh first.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

BUILD="verifier-extension/dist/chrome"
VERSION="$(sed -n 's/.*"version": "\(.*\)".*/\1/p' "${BUILD}/manifest.json")"
URL="https://calverify.com/calvinverify-extension-${VERSION}.zip"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "${WORK_DIR}"' EXIT

echo "Downloading ${URL}"
curl -sSf -o "${WORK_DIR}/extension.zip" "${URL}"
unzip -q "${WORK_DIR}/extension.zip" -d "${WORK_DIR}/download"

if diff -r "${WORK_DIR}/download" "${BUILD}"
then
    echo "Every file in the ${VERSION} download matches this build."
else
    echo "The ${VERSION} download and this build differ in the files listed above." >&2
    exit 1
fi
