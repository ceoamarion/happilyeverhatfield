"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createTiltInput, type TiltStatus } from "./tilt-input";
import { useSiteMotion } from "./SiteEffects";

type Input = ReturnType<typeof createTiltInput>;
const TiltContext = createContext<{ input: Input | null; status: TiltStatus; enabled: boolean }>({ input: null, status: "idle", enabled: false });
export const usePhoneTilt = () => useContext(TiltContext);

// Request access synchronously from a photo tap only if the browser needs it.
export function useExploreTilt() {
  const { input, status, enabled } = usePhoneTilt();
  return () => {
    if (enabled && status === "permission") void input?.start();
  };
}

export function PhoneTiltProvider({ children }: { children: ReactNode }) {
  const { enabled } = useSiteMotion();
  const [input, setInput] = useState<Input | null>(null);
  const [status, setStatus] = useState<TiltStatus>("idle");
  useEffect(() => {
    const orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
    if (!window.isSecureContext || !orientation || !(navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches)) return;
    const controller = createTiltInput({
      requestPermission: orientation.requestPermission ? () => orientation.requestPermission!() : undefined,
      listen: receive => { window.addEventListener("deviceorientation", receive, { passive: true }); return () => window.removeEventListener("deviceorientation", receive); },
      angle: () => screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0
    }, setStatus);
    try { if (sessionStorage.getItem("wedding-tilt-off") === "true") controller.stop(); } catch {}
    setInput(controller);
    return () => controller.dispose();
  }, []);
  useEffect(() => {
    if (!input) return;
    const update = () => input.setPaused(!enabled || document.hidden);
    update(); document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [input, enabled]);
  return <TiltContext.Provider value={{ input, status, enabled }}>{children}</TiltContext.Provider>;
}

export function PhoneTiltControls({ disabled = false }: { disabled?: boolean }) {
  const { input, status, enabled } = usePhoneTilt();
  if (!input || !enabled) return null;
  const on = status === "active" || status === "waiting" || status === "paused";
  const message = status === "denied" ? "Motion access wasn’t allowed. You can still drag photos, or allow motion in your browser settings." : status === "unavailable" ? "No tilt signal received. Try your phone’s browser, or drag the photo." : status === "waiting" ? "Hold your phone comfortably, then tilt gently." : "";
  return <div className="phone-tilt-controls">
    <div className="phone-tilt-buttons"><button type="button" className="tilt-toggle" aria-pressed={on} disabled={disabled || status === "requesting"} onClick={() => {
      try { sessionStorage.setItem("wedding-tilt-off", String(on)); } catch {}
      if (on) input.stop(); else void input.start();
    }}>{status === "requesting" ? "Allow motion…" : status === "permission" ? "Allow phone tilt" : on ? "Turn tilt off" : "Enable tilt"}</button>
      {status === "active" && <button type="button" disabled={!enabled || disabled} onClick={() => input.recenter()}>Recenter</button>}
    </div>
    <p className="tilt-status" role="status">{message}</p>
  </div>;
}
