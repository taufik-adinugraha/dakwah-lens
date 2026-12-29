import { slugifyGroup } from "@/lib/dashboard-metrics";

/** The word a theme is known by under its object. Taken from its own name, which is too long there. */
const SHORT: Record<string, string> = {
  "sosial-keluarga": "Keluarga",
  "konflik-geopolitik": "Geopolitik",
  "patologi-sosial-digital": "Patologi Sosial",
};

/** "Pendidikan & SDM" → "Pendidikan". */
export const shortName = (group: string) => SHORT[slugifyGroup(group)] ?? group.split(/\s*[&,]\s*/)[0];
