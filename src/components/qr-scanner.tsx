"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, Check, ExternalLink, LoaderCircle, ScanLine, Upload, X } from "lucide-react";
import { parseQrPayload, type ScanResult } from "@/lib/scan";
import { SaveConnection } from "./save-connection";
import { useNetwork } from "./network-provider";
import { eventInviteToken } from "@/lib/event-invite";
import { unwrapContactQr } from "@/lib/qr";
import { EventJoin } from "./event-join";
import { sampleScanProfile } from "@/lib/demo-cards";
import { toVCard } from "@/lib/contact";

export function QrScanner({ resumePending = false }: { resumePending?: boolean }) {
  const [open, setOpen] = useState(false);
  const [initialPayload, setInitialPayload] = useState("");
  const { demo } = useNetwork();
  useEffect(() => { if (!resumePending || demo) return; const pending = sessionStorage.getItem("warmmap-pending-scan"); if (pending) { setInitialPayload(pending); setOpen(true); } }, [demo, resumePending]);
  return <><button className="scan-trigger outline" onClick={() => { setInitialPayload(""); setOpen(true); }}><ScanLine size={16} />Scan QR</button>{open && <ScannerDialog initialPayload={initialPayload} onClose={() => { sessionStorage.removeItem("warmmap-pending-scan"); setOpen(false); }} />}</>;
}

