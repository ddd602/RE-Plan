import { useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ChevronLeft,
  List,
  CalendarDays,
  BookOpen,
  FileText,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import {
  createGoal,
  updateGoalExamDate,
  validateGoal,
} from "../api/goal";
import { ApiError } from "../api/client";
import type { Goal } from "../contexts/PlanContext";

const fieldClass =
  "flex h-12 items-center gap-3 rounded-xl border " +
  "border-[var(--app-border)] bg-[var(--app-card)] px-3 " +
  "focus-within:ring-2 focus-within:ring-[var(--app-nav-active)]";

const inputClass =
  "h-full min-w-0 flex-1 bg-transparent text-sm " +
  "text-[var(--app-text)] outline-none disabled:opacity-60";

const iconClass = "shrink-0 text-[var(--app-muted)]";

const serverFieldNames: Record<keyof Goal, string> = {
  examName: "exam_name",
  examDate: "exam_date",
  startDate: "start_date",
  bookTitle: "book_title",
  lastPage: "book_last_page",
};

export default function SetGoal() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isEditMode = searchParams.get("mode") === "edit";

  const {
    goal,
    setGoal,
    goalId,
    setGoalId,
    bookId,
    setBookId,
    savedGoal,
    setSavedGoal,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const submittingRef = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] =
    useState<Record<string, string>>({});

  const isRegistered = goalId !== null;

  // 현재 서버 명세에서는 등록 후 시험 날짜만 수정 가능
  const registrationFieldsDisabled =
    isSubmitting || isRegistered || isEditMode;

  function changeField<K extends keyof Goal>(
    field: K,
    value: Goal[K]
  ) {
    setGoal((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");

    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next[serverFieldNames[field]];
      return next;
    });
  }

  function renderFieldError(field: keyof Goal) {
    const message = fieldErrors[serverFieldNames[field]];

    if (!message) return null;

    return (
      <span
        id={`goal-${field}-error`}
        className="text-xs text-red-600"
      >
        {message}
      </span>
    );
  }

  function errorProps(field: keyof Goal) {
    const hasError = Boolean(fieldErrors[serverFieldNames[field]]);

    return {
      "aria-invalid": hasError,
      "aria-describedby": hasError
        ? `goal-${field}-error`
        : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError("");
    setFieldErrors({});

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      if (isEditMode && goalId === null) {
        throw new Error(
          "수정할 목표를 불러오지 못했어요. 내 목표 화면에서 다시 선택해 주세요."
        );
      }

      validateGoal(goal);

      const normalizedGoal: Goal = {
        ...goal,
        examName: goal.examName.trim(),
        bookTitle: goal.bookTitle.trim(),
      };

      if (goalId === null) {
        const result = await createGoal(normalizedGoal);

        setGoalId(result.goal_id);
        setBookId(result.book_id);
        setPlan(null);
        setPlanRevision((previous) => previous + 1);
      } else {
        if (bookId === null || savedGoal === null) {
          throw new Error(
            "저장된 목표·교재 정보를 불러오지 못했어요."
          );
        }

        // 서버가 지원하지 않는 변경을 조용히 누락하지 않도록 확인
        if (
          normalizedGoal.examName !== savedGoal.examName ||
          normalizedGoal.startDate !== savedGoal.startDate ||
          normalizedGoal.bookTitle !== savedGoal.bookTitle ||
          normalizedGoal.lastPage !== savedGoal.lastPage
        ) {
          throw new Error(
            "현재 서버에서는 등록된 시험명·시작일·교재 정보를 수정할 수 없어요."
          );
        }

        if (normalizedGoal.examDate !== savedGoal.examDate) {
          await updateGoalExamDate(
            goalId,
            normalizedGoal.examDate
          );

          // 날짜 변경 성공 시 기존 미리보기를 무효화.
          // 재계획 여부와 무관하게 최신 서버 데이터를 다시 조회.
          setPlan(null);
          setPlanRevision((previous) => previous + 1);
        }
      }

      setGoal(normalizedGoal);
      setSavedGoal(normalizedGoal);

      navigate(isEditMode ? "/mygoal" : "/contents");
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields);
      }

      setError(
        error instanceof Error
          ? error.message
          : "목표를 저장하지 못했어요. 다시 시도해 주세요."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSubmitting}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span>
            {isEditMode ? "시험 날짜 수정" : "학습 목표 등록"}
          </span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            form="goal-form"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white disabled:opacity-40"
          >
            {isSubmitting
              ? "저장 중..."
              : isEditMode
                ? "변경 내용 저장"
                : "목차 등록하기"}
          </button>
        </div>
      }
    >
      {!isEditMode && (
        <OnboardingProgress step={1} label="목표" />
      )}

      <h1 className="text-2xl font-bold leading-snug">
        {isEditMode
          ? "시험 날짜를 다시 정해요"
          : "도착할 목표를 알려주세요"}
      </h1>

      <form
        id="goal-form"
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <label className="mt-6 flex flex-col gap-2 text-sm">
          시험명

          <div className={fieldClass}>
            <List
              size={18}
              className={iconClass}
              aria-hidden="true"
            />

            <input
              name="exam_name"
              required
              value={goal.examName}
              disabled={registrationFieldsDisabled}
              onChange={(event) =>
                changeField("examName", event.target.value)
              }
              placeholder="SQLD"
              className={inputClass}
              {...errorProps("examName")}
            />
          </div>

          {renderFieldError("examName")}
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          시험날짜

          <div className={fieldClass}>
            <CalendarDays
              size={18}
              className={iconClass}
              aria-hidden="true"
            />

            <input
              name="exam_date"
              type="date"
              required
              value={goal.examDate}
              disabled={isSubmitting}
              onChange={(event) =>
                changeField("examDate", event.target.value)
              }
              className={inputClass}
              {...errorProps("examDate")}
            />
          </div>

          {renderFieldError("examDate")}
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          학습 시작일

          <div className={fieldClass}>
            <CalendarDays
              size={18}
              className={iconClass}
              aria-hidden="true"
            />

            <input
              name="start_date"
              type="date"
              required
              value={goal.startDate}
              disabled={registrationFieldsDisabled}
              onChange={(event) =>
                changeField("startDate", event.target.value)
              }
              className={inputClass}
              {...errorProps("startDate")}
            />
          </div>

          {renderFieldError("startDate")}
        </label>

        <label className="mt-6 flex flex-col gap-2 text-sm">
          교재명

          <div className={fieldClass}>
            <BookOpen
              size={18}
              className={iconClass}
              aria-hidden="true"
            />

            <input
              name="book_title"
              required
              value={goal.bookTitle}
              disabled={registrationFieldsDisabled}
              onChange={(event) =>
                changeField("bookTitle", event.target.value)
              }
              placeholder="SQLD자격증 대비 문제집"
              className={inputClass}
              {...errorProps("bookTitle")}
            />
          </div>

          {renderFieldError("bookTitle")}
        </label>

        <label className="mt-6 flex flex-col gap-2 text-sm">
          교재 마지막 페이지

          <div className={fieldClass}>
            <FileText
              size={18}
              className={iconClass}
              aria-hidden="true"
            />

            <input
              name="book_last_page"
              type="number"
              min={1}
              step={1}
              required
              value={goal.lastPage ?? ""}
              disabled={registrationFieldsDisabled}
              onChange={(event) =>
                changeField(
                  "lastPage",
                  event.target.value === ""
                    ? null
                    : Number(event.target.value)
                )
              }
              placeholder="300 페이지"
              className={inputClass}
              {...errorProps("lastPage")}
            />
          </div>

          {renderFieldError("lastPage")}
        </label>
      </form>

      <p className="mt-3 text-xs text-gray-500">
        학습 시작일 이후의 시험날짜를 선택해 주세요.
      </p>

      {(isRegistered || isEditMode) && (
        <p className="mt-3 text-xs leading-5 text-gray-500">
          등록된 목표는 시험 날짜를 수정할 수 있어요.
          <br />
          시험명·시작일·교재 정보는 현재 수정이 지원되지 않아요.
        </p>
      )}
    </MobileLayout>
  );
}