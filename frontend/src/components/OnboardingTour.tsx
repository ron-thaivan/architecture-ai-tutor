import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useOnboarding } from "../context/OnboardingContext";
import { useLocale } from "../i18n/LocaleContext";
import { cardPosition } from "../onboarding/cardPosition";
import { ONBOARDING_STEPS } from "../onboarding/onboardingSteps";
import { useModalDialog } from "../hooks/useModalDialog";
import { emitOnboardingStep } from "../onboarding/onboardingStorage";
import "./OnboardingTour.css";

const SPOTLIGHT_PAD = 10;

export default function OnboardingTour() {
  const { active } = useOnboarding();
  return active ? <TourDialog /> : null;
}

function TourDialog() {
  const { stepIndex, stepCount, nextStep, skipOnboarding } = useOnboarding();
  const { t } = useLocale();
  const dialog = useModalDialog();
  const card = useRef<HTMLDivElement>(null);
  const step = ONBOARDING_STEPS[stepIndex];
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<ReturnType<typeof cardPosition> | null>(null);

  const measure = useCallback(() => {
    const box = document.querySelector(`[data-onboarding="${step.target}"]`)?.getBoundingClientRect();
    setRect(box && box.width > 0 && box.height > 0 ? box : null);
  }, [step]);

  useLayoutEffect(() => {
    emitOnboardingStep(step.id);
    measure();
    // Sidebar sections slide open, so measure again once they have settled.
    const timers = [80, 360].map((delay) => window.setTimeout(measure, delay));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [measure, step]);

  useLayoutEffect(() => {
    setTooltipPos(rect && card.current
      ? cardPosition(rect, step.placement,
        { width: card.current.offsetWidth, height: card.current.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight })
      : null);
  }, [rect, step]);

  const isLast = stepIndex >= stepCount - 1;

  return (
    <dialog ref={dialog} className="onboarding-root" aria-labelledby="onboarding-title" onCancel={skipOnboarding}
      onClick={(e) => { if (e.target === e.currentTarget) skipOnboarding(); }}>
      {rect ? (
        <div
          className="onboarding-spotlight"
          style={{
            top: rect.top - SPOTLIGHT_PAD,
            left: rect.left - SPOTLIGHT_PAD,
            width: rect.width + SPOTLIGHT_PAD * 2,
            height: rect.height + SPOTLIGHT_PAD * 2,
          }}
          aria-hidden
        />
      ) : null}
      <div
        ref={card}
        className="onboarding-tooltip"
        style={
          tooltipPos
            ? { top: tooltipPos.top, left: tooltipPos.left }
            : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" }
        }
      >
        <p className="onboarding-step-count">
          {t("onboarding.stepOf", { current: String(stepIndex + 1), total: String(stepCount) })}
        </p>
        <h2 id="onboarding-title" className="onboarding-title">
          {t(step.titleKey)}
        </h2>
        <p className="onboarding-body" aria-live="polite">{t(step.bodyKey)}</p>
        <div className="onboarding-actions">
          <button type="button" className="onboarding-skip" onClick={skipOnboarding}>
            {t("onboarding.skip")}
          </button>
          <button type="button" className="onboarding-next" onClick={nextStep} data-autofocus>
            {isLast ? t("onboarding.done") : t("onboarding.next")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
