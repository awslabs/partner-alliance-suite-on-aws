  import { t } from '$lib/utils/temp-i18n';
/**
 * Utility functions for file downloads
 */

/**
 * Downloads a blob as a file
 */
export function downloadFile(blob: Blob, filename: string): void {
  // Create a temporary URL for the blob
  const url = window.URL.createObjectURL(blob);
  
  // Create a temporary anchor element
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  
  // Add to DOM, click, and remove
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  
  // Clean up the URL
  window.URL.revokeObjectURL(url);
}

/**
 * Downloads text content as a file
 */
export function downloadTextFile(content: string, filename: string, mimeType = 'text/plain'): void {
  const blob = new Blob([content], { type: mimeType });
  downloadFile(blob, filename);
}

/**
 * Downloads JSON data as a file
 */
export function downloadJsonFile(data: any, filename: string): void {
  const content = JSON.stringify(data, null, 2);
  downloadTextFile(content, filename, 'application/json');
}

/**
 * Checks if the browser supports file downloads
 */
export function supportsDownload(): boolean {
  return typeof window !== 'undefined' && 'URL' in window && 'createObjectURL' in window.URL;
}