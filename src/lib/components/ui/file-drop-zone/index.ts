import FileDropZone from './FileDropZone.svelte';
import type { FileRejectedReason, FileDropZoneProps } from './FileDropZone.svelte';

// utilities for limiting accepted files
export const ACCEPT_IMAGE = 'image/*';
export const ACCEPT_VIDEO = 'video/*';
export const ACCEPT_AUDIO = 'audio/*';

export { FileDropZone, type FileRejectedReason, type FileDropZoneProps };

export { BYTE, KILOBYTE, MEGABYTE, GIGABYTE, displaySize } from './file-size';
