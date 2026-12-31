const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "tif", "tiff", "heic", "heif", "avif"];
const OTHER_EXTENSIONS = ["mp4", "m4v", "mov", "m4a", "wav", "pdf"];

export const SUPPORTED_EXTENSIONS = [...IMAGE_EXTENSIONS, ...OTHER_EXTENSIONS];

/**
 * The page reads a whole file into memory to check it, and browsers fail unpredictably on very
 * large ones. The command-line tool has no such limit.
 */
export const MAX_FILE_BYTES = 500 * 1024 * 1024;

function hasExtension(name: string, extensions: string[]): boolean
{
    return extensions.includes(name.split(".").pop()!.toLowerCase());
}

export function isSupportedFileName(name: string): boolean
{
    return hasExtension(name, SUPPORTED_EXTENSIONS);
}

/** Only images get a thumbnail. */
export function isImageFileName(name: string): boolean
{
    return hasExtension(name, IMAGE_EXTENSIONS);
}
