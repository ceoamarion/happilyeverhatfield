"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { PhoneTiltProvider } from "./PhoneTilt";

const MotionContext = createContext({ enabled: false, reduced: false, toggle: () => {} });
export const useSiteMotion = () => useContext(MotionContext);

export function MotionToggle() {
  const { enabled, reduced, toggle } = useSiteMotion();
  return <button type="button" className="motion-toggle" aria-label="Motion effects" aria-pressed={enabled} disabled={reduced} onClick={toggle}>
    <span aria-hidden="true">{enabled ? "Ⅱ" : "▷"}</span>{reduced ? "Reduced motion" : enabled ? "Pause effects" : "Enable effects"}
  </button>;
}

export default function SiteEffects({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const wrapper = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const enabled = !paused && !reduced;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    try { setPaused(sessionStorage.getItem("wedding-motion-paused") === "true"); } catch {}
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const previous = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = enabled ? "smooth" : "auto";
    return () => { document.documentElement.style.scrollBehavior = previous; };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      progress.current?.style.setProperty("--page-progress", String(total > 0 ? Math.min(1, window.scrollY / total) : 0));
      frame = 0;
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll); };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !wrapper.current || !window.IntersectionObserver) return;
    const elements = wrapper.current.querySelectorAll(".invitation > *, .details > div, .closing, .form-aside > *, .form-panel");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("effect-visible"); observer.unobserve(entry.target); }
    }), { threshold: .12 });
    elements.forEach((element, index) => {
      (element as HTMLElement).style.setProperty("--reveal-delay", `${index % 3 * 70}ms`);
      element.classList.add("effect-reveal"); observer.observe(element);
    });
    return () => { observer.disconnect(); elements.forEach(element => element.classList.remove("effect-reveal")); };
  }, [enabled]);

  function toggle() { setPaused(value => { const next = !value; try { sessionStorage.setItem("wedding-motion-paused", String(next)); } catch {} return next; }); }
  return <MotionContext.Provider value={{ enabled, reduced, toggle }}><PhoneTiltProvider enabled={enabled}><div className="site-experience" data-effects={enabled ? "on" : "off"} ref={wrapper}>
    <div className="reading-progress" ref={progress} aria-hidden="true" />{children}
  </div></PhoneTiltProvider></MotionContext.Provider>;
}
