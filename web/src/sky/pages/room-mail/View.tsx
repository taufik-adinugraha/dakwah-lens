import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture } from "@/sky/SkyPicture";

import { MailScript } from "./MailScript";

import "./room-mail.css";

export type RoomMailProps = {
  /** "confirm": the link in the first mail; "stop": the one at the end of every mail. */
  about: "confirm" | "stop";
  state: "ask" | "done" | "unknown";
  room: string;
  token?: string;
  /** What the button does. Opening the page changes nothing: mail programs open links before a person does. */
  action?: (form: FormData) => Promise<void>;
};

/** The flag of the mailbox: up when mail comes, down when it has stopped. */
const BOX = {
  confirm: { ask: "pos-surat", done: "pos-naik", unknown: "pos-kosong" },
  stop: { ask: "pos-naik", done: "pos-turun", unknown: "pos-kosong" },
};

export function RoomMailView({ about, state, room, token, action }: RoomMailProps) {
  const t = useTranslations("Discussion");
  const b = (words: React.ReactNode) => <b className="rona">{words}</b>;
  const a = (words: React.ReactNode) => <SkyLink href="/contact">{words}</SkyLink>;
  const open = (className: string, cancel: boolean) => (
    <SkyLink className={className} href={`/m/${room}`}>
      {t(cancel ? "stop_cancel" : "confirm_open_room")}
    </SkyLink>
  );
  return (
    <>
      <section id="awal" className="muka-k" aria-labelledby="judul">
        <SkyPicture
          key={state}
          className="kotak-s"
          name={BOX[about][state]}
          width={641}
          height={683}
          alt=""
          draggable={false}
        />
        <div className="ks">
          <h1 id="judul" className="gelar">
            {t.rich(`${about}_${state}_title`, { b })}
          </h1>
          <p>{t.rich(`${about}_${state}_body`, { a })}</p>
          {state === "ask" ? (
            <>
              <form action={action}>
                <input type="hidden" name="slug" value={room} />
                <input type="hidden" name="token" value={token} />
                <p>
                  <button type="submit" className="tombol">
                    {t(`${about}_ask_button`)}
                  </button>
                </p>
              </form>
              <p className="alat-k">{open("taut", about === "stop")}</p>
            </>
          ) : (
            <p>{open("tombol", false)}</p>
          )}
        </div>
      </section>
      <MailScript />
    </>
  );
}
