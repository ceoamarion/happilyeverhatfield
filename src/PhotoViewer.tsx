"use client";
import { useEffect, useId, useRef, useState } from "react";
import DepthPhoto from "./DepthPhoto";
import type { WeddingPhoto } from "./photo-data";
import { useSiteMotion } from "./SiteEffects";
import { PhoneTiltControls, usePhoneTilt } from "./PhoneTilt";

export default function PhotoViewer({ photos, selected, onSelect, onClose }: { photos: WeddingPhoto[]; selected: number | null; onSelect: (index: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{x:number;y:number}|null>(null);
  const [original, setOriginal] = useState(false);
  const [depth, setDepth] = useState(85);
  const { enabled } = useSiteMotion();
  const { input: tiltInput, status: tiltStatus } = usePhoneTilt();
  const titleId = useId();
  const open = selected !== null;
  const photo = photos[selected ?? 0];
  const flat = original || !enabled;
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const previous = document.body.style.overflow;
    element.showModal(); document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = previous; };
  }, [open]);
  function move(direction:number) { onSelect(((selected ?? 0) + direction + photos.length) % photos.length); }
  return <dialog ref={dialog} className="photo-dialog depth-dialog" aria-labelledby={titleId} onCancel={onClose} onClick={event => { if(event.target === event.currentTarget) onClose(); }} onKeyDown={event => {
    if ((event.target as HTMLElement).closest("input")) return;
    if(event.key === "ArrowRight") { event.preventDefault(); move(1); }
    if(event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
  }}>
    <div className="photo-viewer">
      <div className="photo-toolbar"><span>Christian & Jadore</span><button className="photo-close" type="button" onClick={onClose} autoFocus>Close <span aria-hidden="true">×</span></button></div>
      <div className="depth-options"><div className="depth-switch" role="group" aria-label="Photo view"><button type="button" aria-pressed={!original} onClick={() => setOriginal(false)}>3D view</button><button type="button" aria-pressed={original} onClick={() => setOriginal(true)}>Original</button></div><label className="depth-slider">Depth<input aria-label="Photo depth" type="range" min="0" max="100" step="5" value={depth} disabled={flat} onChange={event => setDepth(Number(event.target.value))} /></label></div>
      {open && <PhoneTiltControls disabled={flat} />}
      <div className={`photo-stage depth-stage${tiltInput ? " has-tilt-controls" : ""}`} onTouchStart={event => { if(flat) touchStart.current={x:event.changedTouches[0].clientX,y:event.changedTouches[0].clientY}; }} onTouchEnd={event => {
        const start=touchStart.current; touchStart.current=null; if(!flat || !start) return;
        const dx=event.changedTouches[0].clientX-start.x,dy=event.changedTouches[0].clientY-start.y;
        if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)) move(dx<0?1:-1);
      }}>
        {open && <DepthPhoto key={photo.file} photo={photo} full drag flat={flat} depth={depth/100} />}
      </div>
      <div className="photo-caption" aria-live="polite"><h2 id={titleId}>{photo.caption}</h2><p>{(selected ?? 0)+1} of {photos.length}</p></div>
      <p className="depth-instruction">{!enabled ? "Effects are paused. Your original photo is shown." : original ? "Original photograph · Swipe to browse" : tiltStatus === "active" ? "Tilt your phone or drag the photo. Recenter to reset." : "Move or drag the photo to explore its depth."}</p>
      <div className="photo-controls"><button type="button" onClick={() => move(-1)}>Previous photo</button><span>{flat ? "Use arrow keys to browse" : "Focus the photo to tilt with arrow keys"}</span><button type="button" onClick={() => move(1)}>Next photo</button></div>
    </div>
  </dialog>;
}
