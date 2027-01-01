"use client";

import { type FormEvent, type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { deleteComment } from "@/app/[locale]/(classic)/admin/system/actions";
import { localeAwareFormatDateTime } from "@/lib/date-id";
import { failureKey } from "@/lib/form-failure";

/**
 * What people say in a room: anyone can write, the server checks every comment before it shows (app/api/m/[id]/comments).
 * The first ten come with the page, so they are there for search engines and without JavaScript too.
 */

export type Comment = {
  id: string;
  displayName: string;
  body: string;
  /** ISO 8601, as are all times here. */
  createdAt: string;
  editedAt?: string | null;
  pinned?: boolean;
  /** How many replies the server has; `replies` can still be missing on comments fetched later. */
  replyCount?: number;
  replies?: Comment[];
};

export type DiscussionProps = {
  room: string;
  /** Signed by the server for this room and this visit; goes back with every comment. */
  token: string;
  /** Closed by an admin: everything can be read, nothing written. */
  muted: boolean;
  /** An admin sees "delete" at every comment; the server checks the role again. */
  moderator: boolean;
  items: Comment[];
  /** There are more than the first ten. */
  more: boolean;
};

type Words = Parameters<ReturnType<typeof useTranslations<"Discussion">>>[0];
type Tone = "baik" | "tunda" | "salah";
type Notice = { tone: Tone; words: string };
type Answer = {
  ok?: boolean;
  status?: string;
  error?: string;
  id?: string | null;
  subscribed?: boolean;
  editedAt?: string;
};

const NAME_MAX = 40;
const BODY_MAX = 500;
/** As in the route that takes edits, which has the last word. */
const EDIT_WINDOW = 15 * 60_000;
const clock = () => Date.now();
const localId = () => `local-${clock()}`;
const DAY = 24 * 60 * 60_000;
/** What an empty field says. */
const LACKING = { body: "error_body", name: "error_name" } as const;
const OFFICIAL = /^dakwah[\s.\-_·]*lens/i;

/* ---------- what this browser remembers ---------- */

function recall(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

/** Keeps a time under a name and forgets the ones older than `days`. */
function stamp(key: string, name: string | null, days: number): string[] {
  try {
    const map = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, number>;
    const since = Date.now() - days * DAY;
    const kept = Object.entries(map).filter(([, when]) => when >= since);
    if (name) kept.push([name, Date.now()]);
    if (name || kept.length < Object.keys(map).length)
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(kept)));
    return kept.map(([id]) => id);
  } catch {
    return [];
  }
}

/** Who writes, for the next visit. The room is noted for the list of discussions ("rooms I'm in"). */
function remember({ name, room, email, notify }: { name: string; room?: string; email?: string; notify?: boolean }) {
  if (room) stamp("dl_watched", room, 90);
  try {
    localStorage.setItem("dl_dn", name);
    if (!room) return;
    if (notify && email) {
      localStorage.setItem("dl_em", email);
      localStorage.setItem("dl_em_notify", "1");
    } else if (!notify) localStorage.removeItem("dl_em_notify");
  } catch {
    /* storage is full or switched off: nothing is remembered */
  }
}

/* ---------- the server's answers ---------- */

async function ask(url: string, method: "POST" | "PATCH", body: object): Promise<{ status: number; answer: Answer }> {
  const response = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, answer: (await response.json().catch(() => ({}))) as Answer };
}

/** Why the server didn't take it, or null when it did. */
function refusal({ status, answer }: Awaited<ReturnType<typeof ask>>, editing = false): [Tone, Words] | null {
  if (editing) {
    if (status === 410 || answer.error === "window_closed") return ["tunda", "edit_error_window"];
    if (status === 403 || answer.error === "forbidden") return ["salah", "edit_error_forbidden"];
    if (answer.error === "edit_limit") return ["tunda", "edit_error_limit"];
  }
  if (status === 429) return ["tunda", "error_rate"];
  if (status === 410 || answer.error === "stale") return ["tunda", "error_stale"];
  if (status === 403 || answer.error === "forbidden") return ["salah", "error_forbidden"];
  if (status === 423 || answer.error === "muted") return ["tunda", "error_muted"];
  if (status >= 400 || !answer.ok) return ["salah", answer.error === "invalid" ? "error_invalid" : "error_generic"];
  return null;
}

