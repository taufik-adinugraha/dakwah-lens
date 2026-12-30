import { describe, expect, it } from "vitest";

import { isInsulting } from "./insulting-title";

describe("titles the public lists leave out", () => {
  it.each([
    // one group calls another heretical
    "MUI Nyatakan Ajaran LDII Sesat dan Menyesatkan, Minta Kejagung-Polri Bertindak",
    "MUI Nyatakan LDII Sesat",
    "Mengapa MUI Mengeluarkan Fatwa Sesat kepada LDII? Ini Isi Dokumennya",
    "Sejarah LDII yang Dinyatakan Sesat oleh MUI",
    "Kenapa Syi'ah itu sesat?",
    // an insult right behind a name
    "TerNyata‼️ apa yg di bilang Alwi Segaf bahwa MUI setan bisa jadi benar #mui #pbnu",
    "KETIKA GURU ISLAM BILANG, ORANG KRISTEN ITU KAFIR",
    "Siapakah Kiai Penjilat Itu??",
    "Presiden pikun makin ngawur",
    // name-calling whoever it is for
    "Dasar munafik!",
    "Program goblok ini harus dihentikan",
    "Kadrun lagi, kadrun lagi",
    "Ulah antek-antek Yahudi",
  ])("%s", (title) => expect(isInsulting(title)).toBe(true));
});

describe("titles that stay", () => {
  it.each([
    // about insults, without one
    "MUI Jatim Dihina Pengusaha Sound Horeg, Ini Kata LBH GP Ansor",
    "Polisi Tangkap Penyebar Ujaran Kebencian terhadap Warga Ahmadiyah",
    "Kemenag: Jangan Mudah Menuduh Orang Lain Kafir",
    "LDII: Kami Bukan Aliran Sesat",
    "Jangan Mudah Sebut Sesat, Pesan PBNU untuk Dai Muda",
    // heresy without a group: news of a crime
    "Polisi Bongkar Aliran Sesat di Garut, Pimpinannya Cabuli Santri",
    // the same words with a decent use
    "Joko Anwar Bocorkan Poster Terbaru Pengabdi Setan 3",
    "Prediksi Man United vs Bournemouth, Misi Setan Merah",
    "Doa Berlindung dari Godaan Setan",
    "Hukum Bertetangga dengan Orang Kafir",
    "Biadab, Ayah di Bekasi Aniaya Anaknya",
    "China Gila-gilaan Bangun Kereta Cepat",
    "Warga Tersesat di Gunung Slamet, Polisi Turun Tangan",
    "Prabowo: Jangan Percaya Antek-antek Asing",
    "Tetangga Saya LDII, Harus Bagaimana?",
    "",
  ])("%s", (title) => expect(isInsulting(title)).toBe(false));
});
