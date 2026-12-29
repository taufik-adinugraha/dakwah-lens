import { WithMessages } from "@/sky/messages";

import { NewPassword } from "./NewPassword";
import { ResetScript } from "./ResetScript";

import "./reset.css";

/** `/login/reset?email=…&token=…` */
export function ResetView({ email, token }: { email: string; token: string }) {
  return (
    <>
      <WithMessages names={["Auth"]}>
        <NewPassword email={email} token={token} />
      </WithMessages>
      <ResetScript />
    </>
  );
}
