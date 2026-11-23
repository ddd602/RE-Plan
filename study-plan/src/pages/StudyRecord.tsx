import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import usePlanContext from "../hooks/usePlanContext";
import { ApiError } from "../api/client";
import { saveStudyRecord } from "../api/studies";
import type { StudyFlow, StudyStatus } from "../api/studies";
import { formatMinutes } from "./TodayStudy";

export default function StudyRecord() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    setStudyRecords,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const flow = location.state as StudyFlow | null;

  const [lastPage, setLastPage] = useState(
    flow?.completedEndPage == null
      ? ""
      : String(flow.completedEndPage)
  );

  const [minutes, setMinutes] = useState(
    flow?.mode === "missed"
      ? "0"
      : flow && flow.actualMinutes > 0
        ? String(flow.actualMinutes)
        : ""
  );

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] =
    useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  if (!flow?.task) {
    return (
      <MobileLayout title="실제 진도 기록">
        <Link to="/today">
          오늘 화면에서 학습을 선택해 주세요.
        </Link>
      </MobileLayout>
    );
  }

  const { task } = flow;
  const isMissed = flow.mode === "missed";
  const page = Number(lastPage);

  const validPage =
    lastPage.trim() !== "" &&
    Number.isInteger(page) &&
    page >= task.startPage &&
    page <= task.endPage;

  const completedPages =
    !isMissed && validPage ? page - task.startPage + 1 : 0;

  const totalPages = task.endPage - task.startPage + 1;
  const remainingPages = totalPages - completedPages;

  const statusLabel = isMissed
    ? "○ 미진행"
    : validPage && page === task.endPage
      ? "● 전체 완료"
      : "◐ 일부 진행";

  function clearErrors() {
    setError("");
    setFieldErrors({});
  }

  async function submitRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current) return;
    clearErrors();

    if (!isMissed && !validPage) {
      setError(
        `${task.startPage}–${task.endPage} 사이의 페이지를 입력해 주세요.`
      );
      return;
    }

    const actualMinutes = isMissed ? 0 : Number(minutes);

    if (
      !isMissed &&
      (minutes.trim() === "" ||
        !Number.isInteger(actualMinutes) ||
        actualMinutes < 0 ||
        actualMinutes > 1440)
    ) {
      setError("실제 공부 시간을 0~1440분 사이로 입력해 주세요.");
      return;
    }

    const status: StudyStatus = isMissed
      ? "missed"
      : page === task.endPage
        ? "completed"
        : "partial";

    savingRef.current = true;
    setIsSaving(true);

    try {
      const result = await saveStudyRecord(task, {
        status,
        completedEndPage: isMissed ? null : page,
        actualMinutes,
      });

      setStudyRecords((previous) => {
        const exists = previous.some(
          (item) => item.id === result.record.id
        );

        return exists
          ? previous.map((item) =>
              item.id === result.record.id ? result.record : item
            )
          : [...previous, result.record];
      });

      setPlan(null);
      setPlanRevision((revision) => revision + 1);

      navigate("/study-replan", {
        state: result,
        replace: true,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields);
      }

      setError(
        error instanceof Error
          ? error.message
          : "학습 기록을 저장하지 못했어요."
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
          <span>실제 진도 기록</span>
        </div>
      }
      bottom={
        <button
          type="submit"
          form="study-record-form"
          disabled={isSaving}
          className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "기록 저장 중…" : "기록 저장하고 자동 조정"}
        </button>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        어디까지 공부했나요?
      </h1>

      <div className="mt-5 rounded-lg border border-gray-200 p-4">
        <p className="text-xs text-gray-500">
          {task.round}회독 · {task.category}
        </p>

        <h2 className="mt-3 text-base font-semibold">
          {task.title}
        </h2>

        <p className="mt-3 text-sm">
          배정된 목표 {task.startPage}–{task.endPage}페이지
        </p>

        <p className="mt-3 text-xs text-gray-500">
          예상 {formatMinutes(task.estimatedMinutes)}
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm font-semibold">
        현재 상태 · {statusLabel}
      </div>

      <form
        id="study-record-form"
        onSubmit={submitRecord}
        aria-busy={isSaving}
        className="mt-4 flex flex-col gap-5"
      >
        {!isMissed && (
          <label className="flex flex-col gap-2 text-sm">
            마지막으로 완료한 페이지
            <input
              type="number"
              inputMode="numeric"
              min={task.startPage}
              max={task.endPage}
              step={1}
              required
              disabled={isSaving}
              value={lastPage}
              onChange={(event) => {
                setLastPage(event.target.value);
                clearErrors();
              }}
              aria-invalid={Boolean(fieldErrors.completed_page)}
              aria-describedby={
                fieldErrors.completed_page
                  ? "completed-page-error"
                  : undefined
              }
              placeholder={`${task.startPage}–${task.endPage}`}
              className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base disabled:opacity-50"
            />

            {fieldErrors.completed_page && (
              <span
                id="completed-page-error"
                className="text-xs text-red-600"
              >
                {fieldErrors.completed_page}
              </span>
            )}
          </label>
        )}

        <label className="flex flex-col gap-2 text-sm">
          실제 공부 시간
          <div className="flex h-12 items-center gap-2 rounded-lg border border-gray-300 px-3">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1440}
              step={1}
              required
              disabled={isMissed || isSaving}
              value={minutes}
              onChange={(event) => {
                setMinutes(event.target.value);
                clearErrors();
              }}
              aria-invalid={Boolean(fieldErrors.actual_minutes)}
              aria-describedby={
                fieldErrors.actual_minutes
                  ? "actual-minutes-error"
                  : undefined
              }
              className="min-w-0 flex-1 bg-transparent text-base disabled:opacity-50"
            />
            <span>분</span>
          </div>

          {fieldErrors.actual_minutes && (
            <span
              id="actual-minutes-error"
              className="text-xs text-red-600"
            >
              {fieldErrors.actual_minutes}
            </span>
          )}
        </label>

        {error && (
          <div>
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
            <Link
              to="/today"
              className="mt-2 inline-block text-xs underline"
            >
              오늘 화면에서 최신 기록 확인
            </Link>
          </div>
        )}

        {isSaving && (
          <p role="status" className="text-sm text-gray-500">
            학습 기록을 저장하고 있어요.
          </p>
        )}
      </form>

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          기록될 학습 범위
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {completedPages > 0
            ? `완료 ${task.startPage}–${page}p · ${completedPages}페이지`
            : "완료한 페이지 없음"}
          <br />
          {remainingPages > 0
            ? `남음 ${task.startPage + completedPages}–${task.endPage}p · ${remainingPages}페이지`
            : "배정된 범위를 모두 완료했어요."}
        </p>
      </div>

      <p className="mt-5 text-xs leading-5 text-gray-500">
        완료한 페이지는 같은 회독에서 다시 배정하지 않아요.
        <br />
        입력 가능 범위: {task.startPage}–{task.endPage}페이지
      </p>
    </MobileLayout>
  );
}