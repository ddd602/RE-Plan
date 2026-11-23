import MobileLayout from "../components/Layout";
import { ChevronLeft, Minus, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";
import OnboardingProgress from "../components/OnboardingProgress";
export default function ReadingStrategy() {
  const navigate = useNavigate();
  const {
    readingCount,
    setReadingCount,
    strategy,
    setStrategy,
  } = usePlanContext();

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>
          <span>회독 전략 설정</span>
        </div>
      }
      bottom={
        <Link
          to="/weeklystudy"
          className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
        >
          공부 가능 시간 설정
        </Link>
      }
    >
	<OnboardingProgress step={3} label="회독 전략" />
      <h1 className="text-2xl leading-snug font-bold">
        몇 번, 어떻게 공부할까요?
      </h1>

      {/* 목표 회독 수 */}
      <div className="mt-6 flex items-center justify-between">
        <span className="text-sm text-gray-600">목표 회독 수</span>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setReadingCount((count) => Math.max(1, count - 1))}
            disabled={readingCount === 1}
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
            onClick={() => setReadingCount((count) => count + 1)}
            aria-label="회독 수 늘리기"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {/* 회독 전략 */}
      <fieldset className="mt-4 flex flex-col gap-4">
        <legend className="sr-only">회독 전략 선택</legend>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 ${strategy === "ai"
              ? "border-neutral-800 bg-gray-50"
              : "border-gray-200 bg-white"
            }`}
        >
          <input
            type="radio"
            name="strategy"
            value="ai"
            checked={strategy === "ai"}
            onChange={() => setStrategy("ai")}
            className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
          />

          <div>
            <p className="text-sm font-semibold">
              AI 추천 · 전략적 회독
            </p>

            <div className="mt-2 text-xs leading-5 text-gray-500">
              <p>1회독 전체 개념 학습</p>
              {readingCount >= 2 && <p>2회독 문제 풀이 + 개념 복습</p>}
              {readingCount >= 3 && (
                <p>
                  {readingCount === 3 ? "3회독" : `3~${readingCount}회독`}
                  {" "}취약 단원 + 오답 복습
                </p>
              )}
            </div>
          </div>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 ${strategy === "all"
              ? "border-neutral-800 bg-gray-50"
              : "border-gray-200 bg-white"
            }`}
        >
          <input
            type="radio"
            name="strategy"
            value="all"
            checked={strategy === "all"}
            onChange={() => setStrategy("all")}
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