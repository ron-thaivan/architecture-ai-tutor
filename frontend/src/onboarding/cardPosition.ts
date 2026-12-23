import type { OnboardingPlacement } from "./onboardingSteps";

type Size = { width: number; height: number };
type Box = Size & { top: number; left: number; right: number; bottom: number };

const GAP = 16;
const EDGE = 12;
const OPPOSITE = { left: "right", right: "left", top: "bottom", bottom: "top" } as const;

/** Where to put the tour card: beside its target if it fits there, always fully on screen. */
export function cardPosition(target: Box, wanted: OnboardingPlacement, card: Size, screen: Size): { top: number; left: number } {
  const room = {
    left: target.left - GAP - EDGE - card.width,
    right: screen.width - EDGE - target.right - GAP - card.width,
    top: target.top - GAP - EDGE - card.height,
    bottom: screen.height - EDGE - target.bottom - GAP - card.height,
  };
  const order: OnboardingPlacement[] = [wanted, OPPOSITE[wanted], "bottom", "top", "left", "right"];
  const side = order.find((placement) => room[placement] >= 0) ?? wanted;
  const centered = { top: target.top + (target.height - card.height) / 2, left: target.left + (target.width - card.width) / 2 };
  const { top, left } = {
    left: { ...centered, left: target.left - GAP - card.width },
    right: { ...centered, left: target.right + GAP },
    top: { ...centered, top: target.top - GAP - card.height },
    bottom: { ...centered, top: target.bottom + GAP },
  }[side];
  const onScreen = (value: number, size: number, limit: number) => Math.max(EDGE, Math.min(value, limit - size - EDGE));
  return { top: onScreen(top, card.height, screen.height), left: onScreen(left, card.width, screen.width) };
}