function ScannerDialog({ onClose, initialPayload }: { onClose: () => void; initialPayload: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const frame = useRef(0);
  const generation = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [payload, setPayload] = useState("");
  const [reviewPending, setReviewPending] = useState(Boolean(initialPayload));
  const { activeEvent, demo } = useNetwork();
  const [demoLink, setDemoLink] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  function stopCamera() {
    generation.current++;
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }
  useEffect(() => {
    dialog.current?.showModal();
    if (initialPayload) accept(initialPayload);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { stopCamera(); document.body.style.overflow = overflow; };
  }, []);

  function accept(data: string) {
    stopCamera(); setCamera(false); setBusy(false);
    try {
      const url = /^https?:/i.test(data.trim()) ? new URL(data) : null;
      const isDemoLink = Boolean(url && url.origin === window.location.origin && /^\/demo\/(?:collect$|(?:card|event)\/[a-f0-9-]{36}$)/i.test(url.pathname));
      setDemoLink(isDemoLink);
      if (!isDemoLink) data = unwrapContactQr(data, window.location.origin);
      const parsed = parseQrPayload(data); setInviteToken(parsed.type === "url" ? eventInviteToken(parsed.url, window.location.origin) : null); setResult(parsed); setPayload(data); setError(""); } catch (err) { setError((err as Error).message); }
  }

  async function startCamera() {
    setReviewPending(false);
    stopCamera(); setResult(null); setError(""); setBusy(true); setCamera(false);
    const run = generation.current;
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error("Camera scanning needs HTTPS or localhost. You can upload a QR image below.");
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      if (run !== generation.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const element = video.current;
      if (!element) { stopCamera(); return; }
      element.srcObject = media;
      await element.play();
      const { default: jsQR } = await import("jsqr");
      if (run !== generation.current) return;
      setCamera(true); setBusy(false);
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("This browser couldn’t start the scanner. Try uploading a QR image.");
      let lastScan = 0;
      function scan(time: number) {
        if (run !== generation.current) return;
        if (time - lastScan > 250 && element!.readyState >= 2 && element!.videoWidth) {
          lastScan = time;
          const scale = Math.min(1, 960 / element!.videoWidth);
          canvas.width = Math.round(element!.videoWidth * scale); canvas.height = Math.round(element!.videoHeight * scale);
          context!.drawImage(element!, 0, 0, canvas.width, canvas.height);
          const pixels = context!.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(pixels.data, pixels.width, pixels.height);
          if (code) { accept(code.data); return; }
        }
        frame.current = requestAnimationFrame(scan);
      }
      frame.current = requestAnimationFrame(scan);
    } catch (err) {
      if (run !== generation.current) return;
      stopCamera(); setCamera(false); setBusy(false);
      const name = err instanceof Error ? err.name : "";
      setError(name === "NotAllowedError" ? "Camera access was denied. Allow camera access in your browser, or upload a QR image." : name === "NotFoundError" ? "No camera found. Upload a QR image instead." : name === "NotReadableError" ? "Your camera is busy. Close other camera apps or upload a QR image." : err instanceof Error ? err.message : "Couldn’t start the camera. Try uploading an image.");
    }
  }

  async function scanImage(file?: File) {
    if (!file) return;
    setReviewPending(false);
    stopCamera(); setCamera(false); setResult(null); setError(""); setBusy(true);
    const run = generation.current;
    let bitmap: ImageBitmap | undefined;
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG, or WebP image.");
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Your browser couldn’t read this image.");
      context.fillStyle = "white"; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const { default: jsQR } = await import("jsqr");
      if (run !== generation.current) return;
      const code = jsQR(pixels.data, pixels.width, pixels.height);
      if (!code) throw new Error("No QR code found. Try a clearer image with the full QR code visible.");
      accept(code.data);
    } catch (err) { if (run === generation.current) { setError(err instanceof Error ? err.message : "Couldn’t read this image. Try a different file."); setBusy(false); } }
    finally { bitmap?.close(); }
  }


  return <dialog ref={dialog} className="scanner-dialog" onCancel={onClose} onClick={event => { if (event.target === dialog.current) { const bounds = dialog.current.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose(); } }} aria-labelledby="scanner-title">
    <div className="scanner-heading"><span className="small-icon"><ScanLine size={24} /></span><button className="icon-button" aria-label="Close QR scanner" onClick={onClose}><X size={20} /></button></div>
    <p className="eyebrow">SCAN A CONTACT CARD</p><h2 id="scanner-title">Scan a QR code</h2><p className="scanner-intro">Point your camera at someone’s card, or choose a QR image from your device.</p>
    {<p className="mt-3 rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs leading-relaxed text-violet-900">{demo ? "Demo scans can be saved on this device. Sign in to save to your account." : <>Auto-saving contact scans to <strong>{activeEvent?.name || "Unknown"}</strong>. You can add notes after scanning.</>}</p>}
    <div className={`scanner-view ${camera ? "camera-active" : ""}`}>
      <video ref={video} muted playsInline aria-label="QR scanner camera preview" />
      {!camera && <div className="scanner-placeholder">{busy ? <LoaderCircle className="spin" size={34} /> : result ? <Check size={34} /> : <ScanLine size={45} />}<p>{busy ? "Getting things ready…" : result ? "QR code found" : "Ready to scan a QR code"}</p></div>}
      {camera && <><div className="scanner-target" /><span className="scanner-hint">Keep the full QR code inside the frame</span></>}
    </div>
    {error && <p className="scanner-error" role="alert">{error}</p>}
    {result && !inviteToken && <div className="scan-result" role="status"><span className="eyebrow">{result.type === "vcard" ? "CONTACT FOUND" : "LINK FOUND"}</span><h3>{result.type === "vcard" ? result.name : new URL(result.url).hostname}</h3>{result.type === "url" ? <><p className="scanned-url">{result.url}</p><a className="primary button" href={result.url} target="_blank" rel="noopener noreferrer">Open profile / link<ExternalLink size={15} /></a></> : <p>This contact will be saved inside WarmMap Cards with your meeting context and private notes.</p>}</div>}
    <div className="scanner-actions"><button className="primary" disabled={busy} onClick={camera ? () => { stopCamera(); setCamera(false); } : startCamera}><Camera size={16} />{camera ? "Stop camera" : result ? "Scan another" : "Start camera"}</button><button className="outline" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} />Upload QR image</button><input ref={input} className="scanner-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose a QR code image" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void scanImage(file); }} /></div>
    {demo && !result && <button type="button" className="text-button mt-3" disabled={busy} onClick={() => accept(toVCard(sampleScanProfile))}>Try a sample scan</button>}
    {result && !demoLink && (inviteToken ? <EventJoin key={inviteToken} token={inviteToken} signedIn={!demo} /> : <SaveConnection key={payload} payload={payload} autoSaveScan={!reviewPending} />)}
    <p className="scanner-privacy">Images are decoded on your device. Saving to your account sends the contact details, event, and notes to your private workspace.</p>
  </dialog>;
}
