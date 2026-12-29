/* The pictures the engine paints with. A changed picture gets a new name: they are kept for a week by the browser. */
export const GAMBAR = {
  bumiKecil: "/belajar/langit/peta-bumi-kecil.webp",
  bumi: "/belajar/langit/peta-bumi.webp",
  bumiHalus: "/belajar/langit/peta-bumi-halus.webp",
  bumiMalam: "/belajar/langit/peta-bumi-malam.webp",
  awanBumi: "/belajar/langit/peta-awan-bumi.webp",
  /* clouds: four lights in one picture (direct, edge, sky above, thickness) */
  awan: {
    gumul: "/belajar/langit/awan-gumul.webp",
    hampar: "/belajar/langit/awan-hampar.webp",
    panjang: "/belajar/langit/awan-panjang.webp",
  },
};

/* height of each cloud as part of its width */
export const RASIO_AWAN = { gumul: 0.39, hampar: 0.2886, panjang: 0.1746 };
