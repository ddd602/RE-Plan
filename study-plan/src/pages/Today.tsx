import { Link } from "react-router-dom";

import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import useSavedGoal from "../hooks/useSavedGoal";

function getDateLabel(value?: string) {
  const date = value
    ? new Date(`${value}T12:00:00+09:00`)
    : new Date();

  return date.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function getDday(value: number) {
  if (value === 0) return "D-DAY";

  return value > 0
    ? `D-${value}`
    : `D+${Math.abs(value)}`;
}

const statusLabels = {
  PLANNED: "예정",
  DONE: "완료",
  PARTIAL: "일부 진행",
  SKIPPED: "미진행",
} as const;

export default function Today() {
  const { data, isLoading, error, retry } = useSavedGoal(true);

  const detail = data?.detail;
  const today = data?.today;

  const progress = today
    ? Math.min(100, Math.max(0, today.progress_percent))
    : 0;

  const tasks = (today?.tasks ?? []).map((item) => {
    const chapter = data?.chapters.find(
      (chapter) => chapter.id === item.chapter_id
    );

    return {
      id: String(item.id),
      date: item.date,
      title: item.chapter_title,
      round: item.round,
      category: chapter?.category ?? "학습",
      startPage: item.start_page,
      endPage: item.end_page,
      estimatedMinutes: item.estimated_minutes,
      availableHours: (today?.available_minutes ?? 0) / 60,
      status: item.status,
      completedEndPage: item.completed_page ?? null,
    };
  });

  // 아직 완료하지 않은 학습을 우선 표시
  const firstTask =
    tasks.find(
      (task) =>
        task.status === "PLANNED" || task.status === "PARTIAL"
    ) ?? tasks[0];

  const continuePath =
    detail && detail.chapter_count > 0
      ? "/checkcontents"
      : "/contents";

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
          {!isLoading && !error && (
            <>
              {!detail ? (
                <Link
                  to="/goal"
                  className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
                >
                  학습 목표 만들기
                </Link>
              ) : !detail.has_plan ? (
                <Link
                  to={continuePath}
                  className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
                >
                  학습 계획 이어서 만들기
                </Link>
              ) : firstTask ? (
                <Link
                  to="/today-study"
                  state={{ task: firstTask }}
                  className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
                >
                  오늘의 학습 보기
                </Link>
              ) : null}
            </>
          )}

          <BottomNav />
        </div>
      }
    >
      <p className="text-xs text-gray-500">
        {getDateLabel(today?.date)}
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
            onClick={retry}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      ) : !detail ? (
        <Link
          to="/goal"
          className="mt-4 block rounded-lg border border-gray-200 p-4 text-sm"
        >
          아직 학습 목표가 없어요. 새 목표를 만들어 주세요.
        </Link>
      ) : (
        <>
          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              {detail.exam_name}
              {today && ` · ${getDday(today.d_day)}`}
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              {detail.exam_date.replaceAll("-", ".")} 시험
              {" · "}목표 {detail.target_rounds}회독
              <br />
              {today?.current_round != null
                ? `현재 ${today.current_round}회독 진행 중`
                : detail.has_plan
                  ? "저장된 학습 계획을 확인해 주세요."
                  : "학습 계획을 만드는 중이에요."}
            </p>
          </div>

          {!detail.has_plan ? (
            <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4">
              <h2 className="text-sm font-semibold">
                목표는 저장됐어요
              </h2>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                목차와 공부 시간을 확인하고
                <br />
                학습 계획 만들기를 완료해 주세요.
              </p>
            </div>
          ) : today ? (
            <>
              <div className="mt-5">
                <div className="flex items-center justify-between text-sm">
                  <span>전체 학습 진행률</span>
                  <span className="font-semibold">
                    {progress}%
                  </span>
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

              {tasks.map((task) => (
                <Link
                  key={task.id}
                  to="/today-study"
                  state={{ task }}
                  className="mt-4 block rounded-lg border border-gray-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-gray-500">
                    <span>
                      {task.round}회독 · {task.category}
                    </span>

                    <span className="shrink-0">
                      {statusLabels[task.status]}
                    </span>
                  </div>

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

              {tasks.length === 0 && (
                <p className="mt-5 text-sm text-gray-500">
                  {today.day_status === "OFF"
                    ? "오늘은 학습을 배정하지 않는 쉬는 날이에요."
                    : "오늘 배정된 학습이 없어요."}
                </p>
              )}

              {today.unrecorded_count > 0 && (
  <Link
    to="/unrecorded"
    className="mt-4 block rounded-lg border border-gray-200 bg-gray-50 p-4"
  >
    <p className="text-sm font-semibold">
      확인하지 않은 학습 기록 {today.unrecorded_count}개
    </p>

    <p className="mt-2 text-xs leading-5 text-gray-500">
      실제 진도를 입력하거나 미진행으로 확정해 주세요.
    </p>

    <span className="mt-3 inline-block text-xs font-semibold underline underline-offset-4">
      지난 학습 기록 확인
    </span>
  </Link>
)}

              <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h2 className="text-sm font-semibold">
                  {today.feasibility.achievable
                    ? "현재 계획으로 목표 달성 가능"
                    : "학습 조건 조정이 필요해요"}
                </h2>

                <p className="mt-2 text-xs leading-5 text-gray-500">
                  {today.feasibility.achievable
                    ? "남은 기간의 공부 가능 시간을 기준으로 시험 전까지 완료할 수 있을 것으로 예상해요."
                    : "목표와 남은 공부 가능 시간을 확인해 주세요."}
                </p>

                {!today.feasibility.achievable && (
                  <Link
                    to="/adjust-goal"
                    className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
                  >
                    목표 조정 확인
                  </Link>
                )}
              </div>

              {(today.warnings ?? []).map((warning, index) => (
                <p
                  key={`${warning.code}-${index}`}
                  role="status"
                  className="mt-3 text-xs leading-5 text-gray-500"
                >
                  {warning.message}
                </p>
              ))}
            </>
          ) : null}
        </>
      )}
    </MobileLayout>
  );
}