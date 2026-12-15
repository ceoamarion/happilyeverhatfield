"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import DepthPhoto from './DepthPhoto';
import { PhoneTiltControls, useExploreTilt } from './PhoneTilt';
import PhotoViewer from './PhotoViewer';
import { mainPhoto, galleryPhotos } from './photo-data';
import { wedding } from "./wedding";
import { MotionToggle, useSiteMotion } from "./SiteEffects";

function Heart({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-9-5.5-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-9 12-9 12Z" /></svg>;
}

export default function WeddingHero() {
  const { enabled } = useSiteMotion();
  const exploreTilt = useExploreTilt();
  const [viewing, setViewing] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [celebration, setCelebration] = useState(0);
  const [loved, setLoved] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update(); const id = setInterval(update, 1000);
    return () => { clearInterval(id); if (timer.current) clearTimeout(timer.current); };
  }, []);
  function celebrate() {
    setLoved(true); setCelebration(value => value + 1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoved(false), 2600);
  }
  const end = wedding.start ? new Date(wedding.start).getTime() : null;
  const diff = end !== null && now !== null ? Math.max(0, end - now) : null;
  const values = diff === null ? [null, null, null, null] : [Math.floor(diff / 86400000), Math.floor(diff / 3600000) % 24, Math.floor(diff / 60000) % 60, Math.floor(diff / 1000) % 60];
  const secondProgress = diff === null || diff === 0 ? 0 : (diff % 60000) / 60000;

  return <section className={`hero interactive-hero${loved ? " is-celebrating" : ""}`}>
    <div className="hero-atmosphere" aria-hidden="true"><span /><span /><span /></div>
    <div className="hero-copy"><p className="eyebrow">Together is a beautiful place to be</p><h1>Christian <i>&</i><span>{wedding.partner}</span></h1><p className="hero-date">{wedding.dateLabel}</p><MotionToggle /><PhoneTiltControls /></div>
    <figure className="hero-portrait interactive-portrait">
      <button type="button" className="portrait-touch portrait-3d" aria-label="Explore the main photo in 3D" onClick={() => { exploreTilt(); setViewing(0); }}><DepthPhoto photo={mainPhoto} priority depth={.85} /><span className="portrait-hint">Explore in 3D <span aria-hidden="true">+</span></span></button>
      {loved && enabled && <div className="love-burst" key={celebration} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ "--particle-x": `${8 + i % 4 * 28}%`, "--particle-y": `${25 + Math.floor(i / 4) * 28}%`, "--drift": `${(i % 3 - 1) * 45}px`, "--delay": `${i * 45}ms`, "--turn": `${(i % 2 ? 1 : -1) * 25}deg` } as CSSProperties}><Heart /></span>)}</div>}
      <PhotoViewer photos={[mainPhoto, ...galleryPhotos]} selected={viewing} onSelect={setViewing} onClose={() => setViewing(null)} />
    </figure>
    <section className="countdown interactive-countdown" aria-label="Wedding countdown">
      {loved && enabled && <div className="countdown-sparkles" key={celebration} aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <span key={i} style={{ "--particle-x": `${7 + i * 12}%`, "--particle-y": "65%", "--drift": `${(i % 2 ? 1 : -1) * 24}px`, "--delay": `${i * 65}ms`, "--turn": `${i * 15}deg` } as CSSProperties}>✦</span>)}</div>}
      <p className="eyebrow">{diff === 0 ? "The celebration is here" : "Until we say “I do”"}</p>
      <div className="countdown-numbers">{["Days", "Hours", "Minutes", "Seconds"].map((label, i) => <div className="countdown-tile" key={label}>
        <b><span className="countdown-digit" key={values[i]}>{values[i] === null ? "—" : String(values[i]).padStart(2, "0")}</span></b><span className="countdown-unit">{label}</span>
      </div>)}</div>
      <div className="countdown-track" aria-hidden="true"><div style={{ transform: `scaleX(${secondProgress})` }} /></div>
      <button type="button" className="celebrate-button" onClick={celebrate}><Heart />{loved ? "Here’s to forever!" : "Can’t wait? Celebrate a little."}</button>
      <span className="sr-only" role="status">{loved ? "A little love for Christian and Jadore!" : ""}</span>
      {!wedding.start && <p className="date-pending">The countdown begins when our date is set.</p>}
    </section>
  </section>;
}
