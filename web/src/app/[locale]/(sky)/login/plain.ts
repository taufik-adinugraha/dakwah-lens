"use server";

import type { Mode } from "@/sky/pages/login/mode";

import {
  forgotPasswordAction,
  resendVerificationAction,
  resetPasswordAction,
  signinAction,
  signupAction,
} from "./actions";

/** What came of a form, with the address that was typed. */
export type Answer = { mode: Mode | "reset"; email: string; error?: string } | null;

/** The forms of the login pages, sent without JavaScript: the same actions, and the page comes back with
 *  the answer in it. A sign-in that worked goes on to the page the reader came for. */
export async function sendPlainly(_before: Answer, form: FormData): Promise<Answer> {
  const actions = {
    signin: signinAction,
    signup: signupAction,
    forgot: forgotPasswordAction,
    resend: resendVerificationAction,
    reset: resetPasswordAction,
  };
  const mode = String(form.get("mode")) as keyof typeof actions;
  const email = String(form.get("email") ?? "").trim();
  const result = await (Object.hasOwn(actions, mode) ? actions[mode] : signinAction)(form);
  return { mode, email, error: result?.ok === false ? result.error : undefined };
}
