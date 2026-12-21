"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, LockKeyhole, LogIn, ShieldCheck } from "lucide-react";

const apps = {
  cards: { name: "Cards", host: "cards.warmmap.com", role: "Card owner", workspace: "Your digital cards", detail: "Manage your cards, contacts, and QR presets." },
  sales: { name: "Sales", host: "sales.warmmap.com", role: "Salesperson", workspace: "Your sales workspace", detail: "Work with leads and follow-ups assigned to you." },
  dine: { name: "Dine", host: "dine.warmmap.com", role: "Restaurant staff", workspace: "Your restaurant workspace", detail: "View orders for your assigned restaurant." },
} as const;

type App = keyof typeof apps;
const appOrder = ["cards", "sales", "dine"] as const;

export function SsoDemo() {
  const [selected, setSelected] = useState<App>("cards");
  const [sharedSession, setSharedSession] = useState(false);
  const [appSessions, setAppSessions] = useState<App[]>([]);
  const [message, setMessage] = useState("Choose an app, then try the sample Google sign-in.");
  const app = apps[selected];
  const signedIn = appSessions.includes(selected);

  function openApp(target: App) {
    setSelected(target);
    if (!sharedSession) {
      setMessage(`Sign in once to open WarmMap ${apps[target].name}.`);
      return;
    }
    if (appSessions.includes(target)) {
      setMessage(`You already have a session in WarmMap ${apps[target].name}.`);
      return;
    }
    setAppSessions(current => [...new Set([...current, target])]);
    setMessage(`WarmMap ${apps[target].name} opened using your existing WarmMap sign-in.`);
  }

  function signIn() {
    setSharedSession(true);
    setAppSessions([selected]);
    setMessage(`Signed in as Alex Morgan. Open another app to try single sign-on.`);
  }

  function signOutApp() {
    setAppSessions(current => current.filter(item => item !== selected));
    setMessage(`Signed out of WarmMap ${app.name}. Your shared WarmMap login is still active.`);
  }

  function signOutEverywhere() {
    setSharedSession(false);
    setAppSessions([]);
    setMessage("Signed out of all demo apps. A new sign-in is required.");
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-9 sm:px-8 sm:py-14">
      <p className="text-sm font-semibold text-violet-700">WarmMap Accounts demo</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">One login for all WarmMap apps</h1>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-stone-600">Try switching between Cards, Sales, and Dine with a sample account. This demo runs in this tab and never connects to Google.</p>

      <div className="mt-8 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-labelledby="demo-apps" className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 id="demo-apps" className="text-lg font-semibold">WarmMap apps</h2>
          <ul className="mt-4 grid gap-2">
            {appOrder.map(key => (
              <li key={key}>
                <button type="button" aria-pressed={selected === key} onClick={() => openApp(key)}
                  className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-3 text-left hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-violet-700 aria-pressed:border-violet-300 aria-pressed:bg-violet-50">
                  <Image src={`/warmmap-${key}-mark.png`} alt="" width={40} height={40} unoptimized />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{apps[key].name}</span>
                    <span className="block text-xs text-stone-600">{appSessions.includes(key) ? "Signed in" : "Signed out"}</span>
                  </span>
                  <ArrowRight size={17} aria-hidden="true" className="text-violet-700" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-stone-200 pt-4">
            <p className="text-xs font-medium text-stone-600">accounts.warmmap.com</p>
            <p className="mt-1 text-sm font-semibold">{sharedSession ? "Shared session active" : "Shared session signed out"}</p>
          </div>
        </section>

        <section aria-labelledby="demo-workspace" className="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
          <p className="text-sm text-stone-600">{app.host}</p>
          <h2 id="demo-workspace" className="mt-2 text-2xl font-semibold tracking-tight">{signedIn ? app.workspace : `Sign in to ${app.name}`}</h2>
          {signedIn ? (
            <>
              <p className="mt-2 text-sm text-stone-600">{app.detail}</p>
              <div className="mt-5 grid gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm">
                <p className="flex items-center gap-2"><ShieldCheck size={18} className="text-violet-700" /> Alex Morgan · {app.role}</p>
                <p className="flex items-center gap-2 text-stone-700"><LockKeyhole size={17} className="shrink-0" /> Admin settings are restricted to admins.</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" className="outline" onClick={signOutApp}>Sign out of {app.name}</button>
                <button type="button" className="outline" onClick={signOutEverywhere}>Sign out of all apps</button>
              </div>
            </>
          ) : (
            <div className="mt-4 grid justify-items-start gap-4">
              <p className="text-sm text-stone-600">{sharedSession ? "Your WarmMap account is still signed in. Reopen this app with that session." : "The shared sign-in would open at accounts.warmmap.com."}</p>
              <button type="button" className="primary" onClick={sharedSession ? () => openApp(selected) : signIn}>
                <LogIn size={17} aria-hidden="true" /> {sharedSession ? "Use existing WarmMap login" : "Simulate Google sign-in"}
              </button>
              {sharedSession && <button type="button" className="text-button" onClick={signOutEverywhere}>Sign out of all apps</button>}
            </div>
          )}
          <p role="status" className="mt-5 border-t border-stone-200 pt-4 text-sm leading-relaxed text-stone-600">{message}</p>
        </section>
      </div>
    </div>
  );
}
