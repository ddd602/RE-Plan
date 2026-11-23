import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import { formatMinutes, formatStudyDate } from "./TodayStudy";
import type { SaveStudyResponse } from "../api/studies";

export default function StudyComplete() {
  const navigate = useNavigate();
  const location = useLocation();
  const result = location.state as SaveStudyResponse | null;

  if (!result?.record) {
    return (
      <MobileLayout title="학습 기록 완료">
        <Link to="/today">
          오늘 화면에서 학습 기록을 확인해 주세요.
        </Link>
      </MobileLayout>
    );
  }

  const {
    record,
    completedRange,
    nextStudy,
    needsGoalAdjustment,
  } = result;

  const heading =
    record.status === "completed"
      ? "이번 학습 목표를 마쳤어요"
      : record.status === "partial"
        ? "공부한 내용을 기록했어요"
        : "미진행으로 기록했어요";

  const status =
    record.status === "completed"
      ? "● 전체 완료"
      : record.status === "partial"
        ? "◐ 일부 진행"
        : "○ 미진행";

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
          <span>학습 기록 완료</span>
        </div>
      }
      bottom={
        <Link
          to="/today"
          replace
          className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
        >
          오늘로 돌아가기
        </Link>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        {heading}
      </h1>

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">{status}</h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {record.title}
          <br />
          {record.round}회독 ·{" "}
          {completedRange
            ? `${completedRange.start_page}–${completedRange.end_page}페이지`
            : "완료한 페이지 없음"}
        </p>
      </div>

      <label className="mt-5 flex flex-col gap-2 text-sm font-medium">
        실제 공부 시간
        <div className="flex h-12 items-center gap-2 rounded-lg border border-gray-300 px-3">
          <input
            readOnly
            value={record.actualMinutes}
            className="min-w-0 flex-1 bg-transparent text-base font-normal"
          />
          <span>분</span>
        </div>
      </label>

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          다음 학습 미리보기
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {nextStudy ? (
            <>
              {formatStudyDate(nextStudy.date)} · {nextStudy.round}회독
              <br />
              {nextStudy.title}
              <br />
              {nextStudy.startPage}–{nextStudy.endPage}페이지
              {" · "}예상 {formatMinutes(nextStudy.estimatedMinutes)}
            </>
          ) : (
            "현재 응답에 다음 학습이 없어요. 오늘 또는 캘린더에서 전체 일정을 확인해 주세요."
          )}
        </p>
      </div>

      {needsGoalAdjustment && (
        <Link
          to="/adjust-goal"
          className="mt-4 flex h-12 items-center justify-center rounded-lg border border-gray-300 text-sm font-semibold"
        >
          목표 조정 확인
        </Link>
      )}

      <p className="mt-5 text-xs leading-5 text-gray-500">
        학습 기록 저장이 완료됐어요.
      </p>
    </MobileLayout>
  );
}