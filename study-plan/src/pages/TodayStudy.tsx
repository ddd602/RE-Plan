import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { StudyTask, StudyFlow } from "../api/studies";


export type { StudyTask, StudyFlow } from "../api/studies";

export function formatStudyDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

  return `${month}.${String(day).padStart(2, "0")} ${
    weekdays[date.getDay()]
  }`;
}

export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}분`;
  if (rest === 0) return `${hours}시간`;
  return `${hours}시간 ${rest}분`;
}

export default function TodayStudy() {
  const navigate = useNavigate();
  const location = useLocation();

  const task = (
    location.state as { task?: StudyTask } | null
  )?.task;

  function startRecord(mode: StudyFlow["mode"]) {
    if (!task) return;

    const flow: StudyFlow = {
      task,
      mode,
      completedEndPage: mode === "completed" ? task.endPage : null,
      actualMinutes: 0,
    };

    navigate("/study-record", { state: flow });
  }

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
          <span>오늘의 학습</span>
        </div>
      }
      bottom={<BottomNav />}
    >
      <h1 className="text-2xl font-bold leading-snug">
        오늘의 공부, 여기부터
      </h1>

      {!task ? (
        <div className="mt-5">
          <p className="text-sm text-gray-500">
            전달받은 학습 정보가 없어요.
          </p>
          <Link
            to="/today"
            className="mt-4 flex h-12 items-center justify-center rounded-lg border border-gray-300"
          >
            오늘 화면으로 돌아가기
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between gap-3 text-sm">
            <span>
              {formatStudyDate(task.date)} · 공부 가능 시간
            </span>
            <span className="font-semibold">
              {formatMinutes(Math.round(task.availableHours * 60))}
            </span>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500">
              {task.round}회독 · {task.category}
            </p>

            <h2 className="mt-3 text-base font-semibold">
              {task.title}
            </h2>

            <p className="mt-3 text-sm">
              {task.startPage}–{task.endPage}페이지
            </p>

            <p className="mt-3 text-xs text-gray-500">
              예상 {formatMinutes(task.estimatedMinutes)}
            </p>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">학습 기록</h2>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              예상 {formatMinutes(task.estimatedMinutes)}
              <br />
              완료한 범위와 실제 시간을 남겨 주세요.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => startRecord("completed")}
              className="h-12 rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              전체 완료로 기록
            </button>

            <button
              type="button"
              onClick={() => startRecord("partial")}
              className="h-12 rounded-lg border border-gray-300 text-sm font-semibold"
            >
              일부만 공부했어요
            </button>

            <button
              type="button"
              onClick={() => startRecord("missed")}
              className="h-12 rounded-lg border border-gray-300 text-sm font-semibold"
            >
              오늘 공부하지 못했어요
            </button>
          </div>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            여러 단원을 배정한 날에는
            <br />
            단원별로 완료 상태를 기록해요.
          </p>
        </>
      )}
    </MobileLayout>
  );
}