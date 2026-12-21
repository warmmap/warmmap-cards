"use client";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import QRCode from "qrcode";
import { ArrowDownToLine, ArrowRight, ArrowUpRight, BookOpen, Check, CheckCheck, ChevronDown, Copy, ExternalLink, Globe2, LayoutDashboard, Link2, LoaderCircle, MapPin, Menu, Pencil, Plus, QrCode, Settings2, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";
import { demoProfile, emptyProfile, normalizeWebLink, profileSchema, type StoredProfile } from "@/lib/contact";
import { ContactCard } from "./contact-card";
import { QrScanner } from "./qr-scanner";
import { NetworkView } from "./network-view";
import { CardCustomization } from "./card-customization";
import { CardSharing } from "./card-sharing";
import { qrPayload, standardQrPath } from "@/lib/qr";
import WarmMapApps from "./WarmMapApps";
import { WarmmapBrand } from "./brand";
import { ActiveEventBanner } from "./active-event";
import { QrPresets } from "./qr-presets";
import { workspaceView, type WorkspaceView as View } from "@/lib/workspace-view";

const navItems = [{ id: "overview", label: "Dashboard", icon: LayoutDashboard }, { id: "edit", label: "My card", icon: UserRound }, { id: "share", label: "Share & QR", icon: QrCode }, { id: "contacts", label: "Contacts", icon: UserRound }, { id: "events", label: "Events", icon: BookOpen }] as const;
const fields = [{ key: "name", label: "Full name", placeholder: "Alex Morgan", required: true }, { key: "title", label: "Job title", placeholder: "Product designer" }, { key: "company", label: "Company / organization", placeholder: "Studio North" }, { key: "location", label: "Location", placeholder: "San Francisco, CA" }, { key: "email", label: "Contact email", placeholder: "hello@example.com", type: "email" }, { key: "phone", label: "Phone number", placeholder: "+1 (415) 555-0123", type: "tel" }, { key: "website", label: "Website", placeholder: "https://yourwebsite.com", type: "url" }, { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/you", type: "url" }, { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/you", type: "url" }] as const;
export function Dashboard({ configured, user }: { configured: boolean; user: { name: string; email: string } | null }) {
  const [profile, setProfile] = useState<StoredProfile>(demoProfile);
  const [draft, setDraft] = useState<StoredProfile>(demoProfile);
  const [view, setView] = useState<View>("overview");
  const [loading, setLoading] = useState(Boolean(user));
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [qrImage, setQrImage] = useState({ key: "", image: "" });
  const [qrError, setQrError] = useState("");
  const [downloadingQr, setDownloadingQr] = useState(false);
  const [origin, setOrigin] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const demo = !user;
  const accountName = user?.name ?? "";
  const accountEmail = user?.email ?? "";
  const profileRef = useRef(profile);
  const profileWrite = useRef(0);
  const viewRef = useRef<View>("overview");

  function applyProfile(next: StoredProfile) {
    profileRef.current = next;
    setProfile(next);
  }

  function openView(next: View) {
    if (next === "edit" && viewRef.current !== next) setDraft(profileRef.current);
    viewRef.current = next;
    setView(next);
    setMobileNav(false);
  }

  useEffect(() => {
    setOrigin(window.location.origin);
    function syncView() { openView(workspaceView(window.location.search)); }
    syncView();
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);

  useEffect(() => {
    let controller: AbortController | undefined;
    let loaded = false;
    async function load() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const version = profileWrite.current;
      try {
        let next: StoredProfile;
        if (demo) {
          const raw = localStorage.getItem("warmmap-demo-profile");
          const parsed = profileSchema.safeParse(raw ? JSON.parse(raw) : demoProfile);
          next = parsed.success ? { ...parsed.data, slug: "demo" } : demoProfile;
        } else {
          const response = await fetch("/api/profile", { cache: "no-store", signal: request.signal });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);
          next = data.profile || { ...emptyProfile, name: accountName, email: accountEmail, slug: "" };
        }
        if (request.signal.aborted || version !== profileWrite.current) return;
        applyProfile(next);
        if (!loaded) setDraft(next);
        setLoadFailed(false);
        loaded = true;
      } catch (err) {
        if (!request.signal.aborted && !loaded && !demo) {
          setError((err as Error).message);
          setLoadFailed(true);
        }
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    }
    function resume() { if (viewRef.current !== "edit") void load(); }
    function syncDemo(event: StorageEvent) {
      if (demo && (event.key === "warmmap-demo-profile" || event.key === null)) resume();
    }
    void load();
    window.addEventListener("focus", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("storage", syncDemo);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("storage", syncDemo);
    };
  }, [demo, accountName, accountEmail]);
  const sharePath = !demo ? standardQrPath(profile) : "";
  const shareUrl = sharePath && origin ? new URL(sharePath, origin).href : "";
  const payload = origin && (demo || sharePath) ? qrPayload(profile, origin, demo) : "";
  const qrColor = profile.qrColor || "#34382f";
  const qrKey = JSON.stringify([payload, qrColor]);
  const qr = qrImage.key === qrKey ? qrImage.image : "";
  const contactQr = !sharePath;
  useEffect(() => { let active = true; setQrError(""); if (!payload) return; QRCode.toDataURL(payload, { width: 800, margin: 4, color: { dark: qrColor, light: "#ffffff" }, errorCorrectionLevel: "M" }).then(image => { if (active) setQrImage({ key: qrKey, image }); }).catch(() => { if (active) setQrError("Couldn’t generate your QR code. Try shortening your bio."); }); return () => { active = false; }; }, [payload, qrColor, qrKey]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 4000); return () => clearTimeout(timer); }, [notice]);
  const completion = Math.round([profile.name, profile.title, profile.company, profile.bio, profile.email, profile.phone, profile.location, profile.website].filter(Boolean).length / 8 * 100);
  const linkCount = [profile.website, profile.linkedin, profile.instagram].filter(Boolean).length;
  const initials = (user?.name || profile.name).split(" ").filter(Boolean).slice(0, 2).map(n => n[0]).join("");
  function navigate(next: View) {
    const url = new URL(window.location.href);
    if (workspaceView(url.search) !== next) {
      if (next === "overview") url.searchParams.delete("view");
      else url.searchParams.set("view", next);
      window.history.pushState(null, "", url);
    }
    openView(next);
    setError("");
    window.scrollTo({ top: 0 });
  }

  function saveProfileState(next: StoredProfile) {
    profileWrite.current++;
    applyProfile(next);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(""); const parsed = profileSchema.safeParse(draft);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setSaving(true);
    profileWrite.current++;
    try {
      if (demo) { const p = { ...parsed.data, slug: "demo" }; localStorage.setItem("warmmap-demo-profile", JSON.stringify(p)); saveProfileState(p); setDraft(p); setNotice("Demo card saved on this device"); }
      else { const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); saveProfileState(data.profile); setDraft(data.profile); setNotice("Your card is saved and up to date"); }
      navigate("overview");
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t save. Please try again."); } finally { setSaving(false); }
  }
  async function copyLink() { try { await navigator.clipboard.writeText(shareUrl); setNotice("Profile link copied"); } catch { setError("Couldn’t copy. Select and copy the link below."); } }
  async function downloadQr() {
    if (!qr || downloadingQr) return;
    setDownloadingQr(true); setError("");
    try {
      const response = await fetch(!demo && profile.slug ? "/api/profile/qr" : qr);
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || "Couldn’t download your QR code."); }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "warmmap-qr.png";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice("QR download started");
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t download your QR code. Please try again."); }
    finally { setDownloadingQr(false); }
  }
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "nav-open" : ""}`}><WarmmapBrand workspace /><button className="mobile-close icon-button" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={20} /></button>
      <div className="workspace"><span className="workspace-icon"><UserRound size={17} /></span><div>Personal workspace<small>Contact cards, events & notes</small></div><ChevronDown size={14} /></div>
      <span className="nav-heading">WORKSPACE</span><nav>{navItems.map(item => <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => navigate(item.id)}><item.icon size={19} />{item.label}{item.id === "share" && <span className="nav-badge">↗</span>}</button>)}</nav>
      <div className="sidebar-note"><div className="note-icon"><QrCode size={26} /></div><h3>Your details.<br />One scan.</h3><p>Share your contact card.<br />Save the conversation.</p><button onClick={() => navigate("share")}>Share your card <ArrowUpRight size={15} /></button><div className="note-circle" /></div>
      <div className="sidebar-bottom"><button onClick={() => navigate("guide")}><BookOpen size={18} />Getting started<ArrowUpRight size={14} /></button><div className="account"><span className="mini-avatar">{initials || "W"}</span><div>{user?.name || "Your demo workspace"}<small>{user ? "Personal account" : "Explore at your own pace"}</small></div>{user && <a className="text-button text-xs" href="/account">Settings</a>}{user && <button className="signout" title="Sign out" onClick={() => signOut()}>↪</button>}</div></div>
    </aside>
    <div className="main-shell"><header className="topbar"><div><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb">Your workspace <span>/</span> <strong>{view === "overview" ? "Dashboard" : view === "edit" ? "My card" : view === "share" ? "Share & QR" : view === "contacts" ? "My contacts" : view === "events" ? "Events" : "Getting started"}</strong></span></div><div className="topbar-right"><ThemeToggle />{!demo && <Link className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-violet-200 bg-violet-50 px-2.5 text-xs font-semibold text-violet-800 hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-violet-700" href="/demo">Demo</Link>}<WarmMapApps /><QrScanner resumePending /><span className="personal-badge"><span />Personal</span>{user ? <span className="mini-avatar top-avatar">{initials}</span> : <a className="google-signin button" href="/signin"><span className="google-g">G</span>Sign in with Google</a>}</div></header>
    <main className="main-content"><div className="page-heading"><div><p className="eyebrow">CONTACT CARDS, EVENTS & NOTES</p><h1>{view === "overview" ? <>Share your details.<br />Save the contact.</> : view === "edit" ? <>Create your contact card.</> : view === "share" ? <>Share your contact card.</> : view === "contacts" ? <>Your contacts, in one place.</> : view === "events" ? <>Keep track of where you met.</> : <>From a scan to a saved contact.</>}</h1><p className="page-subtitle">{view === "overview" ? "Create a card, share your QR, and save the people you meet with events and private notes." : view === "edit" ? "Add your contact details, work, and links. Choose what you want to share." : view === "share" ? "Create QR presets for different audiences or share your standard contact card." : view === "contacts" ? "Your saved people, private notes, and every conversation along the way." : view === "events" ? "Keep the event, the people, and the conversations together." : "Create your card, share it, and keep your contacts organized."}</p></div>{view === "overview" && <button className="primary heading-button" onClick={() => navigate("edit")}><Pencil size={16} />{profile.slug ? "Edit my card" : "Create my card"}</button>}</div>
    <ActiveEventBanner />
    {demo && <section className="mb-6 rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5" aria-label="Try WarmMap Cards"><h2 className="text-base font-semibold text-violet-950">Try WarmMap Cards</h2><p className="mt-1 text-sm text-stone-700">Start with a sample card, event, and contact. Demo changes are saved in this browser.</p><div className="mt-3 flex flex-wrap gap-2"><button className="outline" onClick={() => navigate("edit")}>Customize your card</button><button className="outline" onClick={() => navigate("share")}>Try QR presets</button><button className="outline" onClick={() => navigate("events")}>Explore events</button><button className="outline" onClick={() => navigate("contacts")}>View contacts</button></div></section>}
    {error && <div className="error-banner" role="alert">{error}{loadFailed && <button onClick={() => window.location.reload()}>Retry</button>}</div>}
    {loading ? <div className="loading-state"><LoaderCircle className="spin" />Loading your workspace…</div> : loadFailed ? <div className="panel guide-panel"><h2>Your profile couldn’t be loaded</h2><p>Check your MongoDB connection, then retry to safely load your saved card.</p></div> : <>
    {view === "overview" && <><div className="stats-grid"><div className="stat"><span className="stat-icon peach"><UserRound size={20} /></span><div><span className="stat-label">PROFILE COMPLETENESS</span><div className="stat-value">{completion}<small>%</small><span className="stat-pill">{completion === 100 ? "Looking good" : "Keep going"}</span></div><div className="progress"><span style={{ width: `${completion}%` }} /></div></div></div><div className="stat"><span className="stat-icon green"><Globe2 size={20} /></span><div><span className="stat-label">CARD STATUS</span><div className="stat-value status-value">{demo ? "Demo card" : profile.published && profile.slug ? "Live & ready" : "Private"}<span className={`status-dot ${!demo && profile.published ? "is-live" : ""}`} /></div><p>{demo ? "Saved on this device" : profile.published ? "Your profile link is active" : "Publish when you’re ready"}</p></div></div><div className="stat"><span className="stat-icon sand"><Link2 size={20} /></span><div><span className="stat-label">YOUR LINKS</span><div className="stat-value">{String(linkCount).padStart(2, "0")}<span className="stat-caption">website & social profiles</span></div><button className="text-button" onClick={() => navigate("edit")}>Manage your links <ArrowUpRight size={13} /></button></div></div></div>
      <div className="dashboard-grid"><section className="panel profile-panel"><div className="panel-heading"><div><span className="eyebrow">CARD PREVIEW</span><h2>Your digital contact card</h2></div><span className="preview-tag"><span />LIVE PREVIEW</span></div><div className="card-stage"><div className="stage-dots" /><ContactCard profile={profile} /><div className="preview-annotation"><span>↙</span> Your card,<br />ready to share.</div></div><div className="panel-bottom"><span><ShieldCheck size={15} />You choose which details to share.</span><button onClick={() => navigate("edit")}>Customize card <ArrowRight size={15} /></button></div></section>
      <div className="right-stack"><section className="panel qr-panel"><div className="section-title"><span className="small-icon"><QrCode size={19} /></span><h2>Share with a QR code</h2></div><p>Show your code in person<br />or download it to share later.</p><div className="qr-frame">{qr ? <img src={qr} alt="Your contact QR code" width={152} height={152} /> : <span className="qr-placeholder">{qrError || (payload ? "Preparing QR…" : "Enable sharing in Share & QR")}</span>}<span className="qr-corner tl" /><span className="qr-corner tr" /><span className="qr-corner bl" /><span className="qr-corner br" /></div><p className="qr-explanation">{contactQr ? "Manage sharing to choose how people can open your card." : "Downloads a QR linked to your current card."}</p><p className="scan-caption">{demo ? "SCAN TO SAVE THIS DEMO CONTACT" : contactQr ? "CONTACT DETAILS QR · PROFILE STAYS PRIVATE" : "SCAN. CONNECT. STAY IN TOUCH."}</p><button className="outline full-width" disabled={!qr || downloadingQr} onClick={downloadQr}><ArrowDownToLine size={16} />{downloadingQr ? "Preparing download…" : "Download QR code"}</button><button className="text-button center" disabled={contactQr} onClick={copyLink}><Link2 size={14} />Copy profile link</button></section>
      <section className="connection-note"><span className="note-spark"><UserRound size={27} /></span><span className="eyebrow">CONTACTS WITH CONTEXT</span><h3>Remember the person.<br />Keep the conversation.</h3><p>Save who you met, where you met,<br />and what you want to follow up on.</p><button onClick={() => navigate("guide")}>See how it works <ArrowUpRight size={15} /></button><span className="note-doodle">↗</span></section></div></div>
      <div className="how-strip"><span className="how-label">YOUR WORKSPACE,<br /><strong>in three steps.</strong></span><div><span>01</span><p>Create your card<small>Add your contact details and links.</small></p></div><ArrowRight size={17} /><div><span>02</span><p>Share your QR<small>Show your code or send your link.</small></p></div><ArrowRight size={17} /><div><span>03</span><p>Save the contact<small>Add an event and private notes.</small></p></div></div></>}
    {view === "edit" && <div className="editor-grid"><form className="panel editor-panel" onSubmit={save}><div className="section-title"><span className="small-icon"><UserRound size={19} /></span><h2>Contact information</h2></div><p className="form-intro">These details appear on your shared card.</p><div className="form-fields">{fields.map(field => <label key={field.key}>{field.label}{"required" in field && " *"}<input value={draft[field.key]} type={"type" in field && field.type !== "url" ? field.type : "text"} inputMode={"type" in field && field.type === "url" ? "url" : undefined} required={"required" in field} maxLength={field.key === "name" ? 80 : field.key === "phone" ? 30 : ["website", "linkedin", "instagram"].includes(field.key) ? 300 : 100} placeholder={field.placeholder} onChange={e => setDraft({ ...draft, [field.key]: e.target.value })} /></label>)}<label className="wide">A little about you<textarea maxLength={400} rows={3} value={draft.bio} placeholder="What makes you, you?" onChange={e => setDraft({ ...draft, bio: e.target.value })} /><small>{draft.bio.length}/400 characters</small></label></div><CardCustomization profile={draft} onChange={values => setDraft(current => ({ ...current, ...values }))} /><div className="theme-setting"><label>Pick your card’s color</label><div>{(["violet", "terracotta", "sage", "midnight"] as const).map(theme => <button type="button" key={theme} title={theme} aria-label={`${theme} theme`} aria-pressed={draft.theme === theme} className={`theme-swatch swatch-${theme}`} onClick={() => setDraft({ ...draft, theme })}>{draft.theme === theme && <Check size={17} />}</button>)}</div></div>{!demo && <label className="publish-setting"><input type="checkbox" checked={draft.published} onChange={e => setDraft({ ...draft, published: e.target.checked, searchVisible: e.target.checked && draft.searchVisible })} /><span>Publish my card<small>Anyone with your published link can see these details and save them in WarmMap Cards. Uncheck to disable the public link.</small></span></label>}{!demo && draft.published && <label className="publish-setting"><input type="checkbox" checked={draft.searchVisible === true} onChange={e => setDraft({ ...draft, searchVisible: e.target.checked })} /><span>Allow search engines to index my public card<small>Your published contact details may appear in search results. This setting applies to your main card.</small></span></label>}<div className="form-actions"><button type="button" className="outline" onClick={() => navigate("overview")}>Cancel</button><button className="primary" disabled={saving}>{saving ? <LoaderCircle size={16} className="spin" /> : <CheckCheck size={17} />}{saving ? "Saving…" : demo ? "Save demo card" : "Save my card"}</button></div></form><div className="editor-preview"><span className="eyebrow">PREVIEW YOUR CARD</span><ContactCard profile={{ ...draft, website: normalizeWebLink(draft.website) ?? "", linkedin: normalizeWebLink(draft.linkedin) ?? "", instagram: normalizeWebLink(draft.instagram) ?? "" }} /></div></div>}
    {view === "share" && <><QrPresets profile={profile} />{!demo && profile.slug && <CardSharing profile={profile} onUpdate={saveProfileState} />}<div className="share-layout"><section className="panel share-panel"><span className="eyebrow">SHARE YOUR DETAILS</span><h2>Your card. Ready to share.</h2><p>{demo ? "This QR opens WarmMap Cards to save these sample details. Your published card will have a permanent profile link." : shareUrl ? "Show this code so someone can open your card and save it in WarmMap Cards." : "Enable an unlisted link to create a QR for your current card."}</p><div className="large-qr">{qr ? <img src={qr} alt="Scannable contact QR code" width={260} height={260} /> : <p role="status">{qrError || (payload ? "Preparing QR…" : "Enable sharing in Share & QR")}</p>}</div><h3>{profile.name}</h3><p>{profile.title}{profile.company && ` · ${profile.company}`}</p><div className="share-actions"><button className="primary" disabled={!qr || downloadingQr} onClick={downloadQr}><ArrowDownToLine size={17} />{downloadingQr ? "Preparing download…" : "Download QR"}</button>{Boolean(shareUrl || (demo && payload)) && <a className="outline button" href={demo ? payload : shareUrl} target="_blank" rel="noopener noreferrer">Open card<ExternalLink size={16} /></a>}</div>{shareUrl && <div className="share-link"><input aria-label="Public profile link" readOnly value={shareUrl} /><button className="icon-button" aria-label="Copy profile link" onClick={copyLink}><Copy size={17} /></button></div>}{!demo && !profile.published && <button className="text-button center" onClick={() => navigate("edit")}>Publish your profile <ArrowRight size={15} /></button>}</section><section className="connection-note share-tips"><Sparkles size={24} /><h3>Share in person.<br />Stay in touch.</h3><p>Add your QR to a presentation, keep it on your phone, or print it on your next business card.</p><p>Your published link stays the same when you update your details. Your connections always see the latest you.</p><span className="eyebrow">ONE CARD. YOUR CONTACT DETAILS.</span></section></div></>}
    {(view === "contacts" || view === "events") && <NetworkView mode={view} />}
    {view === "guide" && <section className="panel guide-panel"><span className="eyebrow">GETTING STARTED</span><h2>Create, share, and save.</h2>{[{ title: "Create your card", text: "Sign in with Google and add your name, work, contact details, and social links. Preview your card and save the details you want to share." }, { title: "Share your QR or profile link", text: "Download a contact QR to share your details directly. Publish your card to get a reusable profile link that updates when you edit your details." }, { title: "Save people with context", text: "Scan a card and save the person to your account. Choose an event, add a meeting date, and keep private notes. Scans are grouped under your active event, or Unknown when no event is selected. Keep notes to make your next introduction warmer." }].map((step, i) => <div className="guide-step" key={step.title}><span>0{i + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></div>)}{!configured && <div className="setup-note"><Settings2 size={21} /><div><h3>Ready to connect the real thing?</h3><p>Add your Google OAuth credentials, AUTH_SECRET, and MongoDB URI to .env.local, then restart the app. Setup instructions are in the project README.</p></div></div>}<button className="primary" onClick={() => navigate("edit")}><Plus size={17} />Create your card</button></section>}
    </>}
    <footer className="app-footer"><span>Contact cards, events, and meeting notes.</span><span><strong>WarmMap Cards</strong><span className="footer-divider">/</span><Link href="/blog">Blog</Link><span className="footer-divider">·</span><a href="https://dine.warmmap.com" target="_blank" rel="noopener noreferrer">Dine</a><span className="footer-divider">·</span><a href="https://sales.warmmap.com" target="_blank" rel="noopener noreferrer">Sales</a></span></footer></main></div>{notice && <div className="toast" role="status"><Check size={17} />{notice}</div>}
  </div>;
}
