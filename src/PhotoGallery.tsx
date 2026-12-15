"use client";

import { useEffect, useRef, useState } from "react";
import DepthPhoto from './DepthPhoto';
import PhotoViewer from './PhotoViewer';
import { useExploreTilt } from './PhoneTilt';
import { galleryPhotos as photos } from './photo-data';


export default function PhotoGallery() {
  const exploreTilt = useExploreTilt();
  const [selected, setSelected] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!section.current || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    const cards = section.current.querySelectorAll(".memory");
    cards.forEach(card => { card.classList.add("reveal-ready"); observer.observe(card); });
    return () => { observer.disconnect(); cards.forEach(card => card.classList.remove("reveal-ready")); };
  }, []);



  return <section id="photos" className="memories" ref={section} aria-labelledby="memories-title">
    <div className="memories-heading">
      <div><p className="eyebrow">A few moments, a whole lot of love</p><h2 id="memories-title">A glimpse of <em>us.</em></h2></div>
      <p>Little moments we’ll always hold close.<br /><span>Open a photograph and explore it in 3D.</span></p>
    </div>
    <div className="memory-grid">
      {photos.map((item, index) => <figure className={`memory memory-${index}`} key={item.file}>
        <button className="memory-open" aria-label={`View photo: ${item.caption}`} onClick={() => { exploreTilt(); setSelected(index); }}>
          <DepthPhoto photo={item} depth={.55} />
          <span className="photo-open-label" aria-hidden="true">Explore in 3D <span>+</span></span>
        </button>
        <figcaption>{item.caption}</figcaption>
      </figure>)}
    </div>
    <div className="memory-note"><span aria-hidden="true">C & J</span><p>One beautiful beginning.</p></div>
    <PhotoViewer photos={photos} selected={selected} onSelect={setSelected} onClose={() => setSelected(null)} />
  </section>;
}
