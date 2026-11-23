import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import { getPlanPreview } from "../api/plans";
import type { PlanPreviewResult } from "../api/plans";
import { ApiError } from "../api/client";

function formatShortDate(date: string) {
  return date.slice(5).replace("-", ".");
}

export default function Preview() {
  const navigate = useNavigate();

  const {
    goalId,
    goal,
    readingCount,
    strategy,
    schedule,
    personalSchedules,
    setPlan,
    planRevision,
  } = usePlanContext();

  const [data, setData] = useState<PlanPreviewResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError("");
      setNotFound(false);
      setData(null);

      if (goalId === null) {
        setIsLoading(false);
        return;
      }

      try {
        const result = await getPlanPreview(
          goalId,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData(result);
          setPlan(result.plan);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setNotFound(
            error instanceof ApiError && error.status === 404
          );
          setError(
            error instanceof Error
              ? error.message
              : "계획을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, planRevision, retryCount, setPlan]);

  const plan = data?.plan;
  const weeklyHours = schedule.reduce(
    (total, item) => total + item.hours,
    0
  );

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
          <span>계획 미리보기</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {goalId === null ? (
            <Link
              to="/goal"
              className="flex h-12 items-center justify-center rounded-lg bg-neutral-900 text-white"
            >
              학습 목표 불러오기
            </Link>
          ) : isLoading ? (
            <button
              type="button"
              disabled
              className="h-12 w-full rounded-lg bg-neutral-900 text-white opacity-40"
            >
              계획 불러오는 중...
            </button>
          ) : error ? (
            <>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="h-12 w-full rounded-lg bg-neutral-900 text-white"
              >
                다시 불러오기
              </button>

              {notFound && (
                <Link
                  to="/goal"
                  className="flex h-12 items-center justify-center rounded-lg border border-gray-300"
                >
                  목표와 계획 생성 상태 확인
                </Link>
              )}
            </>
          ) : plan ? (
            <button
              type="button"
              onClick={() => navigate("/today", { replace: true })}
              className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              이 계획으로 시작하기
            </button>
          ) : null}
        </div>
      }
    >
      <OnboardingProgress step={6} label="계획 확인" />

      <h1 className="text-2xl font-bold leading-snug">
        {plan
          ? "나에게 맞는 계획이 나왔어요"
          : "저장된 학습 계획을 확인해요"}
      </h1>

      {goalId === null ? (
        <p className="mt-5 text-sm text-gray-500">
          학습 목표를 불러온 뒤 계획을 확인해 주세요.
        </p>
      ) : isLoading ? (
        <p role="status" className="mt-5 text-sm text-gray-500">
          계획을 불러오고 있어요.
        </p>
      ) : error ? (
        <p role="alert" className="mt-5 text-sm text-red-600">
          {error}
        </p>
      ) : plan ? (
        <>
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              {goal.examName || "시험명 미설정"}
              {" · "}
              {goal.examDate
                ? goal.examDate.split("-").join(".")
                : "시험 날짜 미설정"}
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              목표 {readingCount}회독 ·{" "}
              {strategy === "ai" ? "전략적 회독" : "전체 회독"}
              <br />
              주 {Number(weeklyHours.toFixed(2))}시간
              {personalSchedules.length > 0 && " + 날짜별 예외 반영"}
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            {plan.rounds.length > 0 ? (
              plan.rounds.map((round) => (
                <div
                  key={round.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span>{round.label}</span>
                  <span className="shrink-0 font-medium">
                    {formatShortDate(round.startDate)}
                    –
                    {formatShortDate(round.endDate)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">
                배정된 회독별 일정이 없어요.
              </p>
            )}

            {data.finalReview && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span>최종 점검</span>
                <span className="shrink-0 font-medium">
                  {formatShortDate(data.finalReview.startDate)}
                  –
                  {formatShortDate(data.finalReview.endDate)}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 rounded-lg border border-gray-200 p-4">
            {plan.firstStudy ? (
              <>
                <p className="text-xs text-gray-500">
                  {plan.firstStudy.round}회독 · 첫날의 학습
                </p>
                <h2 className="mt-2 text-base font-semibold">
                  {plan.firstStudy.title}
                </h2>
                <p className="mt-3 text-sm">
                  {plan.firstStudy.startPage}–
                  {plan.firstStudy.endPage}페이지
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  예상 {Math.round(plan.firstStudy.estimatedHours * 60)}분
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-500">
                배정된 첫날 학습이 없어요.
              </p>
            )}
          </div>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            {plan.canAchieveGoal
              ? "목표 달성 가능"
              : "학습 조건 조정 필요"}
            {" · 학습 불가일 제외"}
            <br />
            공부 시간과 일정은 언제든 바꿀 수 있어요.
          </p>

          {!plan.canAchieveGoal && (
            <Link
              to="/adjust-goal"
              className="mt-4 flex h-12 items-center justify-center rounded-lg border border-gray-300 text-sm"
            >
              목표 조정 방법 확인
            </Link>
          )}
        </>
      ) : null}
    </MobileLayout>
  );
}