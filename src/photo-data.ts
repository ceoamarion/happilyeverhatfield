export type WeddingPhoto = { file: string; src: string; full: string; caption: string; alt: string; width: number; height: number; subjects: [number, number, number, number][] };
export const mainPhoto: WeddingPhoto = { file: "4779", src: "christian-jadore.jpeg", full: "christian-jadore.jpeg", caption: "Our beautiful beginning", alt: "Christian seated beside Jadore in their navy, red, and white outfits", width: 4033, height: 5712, subjects: [[.35,.57,.25,.42],[.7,.51,.21,.43]] };
export const galleryPhotos: WeddingPhoto[] = [
  { file: "4783", caption: "A little closer", alt: "Christian kisses Jadore on the forehead as they embrace", width: 3808, height: 5712, subjects: [[.35,.55,.33,.54],[.73,.57,.24,.47]] },
  { file: "4780", caption: "Our kind of happiness", alt: "Christian and Jadore smiling together, his arms around her", width: 3808, height: 5711, subjects: [[.31,.53,.31,.5],[.64,.56,.32,.5]] },
  { file: "4786", caption: "Side by side", alt: "Jadore and Christian standing in their coordinated red, navy, and white outfits", width: 3808, height: 5712, subjects: [[.38,.55,.24,.46],[.77,.53,.2,.43]] },
  { file: "4782", caption: "That look of love", alt: "Jadore smiles with her hand resting on Christian’s shoulder", width: 3808, height: 5712, subjects: [[.32,.55,.35,.56],[.77,.56,.28,.52]] },
  { file: "4785", caption: "You & me", alt: "Christian and Jadore facing the camera in an embrace", width: 3362, height: 5712, subjects: [[.31,.52,.34,.54],[.73,.56,.29,.51]] },
  { file: "4781", caption: "The sweetest little moments", alt: "Christian embraces Jadore from behind as they both look down and smile", width: 3808, height: 5712, subjects: [[.35,.51,.29,.52],[.65,.56,.31,.5]] },
].map(photo => ({ ...photo, subjects: photo.subjects as WeddingPhoto["subjects"], src: `moments/${photo.file}.webp`, full: `moments/${photo.file}-full.webp` }));
