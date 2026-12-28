// Match configured origins exactly; never trust an arbitrary Host header.
export function trustedOrigin(origin: string | null) {
  if (!origin) return false;
  const allowed = new Set([process.env.NEXT_PUBLIC_APP_URL]);
  // The unique Vercel deployment URL remains valid when validating a staged
  // production build before any production alias has moved.
  const hosts = [process.env.VERCEL_URL];
  if (process.env.VERCEL_ENV === "preview")
    hosts.push(process.env.VERCEL_BRANCH_URL);
  for (const host of hosts) {
    if (host && /^[a-z0-9][a-z0-9.-]*\.vercel\.app$/i.test(host))
      allowed.add(`https://${host}`);
  }
  return allowed.has(origin);
}
