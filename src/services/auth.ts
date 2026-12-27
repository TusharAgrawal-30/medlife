import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { z } from "zod";
import { db } from "../lib/db";
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
async function client(readonly = false) {
  const jar = await cookies(),
    url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Failure(503, "Account service not configured");
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (!readonly)
          for (const { name, value, options } of values)
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
      },
    },
  });
}
export function authorize(
  user: { active: boolean; role: string },
  admin: boolean,
) {
  if (!user.active || (admin && user.role !== "ADMIN"))
    throw new Failure(403, "Access denied");
}
export async function current(admin = false, readonly = false) {
  const {
    data: { user },
  } = await (await client(readonly)).auth.getUser();
  if (!user) throw new Failure(401, "Sign in required");
  const profile = await db.userProfile.upsert({
    where: { id: user.id },
    create: { id: user.id },
    update: {},
  });
  authorize(profile, admin);
  return { ...profile, email: user.email };
}
export async function auth(action: string, input: unknown) {
  const { auth } = await client();
  const email = z.email(),
    password = z.string().min(10).max(128);
  const redirectTo = process.env.NEXT_PUBLIC_APP_URL + "/reset";
  const result =
    action === "logout"
      ? await auth.signOut()
      : action === "forgot"
        ? await auth.resetPasswordForEmail(
            z.object({ email }).parse(input).email,
            { redirectTo },
          )
        : action === "reset"
          ? await auth.updateUser(z.object({ password }).parse(input))
          : action === "register"
            ? await auth.signUp({
                ...z.object({ email, password }).parse(input),
                options: { emailRedirectTo: process.env.NEXT_PUBLIC_APP_URL },
              })
            : action === "login"
              ? await auth.signInWithPassword(
                  z
                    .object({ email, password: z.string().max(128) })
                    .parse(input),
                )
              : action === "confirm"
                ? await auth.verifyOtp(
                    z
                      .object({
                        token_hash: z.string().min(1),
                        type: z.enum(["email", "recovery"]),
                      })
                      .parse(input),
                  )
                : { error: true };
  if (result.error)
    throw new Failure(
      400,
      "Account request failed. Check credentials or request a new link.",
    );
  return true;
}

export async function exchange(code: string) {
  const { auth } = await client();
  const result = await auth.exchangeCodeForSession(code);
  return !result.error && Boolean(result.data.session);
}
