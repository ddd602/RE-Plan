import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import { formatStudyDate } from "./TodayStudy";
import type { SaveStudyResponse } from "../api/studies";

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

  const { record, changes, needsGoalAdjustment } = result;

  const completedPages =
    record.completedEndPage === null
      ? 0
      : record.completedEndPage - record.startPage + 1;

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
          : changes.length > 0
            ? "남은 계획을 다시 맞췄어요"
            : "학습 기록을 저장했어요"}
      </h1>

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          {completedPages > 0
            ? `완료한 ${completedPages}페이지는 그대로`
            : "미진행 기록을 저장했어요"}
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {completedPages > 0
            ? `${record.startPage}–${record.completedEndPage}p 학습 기록을 저장했어요.`
            : "완료한 범위 없이 미진행 상태로 기록했어요."}
          <br />
          실제 공부 시간 {record.actualMinutes}분
        </p>
      </div>

      <h2 className="mt-6 text-base font-semibold">
        변경 전 → 변경 후
      </h2>

      <div className="mt-4 flex flex-col gap-3">
        {changes.length > 0 ? (
          changes.map((change) => (
            <div
              key={change.id}
              className="rounded-lg border border-gray-200 bg-gray-50 p-4"
            >
              <h3 className="text-sm font-semibold">
                {formatStudyDate(change.date)}
                {" · "}
                {change.availableHours}시간
              </h3>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                {change.before} → {change.after}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-500">
            변경된 일정이 없어요.
          </p>
        )}
      </div>

      {needsGoalAdjustment && (
        <Link
          to="/adjust-goal"
          className="mt-5 flex min-h-12 items-center justify-center rounded-lg border border-gray-300 px-3 text-sm font-semibold"
        >
          공부 시간이 부족해요 · 목표 조정하기
        </Link>
      )}

      <p className="mt-5 text-xs leading-5 text-gray-500">
        학습 불가일 제외 · 날짜별 가능 시간 이내
        <br />
        다음 날에 남은 분량을 모두 몰지 않아요.
      </p>
    </MobileLayout>
  );
}