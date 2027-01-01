"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { loadGroupPosts } from "@/app/[locale]/(sky)/groups/[slug]/actions";

import type { ToneName } from "../radar/data";
import { TONES } from "../radar-source/tone-lines";
import { ToneSign } from "../radar-source/ToneSign";
import type { Post } from "./data";

/** What script.js tells the list when somebody taps a tone in the graph above it. */
export const TONE_EVENT = "dl:tone";

type Words = {
  none: string;
  noneOf: Record<ToneName, string>;
  toneOf: Record<ToneName, string>;
  tone: Record<ToneName, string>;
  more: string;
  loading: string;
  end: string;
  failed: string;
};

/** The posts themselves on a sheet of newspaper, the newest first, day by day. The first ones stand in the page. */
export function Posts({
  slug,
  topic,
  since,
  locale,
  words,
  ...first
}: {
  slug: string;
  topic: string | null;
  /** The first day of the page; the list ends there. */
  since: string;
  locale: string;
  posts: Post[];
  more: boolean;
  /** Where the following page begins. */
  next: number;
  words: Words;
}) {
  const [{ posts, more, next, tone }, setShown] = useState({ ...first, tone: null as ToneName | null });
  /** What couldn't be fetched: another choice, told above the list, or more of it, told below. */
  const [failed, setFailed] = useState<"choice" | "more" | null>(null);
  const [busy, startTransition] = useTransition();
  const sheet = useRef<HTMLDivElement>(null);
  // Somebody who changes their mind gets the last answer they asked for, not the last to arrive.
  const asked = useRef(0);

  const load = (tone: ToneName | null, offset: number) => {
    const mine = ++asked.current;
    const shown = posts.length;
    setFailed(null);
    startTransition(async () => {
      try {
        const answer = await loadGroupPosts({ groupSlug: slug, topicId: topic, since, tone, offset, locale });
        if (mine !== asked.current) return;
        // No answer at all is a failure too. Reading its posts while React draws would take the whole page down.
        if (!answer?.posts) throw new Error("no posts");
        setShown((old) => ({ ...answer, tone, posts: offset ? [...old.posts, ...answer.posts] : answer.posts }));
        // The keyboard goes on at the first one that is new.
        if (offset) requestAnimationFrame(() => sheet.current?.querySelectorAll<HTMLElement>("li > :first-child")[shown]?.focus({ preventScroll: true }));
      } catch {
        if (mine === asked.current) setFailed(offset ? "more" : "choice");
      }
    });
  };

  const { posts: firstPosts, more: firstMore, next: firstNext } = first;
  useEffect(() => {
    const el = sheet.current!;
    const choose = (e: Event) => {
      const tone = (e as CustomEvent<ToneName | null>).detail;
      if (tone) return load(tone, 0);
      asked.current++;
      setFailed(null);
      setShown({ posts: firstPosts, more: firstMore, next: firstNext, tone: null });
    };
    el.addEventListener(TONE_EVENT, choose);
    return () => el.removeEventListener(TONE_EVENT, choose);
  });

  const days: { day: string | null; posts: Post[] }[] = [];
  for (const post of posts) {
    if (days.length === 0 || days.at(-1)!.day !== post.day) days.push({ day: post.day, posts: [] });
    days.at(-1)!.posts.push(post);
  }
  return (
    <>
      <p className="ket atas-l" role="status">
        {failed === "choice" ? words.failed : ""}
      </p>
      <div className={busy ? "koran-l sibuk" : "koran-l"} id="koran" ref={sheet} aria-busy={busy}>
        {posts.length > 0 && (
          <p className="kunci-n" aria-hidden="true">
            {TONES.map((key) => (
              <span key={key}>
                <ToneSign tone={key} /> {words.tone[key]}
              </span>
            ))}
          </p>
        )}
        {days.map(({ day, posts }) => (
          <section key={posts[0].id}>
            {day && <h3>{day}</h3>}
            <ul>
              {posts.map((post) => (
                <Item key={post.id} post={post} words={words} />
              ))}
            </ul>
          </section>
        ))}
        {posts.length === 0 && <p>{tone ? words.noneOf[tone] : words.none}</p>}
      </div>
      <p className="deret hanya-hidup">
        {more && (
          <button type="button" className="tombol" id="lagi" aria-disabled={busy} onClick={() => busy || load(tone, next)}>
            {busy ? words.loading : words.more}
          </button>
        )}
      </p>
      <p className="ket" id="k-lagi" role="status">
        {failed === "more" ? words.failed : !more && posts.length > 0 && !busy ? words.end : ""}
      </p>
    </>
  );
}

const YOUTUBE =
  "M18.6 2.2A2.4 2.4 0 0 0 16.9.5C15.4 0 9.5 0 9.5 0S3.6 0 2.1.5A2.4 2.4 0 0 0 .4 2.2C0 3.7 0 6.9 0 6.9s0 3.2.4 4.7c.2.8.9 1.5 1.7 1.7 1.5.4 7.4.4 7.4.4s5.9 0 7.4-.4a2.4 2.4 0 0 0 1.7-1.7c.4-1.5.4-4.7.4-4.7s0-3.2-.4-4.7ZM7.6 9.8V4l5 2.9Z";

function Item({ post: { title, author, url, platform, tone }, words }: { post: Post; words: Words }) {
  const inside = (
    <>
      <span>{title}</span>
      <small>
        {tone && <ToneSign tone={tone} />}
        {platform === "youtube" && (
          <svg className="yt" viewBox="0 0 19 13.8" role="img" aria-label="YouTube">
            <path d={YOUTUBE} />
          </svg>
        )}
        {author && <span>{author}</span>}
        {tone && <span className="sr">, {words.toneOf[tone]}</span>}
      </small>
    </>
  );
  return (
    <li>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {inside}
        </a>
      ) : (
        <div tabIndex={-1}>{inside}</div>
      )}
    </li>
  );
}
