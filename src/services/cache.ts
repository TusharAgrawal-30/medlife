import { db } from "../lib/db";
// Cache only reviewed public identifiers. Never persist patient queries or coordinates.
export async function cachedLabel<T>(code: string, load: () => Promise<T>) {
  const id = "openFDA:" + code;
  const cached = await db.apiCache.findUnique({ where: { id } });
  if (cached && cached.expires > new Date()) return cached.payload;
  const value = await load();
  if (value) {
    const data = {
      payload: JSON.parse(JSON.stringify(value)),
      expires: new Date(Date.now() + 3600000),
    };
    await db.apiCache.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }
  return value;
}
