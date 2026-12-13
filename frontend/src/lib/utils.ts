import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const MAX_CLINICAL_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB (matches backend limit)

export function validateClinicalImageFile(file: File): string | null {
  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_CLINICAL_UPLOAD_BYTES) {
    return 'Image exceeds the 10 MB upload limit. Please select a smaller file.';
  }
  const mime = (file.type || '').toLowerCase();
  if (mime.includes('svg') || /\.svg$/i.test(file.name)) {
    return 'SVG files are not supported. Please select a raster image (JPG, PNG, or WebP).';
  }
  if (mime && !mime.startsWith('image/')) {
    return 'Please select a valid clinical raster image (JPG, PNG, or WebP).';
  }
  if (!mime && !/\.(jpe?g|png|webp|bmp|tiff?)$/i.test(file.name)) {
    return 'Please select a valid clinical raster image (JPG, PNG, or WebP).';
  }
  return null;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function safeStorageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}
