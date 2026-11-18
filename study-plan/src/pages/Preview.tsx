import { useState } from "react";
import MobileLayout from "../components/Layout";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";
import { activatePlan } from "../api/plans";

function formatShortDate(date: string) {
  return date.slice(5).replace("-", ".");
}

export default function Preview() {
  const navigate = useNavigate();

  const {
    goal,
    readingCount,
    strategy,
    schedule,
    personalSchedules,
    plan,
  } = usePlanContext();

  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState("");

  const weeklyHours = schedule.reduce(
    (total, item) => total + item.hours,
    0
  );

  async function handleStartPlan() {
    if (!plan || isStarting) return;

    setError("");
    setIsStarting(true);

    try {
      await activatePlan(plan.id);
      navigate("/today", { replace: true });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "계획을 시작하지 못했어요."
      );
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isStarting}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span>계획 미리보기</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {plan ? (
            <button
              type="button"
              onClick={handleStartPlan}
              disabled={isStarting}
              className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
            >
              {isStarting ? "시작하는 중..." : "이 계획으로 시작하기"}
            </button>
          ) : (
            <Link
              to="/schedule"
              className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              계획 생성하러 가기
            </Link>
          )}
        </div>
      }
    >
      <p className="mb-4 text-xs text-gray-500">
        새 계획 6/6 · 계획 확인
      </p>

      <h1 className="text-2xl font-bold leading-snug">
        {plan
          ? "나에게 맞는 계획이 나왔어요"
          : "먼저 학습 계획을 생성해 주세요"}
      </h1>

      {/* 입력한 목표 요약 */}
      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          {goal.examName || "시험명 미입력"}
          {" · "}
          {goal.examDate
            ? goal.examDate.split("-").join(".")
            : "시험 날짜 미입력"}
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          목표 {readingCount}회독 ·{" "}
          {strategy === "ai" ? "전략적 회독" : "전체 회독"}
          <br />
          주 {weeklyHours}시간
          {personalSchedules.length > 0 && " + 날짜별 예외 반영"}
        </p>
      </div>

      {/* 서버에서 받은 회독별 일정 */}
      <div className="mt-5 flex flex-col gap-4">
        {plan && plan.rounds.length > 0 ? (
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
            {plan
              ? "배정된 회독별 일정이 없어요."
              : "계획 생성 후 회독별 일정이 표시돼요."}
          </p>
        )}
      </div>

      {/* 서버에서 받은 첫날 학습 */}
      <div className="mt-5 rounded-lg border border-gray-200 p-4">
        {plan?.firstStudy ? (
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
              예상 {plan.firstStudy.estimatedHours}시간
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-500">
            {plan
              ? "배정된 첫날 학습이 없어요."
              : "계획 생성 후 첫날 학습이 표시돼요."}
          </p>
        )}
      </div>

      <p className="mt-4 text-xs leading-5 text-gray-500">
        {plan && (
          <>
            {plan.canAchieveGoal
              ? "목표 달성 가능"
              : "학습 조건 조정 필요"}
            {" · 학습 불가일 제외"}
            <br />
          </>
        )}
        공부 시간과 일정은 언제든 바꿀 수 있어요.
      </p>
    </MobileLayout>
  );
}