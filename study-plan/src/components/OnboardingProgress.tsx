type OnboardingProgressProps = {
  step: number;
  label: string;
  total?: number;
};

export default function OnboardingProgress({
  step,
  label,
  total = 6,
}: OnboardingProgressProps) {
  return (
    <div className="mb-5">
      <p className="text-xs text-[var(--app-muted)]">
        새 계획 {step} / {total} · {label}
      </p>

      <div
        role="progressbar"
        aria-label="새 학습 계획 설정 진행도"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
        className="mt-3 flex gap-1.5"
      >
        {Array.from({ length: total }, (_, index) => (
          <div
            key={index}
            className={`h-1 flex-1 rounded-full ${
             index < step
  ? "bg-[#C49B7D]"
  : "bg-[#EADBCD]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}