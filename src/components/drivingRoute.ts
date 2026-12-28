import { z } from "zod";

export type Point = [number, number];
const position = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
const responseSchema = z.object({
  code: z.literal("Ok"),
  routes: z
    .array(
      z.object({
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
        geometry: z.object({
          type: z.literal("LineString"),
          coordinates: z.array(position).min(2),
        }),
        legs: z
          .array(
            z.object({
              steps: z.array(
                z.object({
                  name: z.string(),
                  distance: z.number().nonnegative(),
                  maneuver: z.object({
                    type: z.string(),
                    modifier: z.string().optional(),
                    exit: z.number().optional(),
                  }),
                }),
              ),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});
export function formatDistance(m: number) {
  return m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1) + " km";
}
export function formatTime(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return minutes < 60
    ? minutes + " min"
    : Math.floor(minutes / 60) + " hr " + (minutes % 60) + " min";
}
export function parseRoute(input: unknown) {
  const route = responseSchema.parse(input).routes[0];
  return {
    distance: formatDistance(route.distance),
    time: formatTime(route.duration),
    path: route.geometry.coordinates.map(([lon, lat]): Point => [lat, lon]),
    steps: route.legs[0].steps.map(({ name, distance, maneuver }) => {
      const { type, modifier, exit } = maneuver;
      const turn =
        modifier === "uturn"
          ? "Make a U-turn"
          : modifier === "straight"
            ? "Continue straight"
            : modifier
              ? "Turn " + modifier
              : "Continue";
      const action =
        type === "depart"
          ? "Start"
          : type === "arrive"
            ? "Arrive at the destination"
            : exit
              ? "Take exit " + exit
              : type === "fork"
                ? "Keep " + (modifier || "straight")
                : type === "merge"
                  ? "Merge"
                  : type === "roundabout"
                    ? "Enter the roundabout"
                    : turn;
      return {
        label: action + (name && type !== "arrive" ? " · " + name : ""),
        length: distance ? formatDistance(distance) : "",
      };
    }),
  };
}
export type Route = ReturnType<typeof parseRoute>;

export const modes = ["Driving", "Walking", "Cycling"] as const;
export type Mode = (typeof modes)[number];
const profiles = {
  Driving: "car/route/v1/driving",
  Walking: "foot/route/v1/walking",
  Cycling: "bike/route/v1/cycling",
};
let nextRequest = 0;
export async function getRoute(
  mode: Mode,
  [lat, lon]: Point,
  shop: { lat: number; lon: number },
  signal: AbortSignal,
) {
  // Space user requests to the community server. Never request routes for every pin.
  const wait = Math.max(0, nextRequest - Date.now());
  nextRequest = Date.now() + wait + 1100;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  signal.throwIfAborted();

  const points =
    lon.toFixed(5) + "," + lat.toFixed(5) + ";" + shop.lon + "," + shop.lat;
  const response = await fetch(
    "https://routing.openstreetmap.de/routed-" +
      profiles[mode] +
      "/" +
      points +
      "?overview=full&geometries=geojson&steps=true",
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "origin",
    },
  );
  if (!response.ok) throw Error("Routing unavailable");
  return parseRoute(await response.json());
}
