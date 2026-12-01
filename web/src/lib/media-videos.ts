/**
 * The weekly videos shown on /media/video, newest first. Each is a YouTube
 * upload on the Dakwah-Lens channel, embedded with the privacy-enhanced
 * player (youtube-nocookie.com, allowed by frame-src in next.config.ts).
 *
 * Adding a video: put its YouTube id (the part after /shorts/ or ?v=) at
 * the top, with the title and the short description from its
 * metadata.md (~/Documents/SuksesBerkah/dakwah-lens-videos/), then deploy.
 * The videos are in Indonesian, so the title and blurb are not translated.
 */
export type MediaVideo = {
  /** YouTube video id, 11 characters. */
  youtubeId: string;
  title: string;
  /** One or two sentences: what the video explains. */
  blurb: string;
  /** Monday of the week the video is about, YYYY-MM-DD. A video about the site itself (no week)
   *  leaves it out and names its subject in `about` instead. */
  week?: string;
  /** For a video about Dakwah-Lens or Belajar rather than a week's news: the card's small label. */
  about?: string;
  /** Vertical (Shorts, 9:16) or wide (16:9). */
  shape: "vertical" | "wide";
};

export const MEDIA_VIDEOS: MediaVideo[] = [
  {
    youtubeId: "G0N9sTKBaCg",
    title: "Tahukah Kamu? Mikroplastik",
    blurb:
      "Partikel plastik sudah ditemukan di darah 17 dari 22 orang sehat. Dari mana datangnya, kenapa kresek daur ulang tidak untuk membungkus makanan siap santap, dan amal kecil yang Allah syukuri.",
    about: "Tahukah Kamu?",
    shape: "vertical",
  },
  {
    youtubeId: "HLKk9377fh8",
    title: "Kenapa Kiblat Pernah Menghadap Baitul Maqdis?",
    blurb:
      "Setelah hijrah, selama 16 bulan Nabi ﷺ dan para sahabat salat menghadap Baitul Maqdis. Kenapa kiblat sempat ke sana, bagaimana para sahabat berputar di tengah salat, dan pelajaran tentang bersegera menjalankan perintah Allah.",
    about: "Sirah Singkat",
    shape: "vertical",
  },
  {
    youtubeId: "ukdmzbrLGms",
    title: "Tahukah Kamu? Seleksi CPNS",
    blurb:
      "Seleksi CPNS 2026 diperkirakan diikuti sekitar 3 juta orang untuk sekitar 154 ribu formasi. Kenapa jalan pintas berbayar itu penipuan, dan kenapa takdir bukan alasan untuk tidak berusaha.",
    about: "Tahukah Kamu?",
    shape: "vertical",
  },
  {
    youtubeId: "jGSlhTQlZBc",
    title: "Apa Itu Dakwah-Lens?",
    blurb:
      "Apa yang dibutuhkan umat pekan ini, dan apa dalilnya? Cara Dakwah-Lens membaca berita, memilahnya ke 14 tema, dan menerbitkan briefing setiap Kamis dengan 8 bahan siap pakai, dalilnya diambil dari kitab.",
    about: "Tentang Dakwah-Lens",
    shape: "vertical",
  },
  {
    youtubeId: "69AP9M8Kxd0",
    title: "Berapa Kata di Dalam Al-Qur'an?",
    blurb:
      "Al-Qur'an memuat lebih dari 77.000 kata, tapi kata dasarnya hanya 4.832, dan 60 kata yang paling sering muncul sudah mencakup separuhnya. Cara mulai memahaminya di Belajar, 10 kata sekali belajar.",
    about: "Tentang Belajar",
    shape: "vertical",
  },
  {
    youtubeId: "3Eu5n4gqGEM",
    title: "Kenapa Banjir Datang di Akhir Tahun?",
    blurb:
      "Banjir sudah datang, padahal puncak musim hujan secara umum baru Desember sampai Februari. Kenapa hujan datang di akhir tahun, kenapa arus yang tampak tenang bisa menyeret kita, dan doa Rasulullah ﷺ saat hujan membawa bahaya.",
    week: "2026-11-23",
    shape: "vertical",
  },
  {
    youtubeId: "HFwVVbLqPY8",
    title: "Kenapa Badak Jawa Mau Dipindah?",
    blurb:
      "Badak Jawa tinggal kurang dari seratus ekor, semuanya di Ujung Kulon. Kenapa ada wacana memindahkan sebagian, kenapa banyak yang menolak, dan pesan Islam tentang menjaga satwa.",
    week: "2026-11-23",
    shape: "vertical",
  },
];

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The list with malformed ids dropped, so a typo can never embed a broken frame. */
export function mediaVideos(): MediaVideo[] {
  return MEDIA_VIDEOS.filter((v) => YOUTUBE_ID.test(v.youtubeId));
}
