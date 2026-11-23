import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";

import {
  createPlanPreview,
  deletePersonalSchedule,
  exceptionToSchedule,
  getPersonalSchedules,
  hoursToMinutes,
  isValidDate,
  savePersonalSchedule,
  weeklyToSchedule,
} from "../api/plans";

import type { PersonalSchedule } from "../contexts/PlanContext";

const weekdays = [
  "일요일", "월요일", "화요일", "수요일",
  "목요일", "금요일", "토요일",
];

function getWeekday(date: string) {
  return weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

function getKoreaDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")}`;
}

export default function Schedule() {
  const navigate = useNavigate();

  const {
    goal,
    goalId,
    personalSchedules,
    setPersonalSchedules,
    schedule,
    setSchedule,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const busyRef = useRef(false);
  const [operation, setOperation] = useState<
    "save" | "delete" | "create" | null
  >(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [hours, setHours] = useState("0");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setLoadError("");

      try {
        if (goalId === null) {
          throw new Error("학습 목표를 먼저 불러와 주세요.");
        }

        const result = await getPersonalSchedules(
          goalId,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setPersonalSchedules(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "개인 일정을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, retryCount, setPersonalSchedules]);

  const busy = operation !== null;
  const blocked = busy || isLoading || Boolean(loadError);
  const today = getKoreaDate();
  const minimumDate = goal.startDate > today ? goal.startDate : today;

  const sortedSchedules = [...personalSchedules].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const selectedWeekday = isValidDate(date) ? getWeekday(date) : "";
  const selectedBasicHours = schedule.find(
    (item) => item.day === selectedWeekday
  )?.hours;

  function invalidatePlan() {
    setPlan(null);
    setPlanRevision((revision) => revision + 1);
  }

  function upsertLocal(item: PersonalSchedule) {
    setPersonalSchedules((previous) =>
      [...previous.filter((entry) => entry.date !== item.date), item]
        .sort((a, b) => a.date.localeCompare(b.date))
    );
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingDate(null);
    setDate("");
    setHours("0");
    setReason("");
    setFormError("");
  }

  function openAddForm() {
    closeForm();
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  function openEditForm(targetDate: string) {
    const item = personalSchedules.find(
      (entry) => entry.date === targetDate
    );
    if (!item) return;

    setEditingDate(item.date);
    setDate(item.date);
    setHours(String(item.hours));
    setReason(item.reason);
    setFormError("");
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  function changeDate(nextDate: string) {
    setDate(nextDate);
    setFormError("");

    if (editingDate !== null || !isValidDate(nextDate)) return;

    const existing = personalSchedules.find(
      (item) => item.date === nextDate
    );

    const basicHours = schedule.find(
      (item) => item.day === getWeekday(nextDate)
    )?.hours;

    setHours(String(existing?.hours ?? basicHours ?? 0));
    setReason(existing?.reason ?? "");
  }

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busyRef.current || blocked || goalId === null) return;

    setFormError("");
    setError("");
    setNotice("");

    if (
      !isValidDate(date) ||
      date < minimumDate ||
      (goal.examDate && date > goal.examDate)
    ) {
      setFormError("오늘 이후이면서 학습 기간 안에 있는 날짜를 선택해 주세요.");
      return;
    }

    if (editingDate && editingDate < today) {
      setFormError("지난 날짜의 일정은 수정할 수 없어요.");
      return;
    }

    if (
      editingDate !== null &&
      editingDate !== date &&
      personalSchedules.some((item) => item.date === date)
    ) {
      setFormError("이미 일정이 있는 날짜예요. 해당 일정에서 수정해 주세요.");
      return;
    }

    if (hours.trim() === "") {
      setFormError("공부 가능 시간을 입력해 주세요.");
      return;
    }

    let availableMinutes: number;

    try {
      availableMinutes = hoursToMinutes(Number(hours));
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "시간을 확인해 주세요."
      );
      return;
    }

    if (Array.from(reason.trim()).length > 200) {
      setFormError("일정 메모는 200자 이하로 입력해 주세요.");
      return;
    }

    busyRef.current = true;
    setOperation("save");

    let newDateSaved = false;

    try {
      const result = await savePersonalSchedule(goalId, {
        date,
        hours: availableMinutes / 60,
        reason: reason.trim(),
      });

      upsertLocal(exceptionToSchedule(result.exception));
      if (result.weekly) {
        setSchedule(weeklyToSchedule(result.weekly));
      }

      newDateSaved = true;
      invalidatePlan();

      let planChanged = Boolean(result.plan_change);

      if (editingDate !== null && editingDate !== date) {
        const deleted = await deletePersonalSchedule(
          goalId,
          editingDate
        );

        setPersonalSchedules((previous) =>
          previous.filter((item) => item.date !== editingDate)
        );

        planChanged = planChanged || Boolean(deleted.plan_change);
      }

      closeForm();
      setNotice(
        planChanged
          ? "일정을 저장하고 학습 계획을 조정했어요."
          : "일정을 저장했어요."
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "일정을 저장하지 못했어요.";

      if (
        newDateSaved &&
        editingDate !== null &&
        editingDate !== date
      ) {
        closeForm();
        setError(
          `새 날짜 ${date}의 저장은 완료됐지만, 기존 ${editingDate} 일정 삭제를 확인하지 못했어요. 목록을 새로 불러와 확인해 주세요. ${message}`
        );
      } else {
        setFormError(message);
      }
    } finally {
      busyRef.current = false;
      setOperation(null);
    }
  }

  async function deleteSchedule(targetDate: string) {
    if (busyRef.current || blocked || goalId === null) return;

    busyRef.current = true;
    setOperation("delete");
    setError("");
    setNotice("");

    try {
      const result = await deletePersonalSchedule(goalId, targetDate);

      setPersonalSchedules((previous) =>
        previous.filter((item) => item.date !== targetDate)
      );

      invalidatePlan();
      setNotice(
        result.plan_change
          ? "일정을 삭제하고 학습 계획을 조정했어요."
          : "일정을 삭제했어요. 해당 날짜는 요일별 기본 시간을 사용해요."
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "일정을 삭제하지 못했어요."
      );
    } finally {
      busyRef.current = false;
      setOperation(null);
    }
  }

  async function handleCreatePlan() {
    if (
      busyRef.current ||
      blocked ||
      isFormOpen ||
      goalId === null
    ) return;

    busyRef.current = true;
    setOperation("create");
    setError("");

    try {
      const result = await createPlanPreview(goalId);

      setPlan(result.plan);
      setPlanRevision((revision) => revision + 1);
      navigate("/preview");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "계획을 생성하지 못했어요."
      );
    } finally {
      busyRef.current = false;
      setOperation(null);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={busy}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <span>개인 일정 설정</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">{error}</p>
          )}

          {isFormOpen && (
            <p className="text-xs text-gray-500">
              입력 중인 일정을 저장하거나 취소해 주세요.
            </p>
          )}

          {goalId === null ? (
            <Link
              to="/goal"
              className="flex h-12 items-center justify-center rounded-lg bg-neutral-900 text-white"
            >
              학습 목표 불러오기
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleCreatePlan}
              disabled={blocked || isFormOpen}
              className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {operation === "create"
                ? "계획 생성 중..."
                : "맞춤 학습 계획 만들기"}
            </button>
          )}
        </div>
      }
    >
      <OnboardingProgress step={5} label="개인 일정" />

      <h1 className="text-2xl font-bold leading-snug">
        약속과 쉬는 날도 반영해요
      </h1>

      <p className="mt-4 text-xs leading-relaxed text-gray-500">
        날짜별 시간은 요일별 기본 시간보다 우선해요.
      </p>

      {isLoading && (
        <p role="status" className="mt-4 text-sm text-gray-500">
          개인 일정을 불러오고 있어요.
        </p>
      )}

      {loadError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {loadError}
        </p>
      )}

      {notice && (
        <p role="status" className="mt-4 text-sm text-gray-600">
          {notice}
        </p>
      )}

      {goalId !== null && (
        <button
          type="button"
          disabled={busy || isLoading || isFormOpen}
          onClick={() => {
            setError("");
            setRetryCount((count) => count + 1);
          }}
          className="mt-3 text-xs underline underline-offset-4 disabled:opacity-40"
        >
          일정 목록 새로 불러오기
        </button>
      )}

      {!isLoading && !loadError && (
        <div className="mt-5 flex flex-col gap-4">
          {sortedSchedules.length === 0 ? (
            <p className="text-sm text-gray-500">
              등록한 개인 일정이 없어요.
            </p>
          ) : sortedSchedules.map((item) => {
            const weekday = getWeekday(item.date);
            const basicHours = schedule.find(
              (entry) => entry.day === weekday
            )?.hours;
            const isPast = item.date < today;

            return (
              <div
                key={item.date}
                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
              >
                <p className="text-sm font-semibold">
                  {item.date.split("-").join(".")} {weekday}
                </p>

                <p className="mt-2 text-xs leading-relaxed text-gray-500">
                  기본 {basicHours ?? "미설정"}
                  {basicHours !== undefined && "시간"}
                  {" → "}
                  {Number(item.hours.toFixed(2))}시간
                  {item.reason
                    ? ` / ${item.reason}`
                    : item.hours === 0 ? " / 학습 불가일" : ""}
                </p>

                {isPast && (
                  <p className="mt-2 text-xs text-gray-500">
                    지난 날짜는 수정할 수 없어요.
                  </p>
                )}

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(item.date)}
                    disabled={blocked || isFormOpen || isPast}
                    aria-label={`${item.date} 일정 수정`}
                    className="min-h-11 rounded-lg border border-gray-300 px-4 text-xs font-semibold disabled:opacity-40"
                  >
                    수정
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteSchedule(item.date)}
                    disabled={blocked || isFormOpen || isPast}
                    aria-label={`${item.date} 일정 삭제`}
                    className="min-h-11 rounded-lg border border-gray-300 px-4 text-xs disabled:opacity-40"
                  >
                    삭제
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isFormOpen && (
        <button
          type="button"
          disabled={blocked}
          onClick={openAddForm}
          className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
        >
          + 날짜별 시간 추가
        </button>
      )}

      {isFormOpen && (
        <form
          onSubmit={saveSchedule}
          className="mt-4 rounded-lg border border-gray-200 bg-white p-4"
        >
          <fieldset disabled={busy}>
            <h2 className="text-base font-semibold">
              {editingDate ? "개인 일정 수정" : "날짜별 시간 추가"}
            </h2>

            <label className="mt-4 flex flex-col gap-2 text-sm">
              날짜
              <input
                type="date"
                required
                autoFocus
                min={minimumDate}
                max={goal.examDate || undefined}
                value={date}
                onChange={(event) => changeDate(event.target.value)}
                className="h-12 w-full min-w-0 rounded-lg border border-gray-300 px-3"
              />
            </label>

            {selectedWeekday && (
              <p className="mt-2 text-xs text-gray-500">
                {selectedWeekday} 기본 공부 시간:{" "}
                {selectedBasicHours === undefined
                  ? "미설정"
                  : `${selectedBasicHours}시간`}
              </p>
            )}

            <label className="mt-4 flex flex-col gap-2 text-sm">
              이날 공부 가능 시간
              <div className="flex h-12 items-center gap-2 rounded-lg border border-gray-300 px-3">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={24}
                  step="any"
                  required
                  value={hours}
                  onChange={(event) => {
                    setHours(event.target.value);
                    setFormError("");
                  }}
                  placeholder="예: 1.5"
                  className="h-full min-w-0 flex-1 bg-transparent"
                />
                <span className="text-sm text-gray-500">시간</span>
              </div>
            </label>

            <p className="mt-2 text-xs text-gray-500">
              1.5는 1시간 30분이에요. 분 단위로 반올림해 저장해요.
              <br />
              0이면 학습을 배정하지 않아요.
            </p>

            <label className="mt-4 flex flex-col gap-2 text-sm">
              일정 메모 (선택)
              <input
                type="text"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setFormError("");
                }}
                placeholder="예: 개인 약속"
                className="h-12 w-full rounded-lg border border-gray-300 px-3"
              />
            </label>

            {formError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {formError}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="h-12 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
              >
                취소
              </button>

              <button
                type="submit"
                className="h-12 rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
              >
                {operation === "save" ? "저장 중..." : "일정 저장"}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">
          학습 불가일은 쉬는 날이에요
        </p>
        <p className="mt-2 text-xs leading-5 text-gray-500">
          미완료로 처리하지 않으며
          <br />
          학습 완료율에도 불이익을 주지 않아요.
        </p>
      </div>
    </MobileLayout>
  );
}