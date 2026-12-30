/**
 * The videos of /media/video, newest first. Each has a page of its own there,
 * played with the privacy-enhanced player (youtube-nocookie.com, allowed by
 * frame-src in next.config.ts).
 *
 * Since 2026-12-01 the list comes from the Dakwah-Lens channel's public
 * YouTube feed, so a new upload appears by itself within an hour, with no
 * deploy (owner: "everytime we add new video we need to restart the
 * server?"). Before that every video was typed in below and needed a deploy.
 *
 * From the feed, each video gets:
 *   - its title; a series named after " | " ("… | Sirah Singkat") or at the
 *     start ("Tahukah Kamu? …") leaves the title and becomes its `series`.
 *     Without one it is news ("kabar");
 *   - its description's first paragraph as the blurb;
 *   - vertical when YouTube links it as a Short.
 *
 * CURATED below replaces what the feed says about a video: a better title or
 * blurb, another series, its place in the atlas, its topics. It is also the
 * whole list when YouTube cannot be reached. HIDDEN keeps an upload off the
 * page. Both still need a deploy.
 *
 * The feed holds a channel's latest 15 uploads, so a video that is not in
 * CURATED leaves the site when 15 newer ones are up: add each new video here
 * within about two weeks, with `sources` word for word as its pinned comment
 * names them (without the link to this site). Older curated videos are listed
 * after the feed.
 * While the feed holds fewer than 15 it is the whole channel, and a curated
 * video missing from it was taken down and is not shown.
 *
 * The videos are in Indonesian, so the title and blurb are not translated.
 */
import { cached } from "@/lib/stale-while-revalidate";
import { type Series, type VideoCard, YOUTUBE_ID } from "@/lib/video";

export type MediaVideo = VideoCard & {
  /** One or two sentences: what the video explains. */
  blurb: string;
  /** The sources, word for word as in the comment pinned under the video. */
  sources?: string;
};

/** The Dakwah-Lens channel, youtube.com/@dakwahlens. */
export const CHANNEL_ID = "UCKVgUgirFlpWDYbTECkNmXw";
export const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

/** How long a copy of the feed counts as fresh: a new upload shows at most this late. */
export const MEDIA_FEED_TTL_MS = 60 * 60 * 1000;

/** YouTube returns a channel's latest 15 uploads; fewer means the feed is the whole channel. */
export const FEED_SIZE = 15;

/** How a series' name begins, after " | " in a title or at its start. */
const SERIES_NAMES: Array<[Series, string]> = [
  ["sirah", "Sirah"],
  ["tahukah", "Tahukah Kamu?"],
  ["nikmat", "Nikmat Mana"],
  ["kabar", "Kabar Pekan Ini"],
];
const seriesNamed = (label: string) => SERIES_NAMES.find(([, name]) => label.startsWith(name))?.[0];
/** A series named at the start of a title rather than after " | ". */
const TITLE_PREFIX = /^(Tahukah Kamu\?|Sirah Singkat:)\s+/;

/** Uploads to keep off the page (a test upload, a video withdrawn from the site). */
export const HIDDEN: string[] = [];

/** Places of the atlas that more than one video is about. */
const MAKKAH = { id: "makkah", name: "Makkah" };
const MADINAH = { id: "madinah", name: "Madinah" };

