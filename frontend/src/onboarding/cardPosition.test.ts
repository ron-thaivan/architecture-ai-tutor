import { expect, it } from "vitest";
import { cardPosition } from "./cardPosition";

const card = { width: 330, height: 236 };
const phone = { width: 390, height: 900 };
const desktop = { width: 1440, height: 900 };
const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });

it("puts the card where the step asks when there is room", () => {
  expect(cardPosition(box(15, 280, 230, 480), "right", card, desktop)).toEqual({ left: 261, top: 402 });
});

it.each([
  ["the question box, low on a phone", box(78, 772, 292, 98), "top" as const],
  ["a sidebar section on a phone", box(6, 240, 46, 44), "right" as const],
  ["the new session button at the edge of a phone", box(272, 240, 98, 28), "bottom" as const],
])("never covers %s", (_name, target, placement) => {
  const { left, top } = cardPosition(target, placement, card, phone);
  const overlaps = left < target.right && left + card.width > target.left && top < target.bottom && top + card.height > target.top;
  expect(overlaps).toBe(false);
  expect(left).toBeGreaterThanOrEqual(12);
  expect(left + card.width).toBeLessThanOrEqual(phone.width - 12);
});
