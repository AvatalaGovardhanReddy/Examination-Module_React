// Modern browsers (Chrome in particular) block window.open() from
// navigating a new tab directly to a data: URL as a top-level navigation —
// a phishing-prevention restriction — even though the exact same data: URL
// works fine as an <img src>, <iframe>, or download link. Converting it to
// a blob: URL first (same bytes, different scheme) avoids the data: URL
// restriction, but window.open() itself is still unreliable for
// script-triggered popups (some browsers silently drop it if there's any
// microtask between the click and the open() call, which React's event
// handling can introduce). A programmatically-clicked <a target="_blank">
// is the technique every "download a client-generated file" library uses
// instead, since browsers treat it as real anchor navigation rather than a
// popup — reliable everywhere, including through React's synthetic events.
export function openDataUrlInNewTab(dataUrl) {
  const [meta, base64] = dataUrl.split(',');
  const mimeMatch = /data:(.*?);base64/.exec(meta);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.target = '_blank';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}
