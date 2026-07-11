// Shared by every page that generates a downloadable standalone HTML
// document (Eligibility's Export, Hall Ticket, Marks Memo, D-Form, etc.) —
// port of the repeated Blob/object-URL/anchor-click pattern from the old
// app's download* functions.
export function downloadHtmlDocument(filename, htmlContent) {
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
