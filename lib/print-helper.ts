/**
 * Iframe-safe printing utility.
 * Uses a hidden temporary iframe instead of window.open() so printing works cleanly
 * inside sandboxed preview iframes as well as standard desktop browsers.
 */
export function printHtmlDocument(htmlContent: string) {
  if (typeof document === "undefined") return;

  const existingFrame = document.getElementById("mainetti-print-iframe");
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "mainetti-print-iframe";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";

  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  doc.open();
  doc.write(htmlContent);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    }
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  };

  if (iframe.contentWindow) {
    // Allow images (e.g., base64 digital signature PNG) to finish decoding before printing
    setTimeout(triggerPrint, 250);
  } else {
    triggerPrint();
  }
}
