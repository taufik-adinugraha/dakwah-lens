/**
 * A text cut at its hyphenated words, "Al-Qur'an" or "orang-orang", which must stay on one line: every
 * second piece is such a word, with what is written against it ("izin-Nya.").
 */
export const pieces = (text: string): string[] => text.split(/(\S*[\p{L}\p{N}]-[\p{L}\p{N}]\S*)/u);
