import { useTranslations } from "next-intl";

import { WithMessages } from "@/sky/messages";

import { ContactScript } from "./ContactScript";
import { Letter } from "./Letter";

import "./contact.css";

export function ContactView() {
  const t = useTranslations("Contact");
  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p className="sambut">{t("welcome")}</p>
        <div className="meja">
          <WithMessages names={["Contact"]}>
            <Letter />
          </WithMessages>
          {/* The letter folds itself into a paper plane and flies off; script.js draws it. */}
          <div className="terbang" aria-hidden="true" hidden>
            <svg>
              <path className="ekor-t" />
              <g className="pesawat">
                <polygon />
                <polygon />
                <polygon />
                <polygon />
              </g>
            </svg>
          </div>
        </div>
      </section>
      <div className="jeda" aria-hidden="true" />
      <ContactScript />
    </>
  );
}
