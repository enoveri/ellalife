"use client";
import {useEffect, useState} from "react";
import {BellRing, BellOff, Smartphone} from "lucide-react";

const box = "rounded-2xl border border-[#E8BAB9] bg-[#fff9f6] p-4 space-y-3";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#9D4455] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E8BAB9] px-4 py-3 text-sm font-semibold text-[#9D4455] disabled:opacity-60";

type State = "loading" | "unsupported" | "install" | "denied" | "off" | "on";

const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

function toBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as {standalone?: boolean}).standalone === true;

export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const supported = key && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return setState(isIos() && !standalone() ? "install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setBusy(true); setError("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setState(permission === "denied" ? "denied" : "off"); return; }
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: toBytes(key)}));
      const res = await fetch("/api/push", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(sub.toJSON())});
      if (!res.ok) throw new Error();
      setState("on");
    } catch {
      setError("We couldn't turn on notifications on this device. Please try again.");
    } finally { setBusy(false); }
  }

  async function turnOff() {
    setBusy(true); setError("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", {method: "DELETE", headers: {"Content-Type": "application/json"}, body: JSON.stringify({endpoint: sub.endpoint})});
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setError("We couldn't turn off notifications. Please try again.");
    } finally { setBusy(false); }
  }

  if (state === "loading" || state === "unsupported") return null;

  return (
    <div className={box}>
      <div className="flex items-start gap-3">
        {state === "install" ? <Smartphone size={22} className="shrink-0 text-[#9D4455]"/> : state === "on" ? <BellRing size={22} className="shrink-0 text-[#9D4455]"/> : <BellOff size={22} className="shrink-0 text-[#9D4455]"/>}
        <div className="min-w-0 flex-1 space-y-1">
          <strong className="block">
            {state === "on" ? "Phone notifications are on" : state === "install" ? "Get notifications on your iPhone" : "Turn on phone notifications"}
          </strong>
          <p className="text-sm">
            {state === "on" && "You'll get reminders before sessions and updates from your coach on this device."}
            {state === "off" && "Get reminders before sessions and updates from your coach, even when Ella is closed."}
            {state === "install" && "Tap the Share button, choose “Add to Home Screen”, then open Ella from your home screen and come back here."}
            {state === "denied" && "Notifications are blocked for Ella. Allow them in your browser or phone settings, then reload this page."}
          </p>
          {error && <p role="alert" className="text-sm text-[#9D4455]">{error}</p>}
        </div>
      </div>
      {state === "off" && <button className={primary} disabled={busy} onClick={turnOn}><BellRing size={18}/> {busy ? "Turning on…" : "Turn on notifications"}</button>}
      {state === "on" && <button className={secondary} disabled={busy} onClick={turnOff}><BellOff size={18}/> {busy ? "Turning off…" : "Turn off on this device"}</button>}
    </div>
  );
}
