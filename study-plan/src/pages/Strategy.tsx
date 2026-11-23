import { useRef, useState } from "react";
import { ChevronLeft, Minus, Plus } from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import { saveReadingStrategy } from "../api/plans";

export default function ReadingStrategy() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("mode") === "edit";

  const {
    goalId,
    readingCount,
    setReadingCount,
    strategy,
    setStrategy,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const savingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (savingRef.current || goalId === null) return;

    savingRef.current = true;
    setIsSaving(true);
    setError("");

    try {
      const result = await saveReadingStrategy(
        goalId,
        readingCount,
        strategy
      );

      setReadingCount(result.goal.target_rounds);
      setStrategy(
        result.goal.round_mode === "STRATEGIC" ? "ai" : "all"
      );

      setPlan(null);
      setPlanRevision((revision) => revision + 1);

      navigate(isEditMode ? "/mygoal" : "/weeklystudy");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "회독 전략을 저장하지 못했어요."
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSaving}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <span>회독 전략 설정</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {goalId === null ? (
            <Link
              to="/goal"
              className="flex h-12 items-center justify-center rounded-lg bg-neutral-900 text-white"
            >
              학습 목표 불러오기
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
            >
              {isSaving
                ? "저장 중..."
                : isEditMode
                  ? "변경 내용 저장"
                  : "공부 가능 시간 설정"}
            </button>
          )}
        </div>
      }
    >
      {!isEditMode && (
        <OnboardingProgress step={3} label="회독 전략" />
      )}

      <h1 className="text-2xl leading-snug font-bold">
        몇 번, 어떻게 공부할까요?
      </h1>

      <div className="mt-6 flex items-center justify-between">
        <span className="text-sm text-gray-600">목표 회독 수</span>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setReadingCount((count) => Math.max(1, count - 1));
              setError("");
            }}
            disabled={isSaving || readingCount <= 1}
            aria-label="회독 수 줄이기"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-30"
          >
            <Minus size={18} />
          </button>

          <span
            className="min-w-10 text-center text-sm font-semibold"
            aria-live="polite"
          >
            {readingCount}회독
          </span>

          <button
            type="button"
            onClick={() => {
              setReadingCount((count) => Math.min(5, count + 1));
              setError("");
            }}
            disabled={isSaving || readingCount >= 5}
            aria-label="회독 수 늘리기"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-30"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <fieldset
        disabled={isSaving}
        className="mt-4 flex flex-col gap-4 disabled:opacity-60"
      >
        <legend className="sr-only">회독 전략 선택</legend>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 ${
            strategy === "ai"
              ? "border-neutral-800 bg-gray-50"
              : "border-gray-200 bg-white"
          }`}
        >
          <input
            type="radio"
            name="strategy"
            value="ai"
            checked={strategy === "ai"}
            onChange={() => {
              setStrategy("ai");
              setError("");
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
          />

          <div>
            <p className="text-sm font-semibold">
              AI 추천 · 전략적 회독
            </p>
            <div className="mt-2 text-xs leading-5 text-gray-500">
              <p>1회독 전체 개념 학습</p>
              {readingCount >= 2 && (
                <p>2회독 문제 풀이 + 개념 복습</p>
              )}
              {readingCount >= 3 && (
                <p>
                  {readingCount === 3
                    ? "3회독"
                    : `3~${readingCount}회독`}
                  {" "}취약 단원 + 오답 복습
                </p>
              )}
            </div>
          </div>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 ${
            strategy === "all"
              ? "border-neutral-800 bg-gray-50"
              : "border-gray-200 bg-white"
          }`}
        >
          <input
            type="radio"
            name="strategy"
            value="all"
            checked={strategy === "all"}
            onChange={() => {
              setStrategy("all");
              setError("");
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
          />

          <div>
            <p className="text-sm font-semibold">전체 회독</p>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              매 회독 교재 전체를 다시 학습해요.
            </p>
          </div>
        </label>
      </fieldset>

      {strategy === "ai" && readingCount >= 3 && (
        <p className="mt-4 text-xs leading-5 text-gray-500">
          취약 단원 정보가 쌓이기 전에는
          <br />
          주요 단원 복습으로 {readingCount}회독 계획을 잡아요.
        </p>
      )}
    </MobileLayout>
  );
}