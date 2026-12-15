export type ScanResult = { type: "url"; url: string } | { type: "vcard"; name: string; content: string };

export function parseQrPayload(raw: string): ScanResult {
  const value = raw.trim();
  if (value.length > 16000) throw new Error("This QR code contains too much data.");
  if (/^BEGIN:VCARD\r?\n/i.test(value) && /\r?\nEND:VCARD$/i.test(value)) {
    const unfolded = value.replace(/\r?\n[ \t]/g, "");
    const name = unfolded.match(/^FN(?:;[^:\r\n]*)?:(.*)$/im)?.[1]?.replace(/\\[nN]/g, " ").replace(/\\([,;\\])/g, "$1").trim();
    return { type: "vcard", name: name || "New contact", content: value + "\r\n" };
  }
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) return { type: "url", url: url.href };
  } catch { /* Unsupported QR content. */ }
  throw new Error("This QR isn’t a contact card or website link. Try a Warmmap QR code.");
}
