#!/usr/bin/env bash
# Builds the extension into verifier-extension/dist/chrome.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Compiler messages contain the path of the Rust package cache. Releases are built on a
# GitHub runner, so use the runner's path to get the same bytes on any computer.
CARGO_DIR="${CARGO_HOME:-${HOME}/.cargo}"
export RUSTFLAGS="--remap-path-prefix=${CARGO_DIR}=/home/runner/.cargo"

wasm-pack build verifier-core --target web --out-dir pkg --no-opt --locked
npm --prefix verifier-ui ci
npm --prefix verifier-extension ci
npm --prefix verifier-extension run build
