import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import { createPlanPreview } from "../api/plans";

const weekdays = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];

function getWeekday(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return weekdays[new Date(year, month - 1, day).getDay()];
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export default function Schedule() {
  const navigate = useNavigate();

  const {
    goal,
    chapters,
    readingCount,
    strategy,
    personalSchedules,
    setPersonalSchedules,
    schedule,
    setPlan,
  } = usePlanContext();

  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const creatingRef = useRef(false);

  // 일정 입력 폼
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [hours, setHours] = useState("0");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  const sortedSchedules = [...personalSchedules].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const selectedWeekday = isValidDate(date) ? getWeekday(date) : "";

  const selectedBasicHours = schedule.find(
    (item) => item.day === selectedWeekday
  )?.hours;

  function closeForm() {
    setIsFormOpen(false);
    setEditingDate(null);
    setDate("");
    setHours("0");
    setReason("");
    setFormError("");
  }

  function openAddForm() {
    setEditingDate(null);
    setDate("");
    setHours("0");
    setReason("");
    setFormError("");
    setError("");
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
    setIsFormOpen(true);
  }

  function changeDate(nextDate: string) {
    setDate(nextDate);
    setFormError("");

    // 새 일정에서는 선택한 날짜의 기존 설정 또는 기본 시간을 표시
    if (editingDate !== null || !isValidDate(nextDate)) return;

    const existing = personalSchedules.find(
      (item) => item.date === nextDate
    );

    if (existing) {
      setHours(String(existing.hours));
      setReason(existing.reason);
      return;
    }

    const basicHours = schedule.find(
      (item) => item.day === getWeekday(nextDate)
    )?.hours;

    setHours(String(basicHours ?? 0));
    setReason("");
  }

  function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (creatingRef.current) return;

    setFormError("");

    if (!isValidDate(date)) {
      setFormError("올바른 날짜를 선택해 주세요.");
      return;
    }

    if (goal.startDate && date < goal.startDate) {
      setFormError("학습 시작일 이후의 날짜를 선택해 주세요.");
      return;
    }

    if (goal.examDate && date > goal.examDate) {
      setFormError("시험 날짜까지의 날짜를 선택해 주세요.");
      return;
    }

    const availableHours = Number(hours);

    if (
      hours.trim() === "" ||
      !Number.isFinite(availableHours) ||
      availableHours < 0 ||
      availableHours > 24
    ) {
      setFormError("공부 가능 시간을 0~24시간 사이로 입력해 주세요.");
      return;
    }

    // 수정하면서 다른 일정이 있는 날짜로 옮기는 경우 덮어쓰기 방지
    if (
      editingDate !== null &&
      editingDate !== date &&
      personalSchedules.some((item) => item.date === date)
    ) {
      setFormError(
        "이미 일정이 있는 날짜예요. 해당 날짜의 수정 버튼을 눌러 주세요."
      );
      return;
    }

    const newSchedule = {
      date,
      hours: availableHours,
      reason: reason.trim(),
    };

    setPersonalSchedules((previous) => {
      const remaining = previous.filter(
        (item) =>
          item.date !== date &&
          (editingDate === null || item.date !== editingDate)
      );

      return [...remaining, newSchedule].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
    });

    // 입력 조건이 바뀌었으므로 이전 미리보기는 초기화
    setPlan(null);
    setError("");
    closeForm();
  }

  function deleteSchedule(targetDate: string) {
    if (creatingRef.current) return;

    setPersonalSchedules((previous) =>
      previous.filter((item) => item.date !== targetDate)
    );

    setPlan(null);
    setError("");

    if (editingDate === targetDate) {
      closeForm();
    }
  }

  async function handleCreatePlan() {
    if (creatingRef.current || isFormOpen) return;

    creatingRef.current = true;
    setError("");
    setIsCreating(true);
    setPlan(null);

    try {
      const result = await createPlanPreview({
        goal,
        chapters,
        readingCount,
        strategy,
        schedule,
        personalSchedules,
      });

      setPlan(result);
      navigate("/preview");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "계획을 생성하지 못했어요. 다시 시도해 주세요."
      );
    } finally {
      creatingRef.current = false;
      setIsCreating(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isCreating}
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
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {isFormOpen && (
            <p className="text-xs text-gray-500">
              입력 중인 일정을 저장하거나 취소해 주세요.
            </p>
          )}

          <button
            type="button"
            onClick={handleCreatePlan}
            disabled={isCreating || isFormOpen}
            className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCreating
              ? "계획 생성 중..."
              : "맞춤 학습 계획 만들기"}
          </button>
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

      {/* 등록된 개인 일정 */}
      <div className="mt-5 flex flex-col gap-4">
        {sortedSchedules.length === 0 ? (
          <p className="text-sm text-gray-500">
            등록한 개인 일정이 없어요.
          </p>
        ) : (
          sortedSchedules.map((item) => {
            const weekday = getWeekday(item.date);

            const basicHours = schedule.find(
              (entry) => entry.day === weekday
            )?.hours;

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
                  {item.hours}시간
                  {item.reason
                    ? ` / ${item.reason}`
                    : item.hours === 0
                      ? " / 학습 불가일"
                      : ""}
                </p>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(item.date)}
                    disabled={isCreating || isFormOpen}
                    aria-label={`${item.date} 일정 수정`}
                    className="min-h-11 rounded-lg border border-gray-300 px-4 text-xs font-semibold disabled:opacity-40"
                  >
                    수정
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteSchedule(item.date)}
                    disabled={isCreating || isFormOpen}
                    aria-label={`${item.date} 일정 삭제`}
                    className="min-h-11 rounded-lg border border-gray-300 px-4 text-xs disabled:opacity-40"
                  >
                    삭제
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 날짜별 시간 추가 */}
      {!isFormOpen && (
        <button
          type="button"
          disabled={isCreating}
          onClick={openAddForm}
          className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
        >
          + 날짜별 시간 추가
        </button>
      )}

      {/* 추가 및 수정 폼 */}
      {isFormOpen && (
        <form
          onSubmit={saveSchedule}
          className="mt-4 rounded-lg border border-gray-200 bg-white p-4"
        >
          <h2 className="text-base font-semibold">
            {editingDate ? "개인 일정 수정" : "날짜별 시간 추가"}
          </h2>

          <label className="mt-4 flex flex-col gap-2 text-sm">
            날짜
            <input
              type="date"
              required
              autoFocus
              min={goal.startDate || undefined}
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
            1.5는 1시간 30분이에요. 0이면 학습을 배정하지 않아요.
          </p>

          <label className="mt-4 flex flex-col gap-2 text-sm">
            일정 메모 (선택)
            <input
              type="text"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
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
              className="h-12 rounded-lg border border-gray-300 text-sm font-semibold"
            >
              취소
            </button>

            <button
              type="submit"
              className="h-12 rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              일정 저장
            </button>
          </div>
        </form>
      )}

      {/* 학습 불가일 안내 */}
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