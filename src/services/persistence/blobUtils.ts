/**
 * Polyfill Blob.prototype.arrayBuffer if missing (e.g. in some jsdom environments)
 */
if (typeof Blob !== 'undefined' && typeof Blob.prototype.arrayBuffer !== 'function') {
  Blob.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(this);
    });
  };
}

/**
 * Converts a data URL (e.g. data:image/png;base64,...) to a binary Blob.
 * Surfaces an error immediately if the input is malformed, never substituting an empty Blob.
 */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    throw new Error('Invalid image data URL format: must begin with data: scheme.');
  }

  const parts = dataUrl.split(',');
  if (parts.length !== 2) {
    throw new Error('Invalid image data URL format: missing data comma separator.');
  }

  const mimeMatch = parts[0].match(/^data:(.*?);base64$/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';

  try {
    const binaryStr = atob(parts[1]);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch (err: any) {
    throw new Error(`Failed to decode base64 data URL: ${err?.message || err}`);
  }
}

/**
 * Converts a binary Blob to a base64 Data URL for JSON exports.
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Computes SHA-256 hash of a Blob or string using Web Crypto API.
 * Strictly fails closed by throwing an error if the Web Crypto API is unavailable.
 */
export async function computeContentHash(content: Blob | string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API unavailable: Cannot compute cryptographic content hash.');
  }

  let buffer: ArrayBuffer;
  if (typeof content === 'string') {
    buffer = new TextEncoder().encode(content).buffer as ArrayBuffer;
  } else if (typeof content.arrayBuffer === 'function') {
    buffer = await content.arrayBuffer();
  } else {
    buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(content);
    });
  }

  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
