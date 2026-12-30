/** The word a theme is known by under its object. Taken from its own name, which is too long there. */
const SHORT: Record<string, string> = {
  "Sosial & Keluarga": "Keluarga",
  "Konflik & Geopolitik": "Geopolitik",
  "Patologi Sosial Digital": "Patologi Sosial",
};

/** "Pendidikan & SDM" → "Pendidikan". */
export const shortName = (group: string) => SHORT[group] ?? group.split(/\s*[&,]\s*/)[0];
