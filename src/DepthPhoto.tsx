"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useSiteMotion } from "./SiteEffects";
import { usePhoneTilt } from "./PhoneTilt";
import type { WeddingPhoto } from "./photo-data";

// The cutout supplies alpha only: all visible person pixels are the original photo.
export default function DepthPhoto({ photo, full = false, depth = .8, flat = false, drag = false, priority = false }: { photo: WeddingPhoto; full?: boolean; depth?: number; flat?: boolean; drag?: boolean; priority?: boolean }) {
  const { enabled } = useSiteMotion();
  const { input: tiltInput } = usePhoneTilt();
  const root = useRef<HTMLSpanElement>(null);
  const originalImage = useRef<HTMLImageElement>(null);
  const frame = useRef(0);
  const pointer = useRef({ x: -.18, y: .08 });
  const dragging = useRef(false);
  const manualUntil = useRef(0);
  const [maskReady, setMaskReady] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const active = enabled && !flat && maskReady && imageReady;
  const src = full ? photo.full : photo.src;
  // CSS resolves relative URLs from the bundled stylesheet in /assets/.
  // Use the same document-based URL for the preload and the rendered mask.
  const mask = new URL(`moments/${photo.file}-mask.webp`, document.baseURI).href;
  useEffect(() => { setImageReady(Boolean(originalImage.current?.complete && originalImage.current.naturalWidth)); }, [src]);
  useEffect(() => {
    setMaskReady(false);
    if (!enabled || flat || !CSS.supports("mask-image", 'url("mask.webp")') ||
        (photo.file !== "4779" && !CSS.supports("mask-mode", "luminance"))) return;
    const image = new Image(); let cancelled = false;
    image.onload = () => { if (!cancelled) setMaskReady(true); };
    image.onerror = () => { if (!cancelled) setMaskReady(false); };
    image.src = mask;
    return () => { cancelled = true; image.onload = image.onerror = null; };
  }, [mask, enabled, flat]);

  const draw = useCallback((x: number, y: number) => {
    pointer.current = { x, y };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = root.current; if (!el) return;
      const amount = active ? depth : 0;
      el.style.setProperty("--depth-rx", `${-y * 9 * amount}deg`);
      el.style.setProperty("--depth-ry", `${x * 12 * amount}deg`);
      el.style.setProperty("--subject-x", `${x * 15 * amount}px`);
      el.style.setProperty("--subject-y", `${y * 10 * amount}px`);
      el.style.setProperty("--back-x", `${-x * 18 * amount}px`);
      el.style.setProperty("--back-y", `${-y * 12 * amount}px`);
      el.style.setProperty("--depth-light-x", `${50 + x * 45}%`);
      el.style.setProperty("--depth-light-y", `${50 + y * 45}%`);
    });
  }, [active, depth]);
  useEffect(() => { draw(pointer.current.x, pointer.current.y); return () => cancelAnimationFrame(frame.current); }, [draw]);
  useEffect(() => {
    if (!active || !tiltInput) return;
    let visible = true;
    const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); });
    if (root.current) observer.observe(root.current);
    const unsubscribe = tiltInput.subscribe(point => {
      if (!visible || dragging.current || performance.now() < manualUntil.current) return;
      // Background photos rest while a full-screen viewer is open.
      if (document.querySelector('dialog[open]') && !root.current?.closest('dialog[open]')) return;
      draw(point?.x ?? -.18, point?.y ?? .08);
    });
    return () => { unsubscribe(); observer.disconnect(); };
  }, [active, tiltInput, draw]);
  function move(event: PointerEvent<HTMLSpanElement>) {
    if (!active || (event.pointerType !== "mouse" && !dragging.current)) return;
    manualUntil.current = performance.now() + 900;
    const rect = event.currentTarget.getBoundingClientRect();
    draw(Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1)),Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1)));
  }
  function release(event: PointerEvent<HTMLSpanElement>) {
    if (dragging.current && event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    dragging.current = false;
  }
  return <span className={`depth-photo${active ? " depth-active depth-layered" : " depth-flat"}${drag ? " depth-draggable" : ""}`} ref={root}
    style={{ "--photo-ratio": `${photo.width} / ${photo.height}`, "--photo-aspect": photo.width / photo.height, "--subject-depth": `${depth * 100}px`, "--frame-top": photo.file === "4779" ? "28%" : photo.file === "4786" ? "21%" : "15%", "--subject-mask": `url("${mask}")` } as CSSProperties}
    tabIndex={drag && active ? 0 : undefined} role={drag ? "group" : undefined} aria-label={drag ? "Photo perspective. Use arrow keys to tilt; Home to reset." : undefined}
    onKeyDown={event => {
      if (!drag || !active || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation(); const {x,y} = pointer.current;
      manualUntil.current = performance.now() + 1500;
      if (event.key === "Home") draw(-.18,.08);
      else draw(Math.max(-1,Math.min(1,x+(event.key === "ArrowLeft" ? -.2 : event.key === "ArrowRight" ? .2 : 0))),Math.max(-1,Math.min(1,y+(event.key === "ArrowUp" ? -.2 : event.key === "ArrowDown" ? .2 : 0))));
    }}
    onPointerMove={move} onPointerLeave={() => { if (!dragging.current) draw(-.18,.08); }}
    onPointerDown={event => { if (drag && active) { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); move(event); } }} onPointerUp={release} onPointerCancel={event => { release(event); draw(-.18,.08); }}>
    <span className="depth-card">
      <span className="depth-original"><img ref={originalImage} src={src} alt={photo.alt} width={photo.width} height={photo.height} loading={priority || full ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} draggable={false} onLoad={() => setImageReady(true)} /></span>
      <span className="depth-backplate" aria-hidden="true"><span className="depth-scenery"><span className="depth-halo" /><span className="depth-orbit" /><span className="depth-dust">✦</span></span></span>
      <span className="depth-frame" aria-hidden="true" />
      <span className="depth-subject" aria-hidden="true"><img src={src} alt="" width={photo.width} height={photo.height} style={photo.file === "4781" ? { maskImage: 'var(--subject-mask), linear-gradient(white,white)', maskMode: 'luminance,alpha', maskSize: '100% 100%,14% 23%', maskPosition: '0 0,40.7% 67.5%', maskComposite: 'add' } : { maskMode: photo.file === "4779" ? "alpha" : "luminance" }} loading={priority || full ? "eager" : "lazy"} decoding="async" draggable={false} /></span>
      <span className="depth-front-edge" aria-hidden="true" /><span className="depth-gloss" aria-hidden="true" />
    </span>
  </span>;
}