const unsent = (err: unknown): [Tone, Words] => [
  "salah",
  failureKey(err) === "error_connection" ? "error_connection" : "error_generic",
];

const change = (items: Comment[], id: string, f: (c: Comment) => Comment | null): Comment[] =>
  items.flatMap((c) => {
    if (c.id === id) return f(c) ?? [];
    return c.replies?.some((r) => r.id === id) ? { ...c, replies: change(c.replies, id, f) } : c;
  });

/* ---------- the page's part ---------- */

export function Discussion({ room, token, muted, moderator, items: first, more: moreAtFirst }: DiscussionProps) {
  const t = useTranslations("Discussion");
  const api = `/api/m/${encodeURIComponent(room)}/comments`;
  const [items, setItems] = useState(first);
  const [more, setMore] = useState(moreAtFirst);
  const [page, setPage] = useState(1);
  const [fetching, setFetching] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [notify, setNotify] = useState(false);
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  /** The field that is empty or wrong, and what stands beside it. */
  const [wrong, setWrong] = useState<{ field: string; words: Words } | null>(null);

  /** The answer to what was sent: at the form, or at the comment it belongs to. */
  const [notice, setNotice] = useState<(Notice & { at?: string }) | null>(null);
  /** The one form that is open in the list. */
  const [open, setOpen] = useState<{ id: string; as: "reply" | "edit" } | null>(null);
  const [own, setOwn] = useState<ReadonlySet<string>>(() => new Set());
  // Ticks, so "edit" goes away once the quarter of an hour is over.
  const [now, setNow] = useState(() => Date.now());

  const list = useRef<HTMLUListElement>(null);
  const sheet = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // After the first drawing: the server can't know what this browser remembers.
    const later = requestAnimationFrame(() => {
      const mail = recall("dl_em");
      setName((typed) => typed || recall("dl_dn"));
      setEmail((typed) => typed || mail);
      if (mail && recall("dl_em_notify") === "1") setNotify(true);
      setOwn(new Set(stamp("dl_owned", null, 7)));
    });
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelAnimationFrame(later);
      clearInterval(tick);
    };
  }, []);

  const tell = useCallback(([tone, key]: [Tone, Words], at?: string) => setNotice({ tone, words: t(key), at }), [t]);
  const mine = (id: string) => {
    stamp("dl_owned", id, 7);
    setOwn((all) => new Set(all).add(id));
  };
  const focus = (selector: string) =>
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
  const close = (id: string) => {
    const as = open?.as;
    setOpen(null);
    focus(`[data-id="${id}"] [data-k="${as === "edit" ? "edit" : "balas"}"]`);
  };
  /** The cursor in that field, and the field with its sentence in the middle of the screen. */
  const goTo = (form: HTMLFormElement | null, field: string) => {
    const input = form?.querySelector<HTMLElement>(`[name="${field}"]`);
    input?.focus({ preventScroll: true });
    input?.closest(".isian")?.scrollIntoView({ block: "center" });
  };
  /** Too short: goes to the field and gives back what to say there. */
  const lacking = (form: HTMLFormElement | null, fields: Partial<Record<keyof typeof LACKING, string>>) => {
    const empty = (Object.keys(fields) as (keyof typeof LACKING)[]).find((f) => fields[f]!.trim().length < 2);
    if (!empty) return null;
    goTo(form, empty);
    return { field: empty, words: LACKING[empty] };
  };

  async function send(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const empty = lacking(sheet.current, { body, name });
    if (empty) {
      setNotice(null);
      return setWrong(empty);
    }
    const mail = email.trim();
    if (notify && mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
      setNotice(null);
      setWrong({ field: "email", words: "error_email" });
      return goTo(sheet.current, "email");
    }
    setWrong(null);
    setNotice(null);
    setSending(true);
    try {
      const said = { name: name.trim(), body: body.trim() };
      const got = await ask(api, "POST", {
        display_name: said.name,
        body: said.body,
        token,
        email: notify ? mail : "",
        notify_me: notify ? "1" : "",
        dl_url_check: trap,
      });
      const no = refusal(got);
      if (no) return tell(no);
      setBody("");
      if (got.answer.status === "pending") return tell(["tunda", "success_pending"]);
      remember({ name: said.name, room, email: mail, notify });
      const id = got.answer.id ?? localId();
      if (got.answer.id) mine(id);
      const written: Comment = {
        id,
        displayName: said.name,
        body: said.body,
        createdAt: new Date().toISOString(),
        replies: [],
      };
      setItems((all) => {
        const at = all.findIndex((c) => !c.pinned);
        return at < 0 ? [...all, written] : all.toSpliced(at, 0, written);
      });
      setNow(clock());
      setNotice({
        tone: "baik",
        words: got.answer.subscribed ? `${t("success_published")} ${t("success_notify")}` : t("success_published"),
      });
    } catch (err) {
      tell(unsent(err));
    } finally {
      setSending(false);
    }
  }

  /** Returns whether the form can close. */
  async function reply(to: Comment, form: HTMLFormElement, said: string): Promise<void> {
    const empty = lacking(form, { body: said, name });
    if (empty) return tell(["salah", empty.words], to.id);
    setNotice(null);
    try {
      const got = await ask(api, "POST", {
        display_name: name.trim(),
        body: said.trim(),
        token,
        parent_id: to.id,
        dl_url_check: trap,
      });
      const no = refusal(got);
      if (no) return tell(no, to.id);
      close(to.id);
      if (got.answer.status === "pending") return tell(["tunda", "success_pending"], to.id);
      remember({ name: name.trim() });
      const id = got.answer.id ?? localId();
      if (got.answer.id) mine(id);
      const written: Comment = { id, displayName: name.trim(), body: said.trim(), createdAt: new Date().toISOString() };
      setItems((all) =>
        change(all, to.id, (c) => ({
          ...c,
          replyCount: (c.replyCount ?? 0) + 1,
          replies: [...(c.replies ?? []), written],
        })),
      );
      setNow(clock());
      tell(["baik", "success_published"], to.id);
    } catch (err) {
      tell(unsent(err), to.id);
    }
  }

  async function edit(comment: Comment, form: HTMLFormElement, said: string): Promise<void> {
    const empty = lacking(form, { body: said });
    if (empty) return tell(["salah", empty.words], comment.id);
    setNotice(null);
    try {
      const got = await ask(`${api}/${encodeURIComponent(comment.id)}`, "PATCH", { body: said.trim() });
      const no = refusal(got, true);
      const gone = () => setOwn((all) => new Set([...all].filter((id) => id !== comment.id)));
      if (no) {
        if (no[1] === "edit_error_window") {
          gone();
          close(comment.id);
        }
        return tell(no, comment.id);
      }
      close(comment.id);
      if (got.answer.status === "pending") {
        // Checked again, and an admin has to read it first: it leaves the list.
        gone();
        setItems((all) => change(all, comment.id, () => null));
        return tell(["tunda", "edit_success_pending"]);
      }
      setItems((all) =>
        change(all, comment.id, (c) => ({
          ...c,
          body: said.trim(),
          editedAt: got.answer.editedAt ?? new Date().toISOString(),
        })),
      );
      tell(["baik", "edit_success"], comment.id);
    } catch (err) {
      tell(unsent(err), comment.id);
    }
  }

  async function remove(comment: Comment) {
    if (!window.confirm(t("mod_delete_confirm"))) return;
    setItems((all) => change(all, comment.id, () => null));
    try {
      const form = new FormData();
      form.set("id", comment.id);
      await deleteComment(form);
    } catch (err) {
      // It comes back with the next visit, so the admin must know.
      tell(unsent(err));
    }
  }

  async function load(url: string, what: string, done: (data: { items: Comment[]; hasMore?: boolean }) => void) {
    setFetching(what);
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) return tell(["salah", "error_generic"], what || undefined);
      done(await response.json());
    } catch (err) {
      tell(unsent(err), what || undefined);
    } finally {
      setFetching(null);
    }
  }
  const loadMore = () =>
    load(`${api}?page=${page + 1}`, "", (data) => {
      const known = new Set(items.map((c) => c.id));
      const fresh = data.items.filter((c) => !known.has(c.id));
      setItems((all) => [...all, ...fresh]);
      setMore(Boolean(data.hasMore));
      setPage(page + 1);
      if (fresh[0]) focus(`[data-id="${fresh[0].id}"]`);
    });
  const loadReplies = (c: Comment) =>
    load(`${api}/${encodeURIComponent(c.id)}/replies`, c.id, (data) =>
      setItems((all) => change(all, c.id, (old) => ({ ...old, replies: data.items, replyCount: data.items.length }))),
    );

  const draw = (c: Comment, parent?: Comment): ReactNode => {
    const as = open?.id === c.id ? open.as : null;
    const Row = parent ? "div" : "li";
    const mayEdit = own.has(c.id) && now - Date.parse(c.createdAt) < EDIT_WINDOW && !OFFICIAL.test(c.displayName);
    const unread = parent ? 0 : (c.replyCount ?? 0) - (c.replies?.length ?? 0);
    return (
      <Row key={c.id} className="suara" data-id={c.id} tabIndex={-1}>
        <i className="bola" aria-hidden="true">
          {OFFICIAL.test(c.displayName) ? (
            <img src="/langit/emblem-kecil.webp" width={30} height={30} alt="" />
          ) : (
            [...c.displayName.trim()][0]?.toUpperCase()
          )}
        </i>
        <div>
          <p className="siapa-s">
            <b>{c.displayName}</b>
            {c.pinned && <span className="sematkan">{t("pinned")}</span>}
            <span>
              <When iso={c.createdAt} now={now} />
              {c.editedAt && `, ${t("edit_label")}`}
            </span>
          </p>
          {as === "edit" ? (
            <SmallForm
              label={t("edit_own")}
              start={c.body}
              button={t("edit_save")}
              busy={t("edit_saving")}
              onSend={(form, said) => edit(c, form, said)}
              onCancel={() => close(c.id)}
            />
          ) : (
            <p className="isi-s">{c.body}</p>
          )}
          {!as && (
            <div className="alat-s">
              {!parent && !muted && (
                <button
                  type="button"
                  className="taut perlu-skrip"
                  data-k="balas"
                  onClick={() => setOpen({ id: c.id, as: "reply" })}
                >
                  {t("reply")}
                </button>
              )}
              {mayEdit && !muted && (
                <button type="button" className="taut" data-k="edit" onClick={() => setOpen({ id: c.id, as: "edit" })}>
                  {t("edit")}
                </button>
              )}
              {moderator && (
                <button type="button" className="taut" data-k="hapus" onClick={() => remove(c)}>
                  {t("mod_delete")}
                </button>
              )}
            </div>
          )}
          {notice?.at === c.id && <Say notice={notice} />}
          {as === "reply" && (
            <SmallForm
              label={t("reply_to", { name: c.displayName })}
              hint={t("reply_body_placeholder")}
              button={t("reply_send")}
              busy={t("reply_sending")}
              onSend={(form, said) => reply(c, form, said)}
              onCancel={() => close(c.id)}
              name={{ value: name, set: setName }}
            />
          )}
          {unread > 0 && (
            <button
              type="button"
              className="taut perlu-skrip"
              disabled={fetching === c.id}
              onClick={() => loadReplies(c)}
            >
              {fetching === c.id ? t("replies_loading") : t("replies_show", { count: unread })}
            </button>
          )}
          {!!c.replies?.length && <div className="balasan">{c.replies.map((r) => draw(r, c))}</div>}
        </div>
      </Row>
    );
  };

  return (
    <>
      {muted ? (
        <p className="terkunci">
          <svg viewBox="0 0 40 46" aria-hidden="true">
            <path d="M10 20v-6a10 10 0 0 1 20 0v6M6 20h28v22H6zM20 28v6" />
          </svg>
          {t("muted_note")}
        </p>
      ) : (
        <>
          <p className="ajak">{t("invitation")}</p>
          <noscript>
            <p className="kata tunda">{t("without_script")}</p>
          </noscript>
          <form id="tulis" className="perlu-skrip" ref={sheet} onSubmit={send} noValidate>
            <Area
              id="pikiran"
              className="isian besar-i"
              label={t("body_label")}
              hint={t("body_placeholder")}
              rows={3}
              value={body}
              wrong={wrong?.field === "body" ? t(wrong.words) : undefined}
              onChange={(words) => {
                setBody(words);
                setWrong(null);
              }}
            />
            <p className="hitung">
              {body.length}/{BODY_MAX}
            </p>
            <div className="isian">
              <label htmlFor="nama">{t("name_label")}</label>
              <input
                id="nama"
                name="name"
                type="text"
                maxLength={NAME_MAX}
                autoComplete="nickname"
                placeholder={t("name_placeholder")}
                value={name}
                aria-invalid={wrong?.field === "name" || undefined}
                aria-describedby={wrong?.field === "name" ? "salah-nama" : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  setWrong(null);
                }}
              />
              {wrong?.field === "name" && <Fault id="salah-nama">{t(wrong.words)}</Fault>}
            </div>
            <label className="kabari">
              <input type="checkbox" id="kabari" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
              <span>{t("notify_label")}</span>
            </label>
            {notify && (
              <div className="buka-k buka" id="kabari-isi">
                <div className="isian">
                  <label htmlFor="email">{t("email_label")}</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                    placeholder={t("email_placeholder")}
                    value={email}
                    aria-invalid={wrong?.field === "email" || undefined}
                    aria-describedby={wrong?.field === "email" ? "salah-email" : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setWrong(null);
                    }}
                  />
                  {wrong?.field === "email" && <Fault id="salah-email">{t(wrong.words)}</Fault>}
                </div>
                <p>{t("notify_privacy")}</p>
              </div>
            )}
            {/* Only programs fill this in. Its name says nothing, so no browser completes it for a person. */}
            <div className="jebakan" aria-hidden="true">
              <label htmlFor="dl_url_check">Leave this empty</label>
              <input
                id="dl_url_check"
                name="dl_url_check"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
            </div>
            <p className="kirim-b">
              <button type="submit" className="tombol" aria-disabled={sending}>
                {sending ? t("submitting") : t("submit")}
              </button>
            </p>
            <Say notice={notice?.at ? null : notice} main />
            <details className="saring">
              <summary>{t("moderation_title")}</summary>
              <p>{t("moderation_note")}</p>
            </details>
          </form>
        </>
      )}
      <ul id="suara" ref={list}>
        {items.map((c) => draw(c))}
      </ul>
      {items.length === 0 && !muted && <p className="kosong">{t("empty")}</p>}
      {more && (
        <p className="lagi-b">
          <button type="button" className="taut perlu-skrip" disabled={fetching === ""} onClick={loadMore}>
            {fetching === "" ? t("loading") : t("load_more")}
          </button>
        </p>
      )}
    </>
  );
}

