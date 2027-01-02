// The box a layer's art takes on the canvas. On its own so the checks (and their tests) can use it
// without the browser.
import { ART_BOX, type Place } from "../model";

/** As shares of the canvas: [left, top, right, bottom]. Turned layers answer by their unturned box. */
export function boundsOf(p: Place): [number, number, number, number] {
  const half = (ART_BOX * p.scale) / 2;
  return [0.5 + p.x - half, 0.5 + p.y - half, 0.5 + p.x + half, 0.5 + p.y + half];
}
