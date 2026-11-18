import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import { getTodayStudy } from "../api/studies";
import type { TodayResponse } from "../api/studies";

function getDateKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function getDateLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function getDday(examDate: string, todayDate: string) {
  const remaining = Math.round(
    (
      new Date(`${examDate}T00:00:00Z`).getTime() -
      new Date(`${todayDate}T00:00:00Z`).getTime()
    ) / 86400000
  );

  if (remaining === 0) return "D-DAY";
  return remaining > 0 ? `D-${remaining}` : `D+${Math.abs(remaining)}`;
}

export default function Today() {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadToday() {
      setIsLoading(true);
      setError("");
      setData(null);

      try {
        const result = await getTodayStudy(
          getDateKey(),
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "오늘의 학습을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadToday();

    return () => controller.abort();
  }, [retryCount]);

  const firstTask = data?.tasks[0];
  const goal = data?.goal;

  const progress = goal
    ? Math.min(100, Math.max(0, goal.progress))
    : 0;

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold">RE</span>
          <span>오늘</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {firstTask && !isLoading && !error && (
            <Link
              to="/today-study"
              state={{ task: firstTask }}
              className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              오늘의 학습 보기
            </Link>
          )}

          <BottomNav />
        </div>
      }
    >
      <p className="text-xs text-gray-500">
        {getDateLabel(data?.date ?? getDateKey())}
      </p>

      <h1 className="mt-4 text-2xl font-bold leading-snug">
        오늘도, 한 단원씩.
      </h1>

      {isLoading ? (
        <p role="status" className="mt-5 text-sm text-gray-500">
          오늘의 학습을 불러오는 중이에요.
        </p>
      ) : error ? (
        <div className="mt-5">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      ) : data ? (
        <>
          {goal ? (
            <>
              <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h2 className="text-sm font-semibold">
                  {goal.examName} · {getDday(goal.examDate, data.date)}
                </h2>

                <p className="mt-2 text-xs leading-5 text-gray-500">
                  {goal.examDate.split("-").join(".")} 시험
                  {" · "}목표 {goal.readingCount}회독
                  <br />
                  현재 {goal.currentRound}회독 진행 중
                </p>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-sm">
                  <span>전체 학습 진행률</span>
                  <span className="font-semibold">{progress}%</span>
                </div>

                <div
                  role="progressbar"
                  aria-label="전체 학습 진행률"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200"
                >
                  <div
                    className="h-full bg-neutral-900"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <Link
              to="/goal"
              className="mt-4 block rounded-lg border border-gray-200 p-4 text-sm"
            >
              아직 진행 중인 계획이 없어요. 학습 목표를 만들어 주세요.
            </Link>
          )}

          {data.tasks.map((task) => (
            <Link
              key={task.id}
              to="/today-study"
              state={{ task }}
              className="mt-4 block rounded-lg border border-gray-200 bg-white p-4"
            >
              <p className="text-xs text-gray-500">
                {task.round}회독 · {task.category}
              </p>

              <h2 className="mt-2 text-base font-semibold">
                {task.title}
              </h2>

              <p className="mt-3 text-sm">
                {task.startPage}–{task.endPage}페이지
              </p>

              <p className="mt-2 text-xs text-gray-500">
                예상 {task.estimatedMinutes}분
              </p>
            </Link>
          ))}

          {goal && data.tasks.length === 0 && (
            <p className="mt-5 text-sm text-gray-500">
              오늘 배정된 학습이 없어요.
            </p>
          )}

          {goal && (
            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h2 className="text-sm font-semibold">
                {goal.canAchieveGoal
                  ? "현재 계획으로 목표 달성 가능"
                  : "학습 조건 조정이 필요해요"}
              </h2>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                {goal.canAchieveGoal
                  ? "남은 기간의 공부 가능 시간을 기준으로 시험 전까지 완료할 수 있을 것으로 예상해요."
                  : "목표와 남은 공부 가능 시간을 확인해 주세요."}
              </p>
            </div>
          )}
        </>
      ) : null}
    </MobileLayout>
  );
}