/** What is lacking stands beside its field. */
function Fault({ id, children }: { id: string; children: string }) {
  return (
    <span className="kurang" id={id} role="alert">
      {children}
    </span>
  );
}

function Say({ notice, main }: { notice: Notice | null; main?: boolean }) {
  const line = useRef<HTMLParagraphElement>(null);
  // Below a button at the lower edge it would lie out of sight.
  useEffect(() => {
    if (notice) line.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);
  return (
    <p
      ref={line}
      className={`${main ? "kata" : "kata-s"} ${notice?.tone ?? ""}`}
      role={notice?.tone === "salah" ? "alert" : "status"}
    >
      {notice?.words}
    </p>
  );
}

/** "24 Des, 18.05"; with its year once that is over. */
function When({ iso, now }: { iso: string; now: number }) {
  const locale = useLocale();
  const at = new Date(iso);
  const year = at.getUTCFullYear() === new Date(now).getUTCFullYear() ? undefined : "numeric";
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {localeAwareFormatDateTime(at, locale, {
        day: "numeric",
        month: "short",
        year,
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      })}
    </time>
  );
}

type AreaProps = {
  id: string;
  className?: string;
  label: string;
  hint?: string;
  rows: number;
  value: string;
  /** What is wrong with it, said below it. */
  wrong?: string;
  start?: boolean;
  onChange: (words: string) => void;
};

