/** The two times of the dzikir, without their texts (`./dzikir`), for what only needs to lead there. */
export const TIMES = ["pagi", "petang"] as const;
export type Time = (typeof TIMES)[number];

export const dzikirPath = (time: Time) => `/doa/dzikir-${time}`;

/** The lantern of each: gold for the morning, violet for the evening (public/langit). */
export const LAMP: Record<Time, string> = { pagi: "lentera-kuning", petang: "lentera-ungu" };
