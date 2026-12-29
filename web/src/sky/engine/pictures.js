/* The pictures the engine paints with. A changed picture gets a new name: they are kept for a week by the browser. */
export const GAMBAR = {
  bumiKecil: "/langit/peta-bumi-kecil.webp",
  bumi: "/langit/peta-bumi.webp",
  bumiHalus: "/langit/peta-bumi-halus.webp",
  bumiMalam: "/langit/peta-bumi-malam.webp",
  awanBumi: "/langit/peta-awan-bumi.webp",
  /* clouds: four lights in one picture (direct, edge, sky above, thickness) */
  awan: {
    gumul: "/langit/awan-gumul.webp",
    hampar: "/langit/awan-hampar.webp",
    panjang: "/langit/awan-panjang.webp",
  },
};

/* height of each cloud as part of its width */
export const RASIO_AWAN = { gumul: 0.39, hampar: 0.2886, panjang: 0.1746 };