/** The field one writes in: it grows with the text, and its line fills up towards the 500 letters. */
function Area({ id, className = "isian", label, hint, rows, value, wrong, start, onChange }: AreaProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const f = field.current;
    if (!f || CSS.supports("field-sizing", "content")) return;
    f.style.height = "auto";
    f.style.height = `${f.scrollHeight + 2}px`;
  }, [value]);
  useEffect(() => {
    if (start) field.current?.focus();
  }, [start]);
  return (
    <div
      className={`${className}${value.length >= BODY_MAX * 0.95 ? " hampir" : ""}`}
      style={{ "--p": value.length / BODY_MAX } as React.CSSProperties}
    >
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name="body"
        ref={field}
        rows={rows}
        maxLength={BODY_MAX}
        placeholder={hint}
        value={value}
        aria-invalid={wrong ? true : undefined}
        aria-describedby={wrong ? `salah-${id}` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <i className="terisi" aria-hidden="true" />
      {wrong && <Fault id={`salah-${id}`}>{wrong}</Fault>}
    </div>
  );
}

type SmallFormProps = {
  label: string;
  hint?: string;
  start?: string;
  button: string;
  busy: string;
  onSend: (form: HTMLFormElement, said: string) => Promise<void>;
  onCancel: () => void;
  /** A reply is signed too. */
  name?: { value: string; set: (name: string) => void };
};

/** To answer or to correct a comment, at its place in the list. */
function SmallForm({ label, hint, start = "", button, busy, onSend, onCancel, name }: SmallFormProps) {
  const t = useTranslations("Discussion");
  const id = useId();
  const [said, setSaid] = useState(start);
  const [sending, setSending] = useState(false);
  return (
    <form
      className="form-s"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        await onSend(e.currentTarget, said);
        setSending(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
    >
      <Area id={`${id}b`} label={label} hint={hint} rows={2} value={said} onChange={setSaid} start />
      {name && (
        <div className="isian">
          <label htmlFor={`${id}n`}>{t("name_label")}</label>
          <input
            id={`${id}n`}
            name="name"
            type="text"
            maxLength={NAME_MAX}
            autoComplete="nickname"
            value={name.value}
            onChange={(e) => name.set(e.target.value)}
          />
        </div>
      )}
      <div className="baris-f">
        <button type="submit" className="tombol kecil" aria-disabled={sending}>
          {sending ? busy : button}
        </button>
        <button type="button" className="taut" onClick={onCancel}>
          {t("reply_cancel")}
        </button>
        <small>
          {said.length}/{BODY_MAX}
        </small>
      </div>
    </form>
  );
}
