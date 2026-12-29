import { useTranslations } from "next-intl";

import { WithMessages } from "@/sky/messages";
import { Quiet } from "@/sky/Quiet";

import { Doors } from "./Doors";
import { LoginScript } from "./LoginScript";
import { goOnTo } from "./mode";
import { Padlock } from "./Padlock";

import "./login.css";

/**
 * `/login`. `asked` is what stands behind the question mark of the address (mode.ts); `signedIn`:
 * somebody with an account who opens the page again is led on instead of being asked to sign in.
 */
export function LoginView({
  asked = "",
  googleEnabled = false,
  signedIn = false,
}: {
  asked?: string;
  googleEnabled?: boolean;
  signedIn?: boolean;
}) {
  return (
    <>
      {signedIn ? (
        <SignedIn callbackUrl={new URLSearchParams(asked).get("callbackUrl")} />
      ) : (
        <WithMessages names={["Auth"]}>
          <Doors asked={asked} googleEnabled={googleEnabled} />
        </WithMessages>
      )}
      <LoginScript />
    </>
  );
}

function SignedIn({ callbackUrl }: { callbackUrl: string | null }) {
  const t = useTranslations("Auth");
  return (
    <Quiet>
      <Padlock look="buka" />
      <h1 className="gelar" id="judul">
        {t.rich("signed_in_title", { b: (words) => <b className="rona">{words}</b> })}
      </h1>
      <a className="tombol" href={goOnTo(callbackUrl)}>
        {t(callbackUrl ? "signed_in_back" : "signed_in_go")}
      </a>
    </Quiet>
  );
}
