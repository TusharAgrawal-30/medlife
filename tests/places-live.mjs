// Opt-in production smoke test. Uses two Places requests and fixed public test data.
import assert from "node:assert/strict";
const base = new URL(process.env.TEST_URL);
const endpoint = new URL("/api/pharmacies/nearby", base);
async function verify(name, url, init) {
  const res = await fetch(url, init);
  assert.equal(res.status, 200, name + " lookup failed");
  const { data } = await res.json();
  assert.ok(Array.isArray(data) && data.length && data.length <= 20);
  for (const place of data) {
    assert.ok(place.displayName.text.trim());
    if (place.googleMapsUri)
      assert.equal(new URL(place.googleMapsUri).protocol, "https:");
    if (init)
      assert.ok(
        place.distanceKm != null &&
          Number(place.distanceKm) >= 0 &&
          Number(place.distanceKm) <= 5,
      );
  }
  console.log(name, data.length, "pharmacies");
}
await Promise.allSettled([
  verify("PIN", endpoint.href + "?q=560001"),
  verify("Nearby", endpoint, {
    method: "POST",
    headers: { Origin: base.origin, "Content-Type": "application/json" },
    body: JSON.stringify({ latitude: 12.97, longitude: 77.59 }),
  }),
]).then((results) => {
  for (const result of results)
    if (result.status === "rejected") {
      console.error(result.reason.message);
      process.exitCode = 1;
    }
});
