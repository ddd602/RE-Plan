import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import { formatMinutes, formatStudyDate } from "./TodayStudy";
import type {
  SaveStudyResponse,
  ScheduleChange,
} from "../api/studies";

function TaskList({
  items,
}: {
  items: ScheduleChange["before"];
}) {
  if (items.length === 0) {
    return <p className="text-xs text-gray-500">배정된 학습 없음</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="text-xs leading-5 text-gray-500">
          {item.chapter_title}
          <br />
          {item.start_page}–{item.end_page}p
          {" · "}예상 {formatMinutes(item.estimated_minutes)}
        </li>
      ))}
    </ul>
  );
}

export default function StudyReplan() {
  const navigate = useNavigate();
  const location = useLocation();
  const result = location.state as SaveStudyResponse | null;

  if (!result?.record) {
    return (
      <MobileLayout title="계획 자동 재조정">
        <Link to="/today">
          오늘 화면에서 학습 기록을 확인해 주세요.
        </Link>
      </MobileLayout>
    );
  }

  const {
    record,
    changes,
    completedRange,
    remainingRange,
    planChange,
    needsGoalAdjustment,
  } = result;

  const completedPages = completedRange
    ? completedRange.end_page - completedRange.start_page + 1
    : 0;

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/today")}
            aria-label="오늘 화면으로 돌아가기"
            className="flex h-11 w-11 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>
          <span>계획 자동 재조정</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() =>
              navigate("/study-complete", { state: result })
            }
            className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
          >
            확인하고 기록 완료
          </button>

          <Link
            to="/today"
            className="flex h-12 items-center justify-center rounded-lg border border-gray-300 text-sm font-semibold"
          >
            오늘로 돌아가기
          </Link>
        </div>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        {needsGoalAdjustment
          ? "남은 공부 시간을 확인해 주세요"
          : planChange
            ? "남은 계획을 다시 맞췄어요"
            : "학습 기록을 저장했어요"}
      </h1>

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          {completedPages > 0
            ? `완료한 ${completedPages}페이지를 기록했어요`
            : "미진행 기록을 저장했어요"}
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {completedRange
            ? `${completedRange.start_page}–${completedRange.end_page}p 학습 기록을 저장했어요.`
            : "완료한 범위 없이 미진행 상태로 기록했어요."}
          <br />
          실제 공부 시간 {record.actualMinutes}분

          {remainingRange && (
            <>
              <br />
              남은 범위 {remainingRange.start_page}–
              {remainingRange.end_page}p
            </>
          )}
        </p>
      </div>

      <h2 className="mt-6 text-base font-semibold">
        변경 전 → 변경 후
      </h2>

      <div className="mt-4 flex flex-col gap-3">
        {changes.length > 0 ? (
          changes.map((change, index) => (
            <div
              key={`${change.date}-${index}`}
              className="rounded-lg border border-gray-200 bg-gray-50 p-4"
            >
              <h3 className="text-sm font-semibold">
                {formatStudyDate(change.date)}
              </h3>

              <div className="mt-3">
                <p className="mb-1 text-xs font-semibold">변경 전</p>
                <TaskList items={change.before} />
              </div>

              <div className="mt-3 border-t border-gray-200 pt-3">
                <p className="mb-1 text-xs font-semibold">변경 후</p>
                <TaskList items={change.after} />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-500">
            {planChange
              ? "계획을 다시 계산했으며 표시할 날짜별 변경 내역은 없어요."
              : "일정 변경 없이 학습 기록을 저장했어요."}
          </p>
        )}
      </div>

      {(planChange?.preserved?.length ?? 0) > 0 && (
        <div className="mt-4 rounded-lg border border-gray-200 p-4">
          <h2 className="text-sm font-semibold">유지된 완료 범위</h2>

          {planChange?.preserved?.map((range, index) => (
            <p
              key={index}
              className="mt-2 text-xs leading-5 text-gray-500"
            >
              {range.round}회독 · {range.start_page}–
              {range.end_page}페이지
            </p>
          ))}
        </div>
      )}

      {needsGoalAdjustment && (
        <Link
          to="/adjust-goal"
          className="mt-5 flex min-h-12 items-center justify-center rounded-lg border border-gray-300 px-3 text-sm font-semibold"
        >
          공부 시간이 부족해요 · 목표 조정하기
        </Link>
      )}

      <p className="mt-5 text-xs leading-5 text-gray-500">
        완료한 기록은 유지하고,
        <br />
        남은 공부 가능 시간에 맞춰 계획을 조정해요.
      </p>
    </MobileLayout>
  );
}