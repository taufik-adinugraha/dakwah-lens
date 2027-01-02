import type { NextRequest } from "next/server";

import { handlers } from "@/auth";

export const { GET } = handlers;

/**
 * Signing in with a password goes through the form's own action (login/actions.ts), which counts the tries
 * of an address and of an account. Auth.js also opens /api/auth/callback/credentials for the same thing,
 * where nothing counts: whoever guesses passwords would go there. The form never does, so it is closed.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ nextauth: string[] }> }) {
  const { nextauth } = await params;
  if (nextauth.some((part) => part.toLowerCase() === "credentials")) return new Response(null, { status: 404 });
  return handlers.POST(request);
}
