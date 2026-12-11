-- Where visits to Belajar come from (operator 2026-12-11: "i need this data: Where visitors come from").
-- One row per day and source: how many arrivals (the first page of a visit, the moment 0004 already counts
-- from_main/from_hero) came from it. `source` is one word from the fixed list in src/lib/visit-source.ts
-- (direct, search:google, social:instagram, main, share, other, ...), worked out in the browser from the
-- referrer and the address's utm tags; the route checks it against that list and turns anything else into
-- `other`. No host, no address, no user, session or device: like belajar_visit_counts, this table cannot
-- tell two visitors apart. A reload, Back, a link inside Belajar and a browser that opted out add nothing;
-- Ilmu Waris sends nothing at all.
CREATE TABLE IF NOT EXISTS belajar_visit_sources (
  day       date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  source    text NOT NULL,
  arrivals  integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source)
);