export const CURATED: MediaVideo[] = [
  {
    youtubeId: "IdojE6VOaMk",
    title: "Para Paman Nabi: Bisakah Nabi Memberi Hidayah?",
    blurb:
      "Putra-putra Abdul Muthalib satu keluarga, tetapi jalannya berbeda-beda: Abu Thalib, Abu Lahab, Hamzah, dan Al-'Abbas. Bisakah seorang nabi memberi hidayah kepada pamannya sendiri?",
    series: "sirah",
    published: "2026-12-25T22:56:10+00:00",
    place: MAKKAH,
    topics: ["quraisy"],
    shape: "vertical",
  },
  {
    youtubeId: "W927M4I_sTE",
    title: "Hajar Aswad Pernah Hilang Hampir 22 Tahun",
    blurb:
      "Dari 317 sampai 339 Hijriah, Hajar Aswad tidak ada di Ka'bah. Siapa yang mengambilnya, dan bagaimana batu itu bisa kembali?",
    sources:
      "Sumber: Ibnu Katsir, al-Bidayah wan-Nihayah (tahun 317 dan 339 H); Sirah Ibnu Hisyam (riwayat Ibnu Ishaq); HR. al-Bukhari no. 1612-1613; Saudipedia. Dalil: QS. Ali 'Imran: 31; HR. Muslim no. 1270. Peta: NASA Blue Marble, NOAA ETOPO. Model unta: Poly by Google (poly.pizza), CC BY 3.0.",
    series: "tahukah",
    published: "2026-12-24T22:31:13+00:00",
    place: { id: "ahsa", name: "al-Ahsa" },
    topics: ["makkah", "kabah"],
    shape: "vertical",
  },
  {
    youtubeId: "hNg2lK8Keyg",
    title: "Keluar Rumah Harus Panjat Tangga, Ada Apa di Nganjuk?",
    blurb:
      "Di Nganjuk, sepasang lansia harus memanjat tangga untuk keluar dari rumahnya, karena jalannya ditutup kayu. Pada 23 Desember 2026 kedua pihak sepakat batas tanahnya diukur ulang, dan soal lebar jalan ternyata ada haditsnya.",
    series: "kabar",
    published: "2026-12-23T23:49:03+00:00",
    shape: "vertical",
  },
  {
    youtubeId: "0YrEbdSHzrI",
    title: "Perisai yang Tak Pernah Kamu Lihat: Medan Magnet Bumi",
    blurb:
      "Medan magnet lahir dari lautan besi cair di inti Bumi, dan melindungi kita dari angin Matahari. Tak terlihat dan tak terasa, tapi sejak kita lahir tak sedetik pun ia berhenti.",
    series: "nikmat",
    published: "2026-12-22T22:41:19+00:00",
    topics: ["bumi"],
    shape: "vertical",
  },
  {
    youtubeId: "yGLFYV_H1u8",
    title: "Madinah Dulu Bernama Yatsrib: Kenapa Diganti?",
    blurb:
      "Nama Yatsrib sudah tercatat lebih dari 1.000 tahun sebelum hijrah, dan di Al-Qur'an hanya muncul sekali. Dari mana nama itu, dan kenapa diganti menjadi Madinah?",
    sources:
      "Rujukan: HR. Muslim no. 1382; QS. Al-Ahzab: 13 (Tafsir Ibnu Katsir); QS. Al-Hujurat: 11; Imam an-Nawawi, Syarh Shahih Muslim; prasasti Nabonidus (Iatribu). Peta: NASA Blue Marble.",
    series: "sirah",
    published: "2026-12-21T22:34:35+00:00",
    place: MADINAH,
    topics: ["hijrah"],
    shape: "vertical",
  },
  {
    youtubeId: "zCy5CPyz9g0",
    title: "Harta Viking di Swedia Bertuliskan Nama Allah",
    blurb:
      "Di sebuah ladang di Pulau Gotland terkubur sekitar 14.000 keping koin, hampir semuanya dirham, uang perak dari negeri Muslim. Siapa yang membawanya ke Swedia, dan mengapa ditinggalkan?",
    sources:
      "Sumber: Museum Sejarah Swedia (Historiska museet), Universitas Oxford, IJMES, majalah Archaeology. Foto koin: American Numismatic Society (contoh sejenis, bukan dari harta itu). Dalil: QS. An-Nur: 37, HR. Muslim no. 2959.",
    series: "tahukah",
    published: "2026-12-20T22:44:13+00:00",
    place: { id: "gotland", name: "Gotland" },
    shape: "vertical",
  },
  {
    youtubeId: "XzYGk9qYcZY",
    title: "Label Premium, Isinya Beras Patah",
    blurb:
      "Beras berlabel premium dari Bangkalan, Madura, ternyata mutunya di bawah medium setelah diuji di laboratorium, kata Polda Jawa Timur. Bagaimana mengenali beras yang sesuai labelnya, dan bagaimana menjual barang yang ada kekurangannya?",
    series: "kabar",
    published: "2026-12-19T22:46:44+00:00",
    topics: ["dagang"],
    shape: "vertical",
  },
  {
    youtubeId: "024Uq2NxWF4",
    title: "Hatimu Bisa Tumbuh Lagi, Walau Lebih dari Separuhnya Diangkat",
    blurb:
      "Pada pendonor yang memberikan lebih dari separuh hatinya, sisanya membesar hampir dua kali lipat dalam sekitar 10 hari. Karena itu, satu hati bisa dibagi untuk dua orang.",
    sources:
      "Sumber: NHS Organ Donation, Nadalin dkk. 2004, Michalopoulos 2007, NIDDK (NIH), OpenStax Anatomy & Physiology, MedlinePlus (NIH), García Martínez & Bendjelid 2018, Kemenkes, Lalisang dkk. 2023. Dalil: QS. Ar-Rahman: 13.",
    series: "nikmat",
    published: "2026-12-18T22:39:33+00:00",
    topics: ["tubuh"],
    shape: "vertical",
  },
  {
    youtubeId: "dDKx0Le3Ri4",
    title: "2 Juta Liter Sehari, Kenapa Air Zamzam Tidak Habis?",
    blurb:
      "Di musim haji, air Zamzam yang diminum bisa mencapai 2 juta liter sehari. Dari mana airnya diisi ulang, bagaimana pengambilannya dijaga, dan kisah Siti Hajar yang tetap berlari.",
    series: "tahukah",
    published: "2026-12-17T22:28:19+00:00",
    place: MAKKAH,
    topics: ["kabah"],
    shape: "vertical",
  },
  {
    youtubeId: "DT4FA5fBk98",
    title: "Gajah yang Menolak Masuk Makkah",
    blurb:
      "Gajah yang dibawa untuk merobohkan Ka'bah justru berlutut, dan tak mau melangkah ke Makkah. Kisah Abrahah, Abdul Muthalib, dan burung-burung dalam surah Al-Fil.",
    sources:
      "Sumber: Sirah Ibnu Hisyam (riwayat Ibnu Ishaq); Tafsir Ibnu Katsir (surah Al-Fil). Dalil: QS. Al-Fil: 1-5. Peta: NASA Blue Marble, NOAA ETOPO. Model gajah: elkiotbear (poly.pizza), CC BY 3.0.",
    series: "sirah",
    published: "2026-12-16T22:02:08+00:00",
    place: MAKKAH,
    topics: ["kabah", "quraisy"],
    shape: "vertical",
  },
  {
    youtubeId: "x8Dixa5VpeE",
    title: "Saat Layar Jadi Pengasuh: Peringatan dari RSJ Menur Surabaya",
    blurb:
      "RSJ Menur Surabaya mencatat 590 kasus terkait pornografi pada pasien anak dan remaja, dari Januari sampai Oktober 2026. Bagaimana semua ini bermula, dan apa yang bisa dilakukan keluarga?",
    series: "kabar",
    published: "2026-12-15T22:20:15+00:00",
    topics: ["anak"],
    shape: "vertical",
  },
  {
    youtubeId: "h7EywuMKuyw",
    title: "Apa yang Terjadi Jika Bulan Hilang?",
    blurb:
      "Tanpa Bulan, pasang-surut laut akan jauh lebih kecil. Padahal pasang-surut yang membuat air laut keluar-masuk hutan bakau, dan ada makhluk laut yang mengikuti irama Bulan.",
    series: "nikmat",
    published: "2026-12-14T22:21:19+00:00",
    topics: ["bumi"],
    shape: "vertical",
  },
  {
    youtubeId: "awvIMchx85A",
    title: "Madinah di Utara, Kenapa Hijrah ke Selatan Dulu?",
    blurb:
      "Madinah ada di utara Makkah, tapi Nabi ﷺ dan Abu Bakar justru berjalan ke selatan dulu, ke Gua Tsur. Tiga malam bersembunyi, menyusuri pesisir Laut Merah, lalu tiba di Quba.",
    series: "sirah",
    published: "2026-12-13T22:18:53+00:00",
    place: MADINAH,
    topics: ["hijrah"],
    shape: "vertical",
  },
  {
    youtubeId: "SQcd5WKlrgE",
    title: "Umur 11, Imam Bukhari Membetulkan Gurunya",
    blurb:
      "Umur 11 tahun, Imam Bukhari berani membetulkan gurunya yang keliru menyebut satu nama perawi. Lalu perjalanannya mencari hadits, sampai lahir Shahih Bukhari yang ia susun selama 16 tahun.",
    series: "tahukah",
    published: "2026-12-12T20:42:14+00:00",
    place: { id: "bukhara", name: "Bukhara" },
    shape: "vertical",
  },
  {
    youtubeId: "t4T-5oMqmiY",
    title: "Jembatan Itu Hanyut Lagi: Desa-desa di Gayo, Aceh Terputus Banjir Bandang",
    blurb:
      "Jembatan darurat di Ketol, Aceh Tengah, hanyut lagi pada 8 Desember 2026, dan desa-desa di seberangnya kembali terputus. Kenapa jembatan yang baru dibangun bisa hanyut, dan bagaimana warga saling menolong?",
    series: "kabar",
    published: "2026-12-11T22:28:48+00:00",
    topics: ["banjir"],
    shape: "vertical",
  },
  {
    youtubeId: "rjJJORA_0NQ",
    title: "Ginjalmu Menyaring ±9 Galon Cairan dari Darah Setiap Hari",
    blurb:
      "Ginjal menyaring sekitar 9 galon cairan dari darah setiap hari, tapi yang jadi air seni cuma 1-2 liter. Ke mana sisanya, dan apa jadinya kalau kedua ginjal gagal?",
    series: "nikmat",
    published: "2026-12-10T13:59:37-08:00",
    topics: ["tubuh"],
    shape: "vertical",
  },
  {
    youtubeId: "AA0UPPxqB_s",
    title: "4 Bulan Suci, Kenapa Rajab Menyendiri?",
    blurb:
      "Tiga dari empat bulan suci berurutan, sedangkan Rajab sendirian. Kenapa, dan apa yang bisa kita lakukan di bulan ini?",
    series: "tahukah",
    published: "2026-12-09T13:52:39-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "mmoRcinDZsk",
    title: "3 Hari Tanpa Tahu-Tempe di Jakarta? Kenapa Kedelai Makin Mahal",
    blurb:
      "Para pelaku usaha tahu dan tempe di Jakarta berencana mogok produksi 14-16 Desember 2026. Kenapa kedelai makin mahal, dan apa yang bisa kita lakukan sebagai pembeli dan penjual?",
    sources:
      "Sumber: CNBC Indonesia, Kompas.com, detikFinance, detikJabar, Tribun Kaltim, Tribunnews, Banjarmasin Post, Wartakotalive. Dalil: HR. Muslim no. 1532, HR. Muslim no. 1605, QS. Al-Ma'idah: 2.",
    series: "kabar",
    published: "2026-12-08T16:30:58-08:00",
    topics: ["dagang"],
    shape: "vertical",
  },
  {
    youtubeId: "ydmq1LWzM20",
    title: "Hijrah Pertama Bukan ke Madinah: Kenapa ke Habasyah?",
    blurb:
      "Hijrah pertama umat Islam menyeberangi Laut Merah ke Habasyah, negeri seorang raja Nasrani. Kenapa ke sana, dan bacaan apa yang membuat sang raja menangis?",
    sources:
      "Sumber: HR. Muslim no. 951, 952, 2502–2503, HR. al-Bukhari no. 3872, 3877, 3905, QS. An-Nahl: 41, Tafsir Ibnu Katsir, Sirah Ibnu Hisyam, al-Bidayah wan-Nihayah. Kisah utusan Quraisy dan jumlah rombongan menurut riwayat sirah.",
    series: "sirah",
    published: "2026-12-07T13:05:02-08:00",
    place: { id: "habasyah", name: "Habasyah" },
    topics: ["hijrah", "quraisy"],
    shape: "vertical",
  },
  {
    youtubeId: "KL1FdMQRWvg",
    title: "Otakmu Cuma 2% Berat Badan, Tapi Pakai Seperlima Oksigen Tubuhmu",
    blurb:
      "Kita bernapas lebih dari 17.000 kali sehari, bahkan saat tidur, tanpa pernah menghitungnya. Bagaimana oksigen diantar sampai ke otak, dan dari mana asalnya?",
    sources:
      "Sumber: NIH, NASA, American Lung Association, jurnal PNAS & PLoS Biology. Dalil: QS. Ar-Rahman: 13.",
    series: "nikmat",
    published: "2026-12-06T23:07:35-08:00",
    topics: ["tubuh"],
    shape: "vertical",
  },
  {
    youtubeId: "5aXVJrpdC9A",
    title: "Benarkah Kerusuhan Papua Dipicu Satu Kabar Bohong? Periksa Dulu, Baru Teruskan",
    blurb:
      "Polisi menduga kerusuhan di sejumlah daerah di Papua dipicu kabar bohong tentang 18 mahasiswa. Kenapa kabar bohong begitu mudah menyebar, dan apa yang perlu ditanyakan sebelum meneruskannya?",
    sources:
      "Angka per 4 Desember. Sumber: CNN Indonesia, Detik, Tribunnews. Dalil: QS. Al-Hujurat: 6, QS. Al-Ma'idah: 32, HR. Muslim (Muqaddimah).",
    series: "kabar",
    published: "2026-12-05T16:06:31-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "btgI1_fCp7A",
    title: "Ke Mana Rasulullah ﷺ Setiap Sabtu?",
    blurb:
      "Setiap Sabtu, ada satu tempat yang didatangi Rasulullah ﷺ. Di mana tempatnya, dan kenapa harinya disebut Sabtu?",
    sources:
      "Sumber: HR. al-Bukhari no. 1193, HR. Muslim no. 783 & 1399, QS. An-Naba': 9, Tafsir Ibnu Katsir, Sirah Ibnu Hisyam.",
    series: "tahukah",
    published: "2026-12-04T14:50:07-08:00",
    place: MADINAH,
    topics: ["masjid"],
    shape: "vertical",
  },
  {
    youtubeId: "al8jJcFvw0s",
    title: "Batang Kurma yang Menangis di Masjid Nabawi",
    blurb:
      "Saat Rasulullah ﷺ naik ke mimbar yang baru, batang kurma di dekat tempat beliau biasa berkhutbah terdengar menangis seperti anak kecil. Kenapa kayu itu menangis?",
    sources:
      "Sumber: HR. al-Bukhari no. 918, 2095, 3583-3585, HR. Muslim no. 850, QS. Al-Isra': 44, Ibnu Katsir.",
    series: "tahukah",
    published: "2026-12-03T02:33:03-08:00",
    place: MADINAH,
    topics: ["masjid"],
    shape: "vertical",
  },
  {
    youtubeId: "Snz-SSqQBNE",
    title: "Emas di Ujung Nyawa: Tragedi Tambang Ilegal Pongkor",
    blurb:
      "Pada 23 November 2026, 27 penambang terjebak di dua lubang tambang emas ilegal di Pongkor, Bogor, saat sungai meluap. Apa yang membuat mereka mau turun ke sana, dan kenapa lubang terus digali?",
    sources:
      "Angka per 30 November. Sumber: CNN Indonesia, Detik, Antara, RRI, dll. Dalil: QS. An-Nisa: 29, QS. Hud: 6, HR. Muslim no. 2699.",
    series: "kabar",
    published: "2026-12-01T18:31:07-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "7kezAvEc6K8",
    title: "Menonton, atau Menolong? Saat Bullying di Depan Kita",
    blurb:
      "Seorang siswi di Kota Malang meninggal dunia pada 25 November 2026, setelah diduga dianiaya. Apa yang bisa kita lakukan saat melihat bullying di depan mata, terutama bila tak berdaya menghentikannya?",
    sources:
      "Sumber: CNN Indonesia, Detik, Kumparan, Tribunnews, dll. Dalil: QS. Al-Hujurat: 11, QS. Al-Ma'idah: 8, HR. Muslim no. 49 & 2584.",
    series: "kabar",
    published: "2026-12-01T18:16:06-08:00",
    topics: ["anak"],
    shape: "vertical",
  },
  {
    youtubeId: "PB-QxrMh8Jw",
    title: "Hari Guru: Seumur Hidup, Bukan Setahun Sekali",
    blurb:
      "Seorang guru honorer madrasah di Sukabumi diberitakan berjalan kaki sekitar 12 km setiap hari untuk mengajar. Apa yang membuat para guru bertahan, dan bagaimana kita memuliakan mereka?",
    sources:
      "Sumber: detikJabar, Tribun Jabar, Tribun Medan. Dalil: QS. Al-Mujadilah: 11, HR. Muslim no. 1631, Ibnu Jama'ah (Tadzkiratus Sami').",
    series: "kabar",
    published: "2026-12-01T17:48:28-08:00",
    topics: ["anak"],
    shape: "vertical",
  },
  {
    youtubeId: "G0N9sTKBaCg",
    title: "Partikel Plastik Ditemukan di Darah Manusia",
    blurb:
      "Partikel plastik sudah ditemukan di darah 17 dari 22 orang sehat. Dari mana datangnya, kenapa kresek daur ulang tidak untuk membungkus makanan siap santap, dan amal kecil yang Allah syukuri.",
    sources:
      "Sumber: NOAA, BPOM, jurnal Environment International & ES&T. Dalil: QS. Ar-Rum: 41, QS. Al-Baqarah: 168, HR. Muslim no. 35 & 1914.",
    series: "kabar",
    published: "2026-11-30T18:30:04-08:00",
    topics: ["alam"],
    shape: "vertical",
  },
  {
    youtubeId: "HLKk9377fh8",
    title: "Kenapa Kiblat Pernah Menghadap Baitul Maqdis?",
    blurb:
      "Setelah hijrah, selama 16 bulan Nabi ﷺ dan para sahabat salat menghadap Baitul Maqdis. Kenapa kiblat sempat ke sana, bagaimana para sahabat berputar di tengah salat, dan pelajaran tentang bersegera menjalankan perintah Allah.",
    sources:
      "Sumber: HR. Muslim no. 525 & 526, HR. al-Bukhari no. 40 & 399, QS. Al-Baqarah: 142-144, Tafsir Ibnu Katsir. Arah kiblat sebelum hijrah ada beda pendapat ulama.",
    series: "sirah",
    published: "2026-11-30T17:59:11-08:00",
    place: { id: "baitulmaqdis", name: "Baitul Maqdis" },
    topics: ["kabah", "madinah"],
    shape: "vertical",
  },
  {
    youtubeId: "ukdmzbrLGms",
    title: "Seleksi CPNS: 1 dari 20 yang Lolos",
    blurb:
      "Seleksi CPNS 2026 diperkirakan diikuti sekitar 3 juta orang untuk sekitar 154 ribu formasi. Kenapa jalan pintas berbayar itu penipuan, dan kenapa takdir bukan alasan untuk tidak berusaha.",
    sources:
      "Sumber: BKN & Kementerian PANRB. Dalil: HR. Muslim no. 102, 2647, 2664.",
    series: "kabar",
    published: "2026-11-29T22:40:27-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "jGSlhTQlZBc",
    title: "Apa Itu Dakwah-Lens?",
    blurb:
      "Apa yang dibutuhkan umat pekan ini, dan apa dalilnya? Cara Dakwah-Lens membaca berita, memilahnya ke 14 tema, dan menerbitkan briefing setiap Kamis dengan 8 bahan siap pakai, dalilnya diambil dari kitab.",
    sources:
      "Data dari dakwah-lens.id per 26 November. Dalil: QS. An-Nahl: 125, HR. Muslim no. 1893.",
    series: "tentang",
    published: "2026-11-26T04:01:01-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "69AP9M8Kxd0",
    title: "Berapa Kata di Dalam Al-Qur'an?",
    blurb:
      "Al-Qur'an memuat lebih dari 77.000 kata, tapi kata dasarnya hanya 4.832, dan 60 kata yang paling sering muncul sudah mencakup separuhnya. Cara mulai memahaminya di Belajar, 10 kata sekali belajar.",
    sources:
      "Sumber: Quranic Arabic Corpus. Dalil: QS. Yusuf: 2, QS. Al-Qamar: 17, HR. Muslim no. 394.",
    series: "tahukah",
    published: "2026-11-26T03:31:34-08:00",
    shape: "vertical",
  },
  {
    youtubeId: "3Eu5n4gqGEM",
    title: "Kenapa Banjir Datang di Akhir Tahun?",
    blurb:
      "Banjir sudah datang, padahal puncak musim hujan secara umum baru Desember sampai Februari. Kenapa hujan datang di akhir tahun, kenapa arus yang tampak tenang bisa menyeret kita, dan doa Rasulullah ﷺ saat hujan membawa bahaya.",
    sources:
      "Sumber: BMKG, BNPB, Detik, Liputan6, dll. Dalil: QS. Ar-Rum: 48, HR. al-Bukhari no. 1014 & 1032, HR. Muslim no. 71, 898, 899.",
    series: "kabar",
    published: "2026-11-25T01:08:59-08:00",
    topics: ["banjir"],
    shape: "vertical",
  },
  {
    youtubeId: "HFwVVbLqPY8",
    title: "Kenapa Badak Jawa Mau Dipindah?",
    blurb:
      "Badak Jawa tinggal kurang dari seratus ekor, semuanya di Ujung Kulon. Kenapa ada wacana memindahkan sebagian, kenapa banyak yang menolak, dan pesan Islam tentang menjaga satwa.",
    sources:
      "Sumber: CNN Indonesia, Republika, RRI, CNBC Indonesia, dll. Dalil: QS. Al-An'am: 38, QS. Al-A'raf: 56, HR. Muslim no. 2244 & 2245.",
    series: "kabar",
    published: "2026-11-25T01:00:24-08:00",
    topics: ["alam"],
    shape: "vertical",
  },
];

