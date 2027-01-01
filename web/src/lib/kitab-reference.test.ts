import { describe, expect, it } from "vitest";

import { parseReference, surahName } from "./kitab-reference";

// The names as our own citations print them (quran.json, surah_name_translit).
const OURS = "Al-Faatiha|Al-Baqara|Aal-i-Imraan|An-Nisaa|Al-Maaida|Al-An'aam|Al-A'raaf|Al-Anfaal|At-Tawba|Yunus|Hud|Yusuf|Ar-Ra'd|Ibrahim|Al-Hijr|An-Nahl|Al-Israa|Al-Kahf|Maryam|Taa-Haa|Al-Anbiyaa|Al-Hajj|Al-Muminoon|An-Noor|Al-Furqaan|Ash-Shu'araa|An-Naml|Al-Qasas|Al-Ankaboot|Ar-Room|Luqman|As-Sajda|Al-Ahzaab|Saba|Faatir|Yaseen|As-Saaffaat|Saad|Az-Zumar|Ghafir|Fussilat|Ash-Shura|Az-Zukhruf|Ad-Dukhaan|Al-Jaathiya|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujuraat|Qaaf|Adh-Dhaariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahmaan|Al-Waaqia|Al-Hadid|Al-Mujaadila|Al-Hashr|Al-Mumtahana|As-Saff|Al-Jumu'a|Al-Munaafiqoon|At-Taghaabun|At-Talaaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haaqqa|Al-Ma'aarij|Nooh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyaama|Al-Insaan|Al-Mursalaat|An-Naba|An-Naazi'aat|Abasa|At-Takwir|Al-Infitaar|Al-Mutaffifin|Al-Inshiqaaq|Al-Burooj|At-Taariq|Al-A'laa|Al-Ghaashiya|Al-Fajr|Al-Balad|Ash-Shams|Al-Lail|Ad-Dhuhaa|Ash-Sharh|At-Tin|Al-Alaq|Al-Qadr|Al-Bayyina|Az-Zalzala|Al-Aadiyaat|Al-Qaari'a|At-Takaathur|Al-Asr|Al-Humaza|Al-Fil|Quraish|Al-Maa'un|Al-Kawthar|Al-Kaafiroon|An-Nasr|Al-Masad|Al-Ikhlaas|Al-Falaq|An-Naas".split("|");

describe("a passage named by its number", () => {
  it.each([
    ["Bukhari 1469", { corpus: "bukhari", number: 1469 }],
    ["Sahih al-Bukhari 1469", { corpus: "bukhari", number: 1469 }],
    ["HR. Bukhari no. 1469", { corpus: "bukhari", number: 1469 }],
    ["shahih bukhori nomor 1", { corpus: "bukhari", number: 1 }],
    ["Muslim 2564a", { corpus: "muslim", number: 2564, letter: "a" }],
    ["hr muslim 2564 A", { corpus: "muslim", number: 2564, letter: "a" }],
    ["Sahih Muslim 2564", { corpus: "muslim", number: 2564 }],
    ["Riyad 906", { corpus: "riyad", number: 906 }],
    ["Riyad as-Salihin 906", { corpus: "riyad", number: 906 }],
    ["Riyadhus Shalihin no 906", { corpus: "riyad", number: 906 }],
    ["Riyadush Shalihin 906", { corpus: "riyad", number: 906 }],
    ["Bulugh al-Maram 969", { corpus: "bulugh", number: 969 }],
    ["Bulughul Maram 969", { corpus: "bulugh", number: 969 }],
  ])("%s", (query, ref) => expect(parseReference(query)).toEqual(ref));

  it.each([
    ["QS 2:282", 2, 282, 282],
    ["2:282", 2, 282, 282],
    ["Q.S. 2 : 282", 2, 282, 282],
    ["QS. Al-Baqarah: 282", 2, 282, 282],
    ["Al Baqarah ayat 282", 2, 282, 282],
    ["surat al-baqoroh ayat 282-283", 2, 282, 283],
    ["QS. Al-Waaqia: 17", 56, 17, 17],
    ["Ali Imran 159", 3, 159, 159],
    ["Aal-i-Imraan: 159", 3, 159, 159],
    ["QS Al-Kahfi 10", 18, 10, 10],
    ["yasin 9", 36, 9, 9],
    ["An-Nasr 1", 110, 1, 1],
    ["An-Nas 1", 114, 1, 1],
    ["QS 2:1-286", 2, 1, 10],
  ])("%s", (query, surah, from, to) => expect(parseReference(query)).toEqual({ corpus: "quran", surah, from, to }));

  it("knows every surah under the name our own citations print", () => {
    expect(OURS).toHaveLength(114);
    expect([4, 30, 114, 115].map(surahName)).toEqual(["An-Nisa'", "Ar-Rum", "An-Nas", undefined]);
    OURS.forEach((name, i) =>
      expect(parseReference(`QS. ${name}: 1`), name).toEqual({ corpus: "quran", surah: i + 1, from: 1, to: 1 }),
    );
  });

  it.each(["sabar", "5 waktu shalat", "hadits tentang sabar", "sabar dalam Bukhari", "zakat 2024", "umur 40", "2 282", "115:1", "QS Al-Kahfi", "40 hadits", "sedekah 10 ribu", "Muslim", "Bukhari 12b", "akhir zaman 2026"])(
    "leaves \"%s\" to the search by meaning",
    (query) => expect(parseReference(query)).toBeNull(),
  );
});
