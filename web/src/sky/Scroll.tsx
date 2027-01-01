import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { SkyPicture } from "./SkyPicture";

/**
 * The paper scroll with a full text, and the button that opens it (styles/bagian.css, engine/bagian.js).
 * Without scripts it is simply open. `tutup` (rolled up) is set here already, so nothing jumps.
 */
export function Scroll({ id, open, children }: { id: string; open: string; children: ReactNode }) {
  const t = useTranslations("Sky");
  const rod = <SkyPicture className="rol" name="rol" width={955} height={149} alt="" />;
  return (
    <>
      <p className="buka">
        <button
          type="button"
          className="tombol buka-gulung"
          aria-expanded="false"
          aria-controls={id}
          data-tutup={t("roll_up")}
        >
          {open}
        </button>
      </p>
      <div className="gulung tutup" id={id}>
        {rod}
        <div className="lembar">
          <div>
            <div className="tulisan">{children}</div>
          </div>
        </div>
        {rod}
      </div>
    </>
  );
}