/** One video as the feed describes it. */
export type FeedEntry = {
  youtubeId: string;
  title: string;
  /** ISO time, e.g. 2026-12-01T02:30:04+00:00. */
  published: string;
  link: string;
  description: string;
};

function decodeXml(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(block);
  return m ? decodeXml(m[1]).trim() : "";
}

/** The entries of a YouTube channel feed (Atom), in the feed's order (newest first). */
export function parseFeed(xml: string): FeedEntry[] {
  const out: FeedEntry[] = [];
  for (const block of xml.split("<entry>").slice(1)) {
    const entry = block.split("</entry>")[0];
    const youtubeId = tag(entry, "yt:videoId");
    const published = tag(entry, "published");
    if (!YOUTUBE_ID.test(youtubeId) || Number.isNaN(Date.parse(published))) continue;
    const link = /<link rel="alternate" href="([^"]+)"/.exec(entry)?.[1] ?? "";
    out.push({
      youtubeId,
      title: tag(entry, "title"),
      published,
      link: decodeXml(link),
      description: tag(entry, "media:description"),
    });
  }
  return out;
}

/** The description's first paragraph, no longer than `max` characters, cut at a sentence or a word. */
export function firstParagraph(description: string, max = 280): string {
  const para = (description.split(/\n\s*\n/).find((p) => p.trim()) ?? "").replace(/\s+/g, " ").trim();
  if (para.length <= max) return para;
  const head = para.slice(0, max);
  const stop = head.lastIndexOf(". ");
  if (stop > max / 2) return head.slice(0, stop + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

/** A video from the feed alone, for one CURATED does not describe. */
export function fromFeed(e: FeedEntry): MediaVideo {
  const bar = e.title.lastIndexOf(" | ");
  const label = bar > 0 ? e.title.slice(bar + 3).trim() : (TITLE_PREFIX.exec(e.title)?.[1] ?? "");
  const series = seriesNamed(label);
  return {
    youtubeId: e.youtubeId,
    title: bar > 0 ? e.title.slice(0, bar).trim() : e.title.replace(TITLE_PREFIX, ""),
    blurb: firstParagraph(e.description),
    series: series ?? "kabar",
    ...(label && !series ? { about: label } : {}),
    published: e.published,
    shape: e.link.includes("/shorts/") ? "vertical" : "wide",
  };
}

/** The page's list: the feed's order, CURATED entries in place of the feed's own text. */
export function mergeVideos(
  feed: FeedEntry[],
  curated: MediaVideo[] = CURATED,
  hidden: string[] = HIDDEN,
): MediaVideo[] {
  const byId = new Map(curated.map((v) => [v.youtubeId, v]));
  const out: MediaVideo[] = [];
  const seen = new Set<string>(hidden);
  for (const e of feed) {
    if (seen.has(e.youtubeId)) continue;
    seen.add(e.youtubeId);
    out.push(byId.get(e.youtubeId) ?? fromFeed(e));
  }
  if (feed.length >= FEED_SIZE) {
    for (const v of curated) {
      if (seen.has(v.youtubeId)) continue;
      seen.add(v.youtubeId);
      out.push(v);
    }
  }
  return out.filter((v) => YOUTUBE_ID.test(v.youtubeId));
}

/** CURATED alone, with malformed ids dropped so a typo can never embed a broken frame. */
export function curatedVideos(): MediaVideo[] {
  return CURATED.filter((v) => YOUTUBE_ID.test(v.youtubeId) && !HIDDEN.includes(v.youtubeId));
}

async function loadFeed(): Promise<MediaVideo[]> {
  const res = await fetch(FEED_URL, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`YouTube feed answered ${res.status}`);
  const feed = parseFeed(await res.text());
  if (feed.length === 0) throw new Error("YouTube feed has no videos");
  return mergeVideos(feed);
}

/** The feed, read at most once an hour (stale-while-revalidate.ts: a visitor gets the last copy at
 *  once and a new one is fetched behind the visit). Fails when YouTube cannot be reached and no
 *  copy is held yet. */
function feedVideos(): Promise<MediaVideo[]> {
  return cached("media:videos", loadFeed, {
    ttlMs: MEDIA_FEED_TTL_MS,
    maxStaleMs: 7 * 24 * 3_600_000,
  });
}

/** The list for /media/video. When there is no feed, the page shows CURATED instead of an error. */
export async function mediaVideos(): Promise<MediaVideo[]> {
  try {
    return await feedVideos();
  } catch (err) {
    console.warn(`[media] YouTube feed unavailable, showing the curated list: ${err instanceof Error ? err.message : String(err)}`);
    return curatedVideos();
  }
}

/**
 * The newest `n` uploads, for the home page. Empty when there is no feed: CURATED is not "the
 * newest". The home page does not wait for YouTube longer than `waitMs`; a feed that comes later
 * is there for the next visitor.
 */
export async function newestVideos(n: number, waitMs = 1_500): Promise<MediaVideo[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<MediaVideo[]>((done) => {
    timer = setTimeout(() => done([]), waitMs);
  });
  const feed = feedVideos().catch(() => []);
  return (await Promise.race([feed, late]).finally(() => clearTimeout(timer))).slice(0, n);
}
