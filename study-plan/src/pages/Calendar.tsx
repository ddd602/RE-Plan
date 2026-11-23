import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import useSavedGoal from "../hooks/useSavedGoal";
import usePlanContext from "../hooks/usePlanContext";
import { isValidDate } from "../api/plans";

import {
  getCalendarMonth,
  getCalendarDay,
  getKoreaDateKey,
  formatCalendarDate,
  formatStudyMinutes,
} from "../api/calendar";

import type { CalendarMonth, DayView } from "../api/calendar";

const statusLabels = {
  PLANNED: "학습 예정",
  DONE: "완료",
  PARTIAL: "일부 진행",
  SKIPPED: "미진행",
  OFF: "학습 불가일",
  UNRECORDED: "기록 미입력",
} as const;

const statusMarks = {
  PLANNED: "·",
  DONE: "●",
  PARTIAL: "◐",
  SKIPPED: "○",
  OFF: "—",
  UNRECORDED: "!",
} as const;

export default function Calendar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const saved = useSavedGoal();
  const { personalSchedules, planRevision } = usePlanContext();

  const detail = saved.data?.detail;
  const goalId =
    !saved.isLoading && !saved.error && detail?.has_plan
      ? detail.id
      : null;

  const queryDate = searchParams.get("date") ?? "";
  const selectedDate = isValidDate(queryDate)
    ? queryDate
    : getKoreaDateKey();

  const monthKey = selectedDate.slice(0, 7);
  const [year, monthNumber] = monthKey.split("-").map(Number);

  const blankCount =
    (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;

  const lastDay = new Date(
    Date.UTC(year, monthNumber, 0)
  ).getUTCDate();

  const [monthData, setMonthData] = useState<CalendarMonth | null>(null);
  const [dayData, setDayData] = useState<DayView | null>(null);
  const [monthLoading, setMonthLoading] = useState(false);
  const [dayLoading, setDayLoading] = useState(false);
  const [monthError, setMonthError] = useState("");
  const [dayError, setDayError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const notice = (
    location.state as { notice?: string } | null
  )?.notice;

  useEffect(() => {
    const controller = new AbortController();
    setMonthData(null);
    setMonthError("");

    if (goalId === null) {
      setMonthLoading(false);
      return () => controller.abort();
    }

    setMonthLoading(true);

    async function load() {
      try {
        const result = await getCalendarMonth(
          goalId as number,
          monthKey,
          controller.signal
        );

        if (!controller.signal.aborted) setMonthData(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setMonthError(
            error instanceof Error
              ? error.message
              : "캘린더를 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) setMonthLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, monthKey, planRevision, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    setDayData(null);
    setDayError("");

    if (goalId === null) {
      setDayLoading(false);
      return () => controller.abort();
    }

    setDayLoading(true);

    async function load() {
      try {
        const result = await getCalendarDay(
          goalId as number,
          selectedDate,
          controller.signal
        );

        if (!controller.signal.aborted) setDayData(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setDayError(
            error instanceof Error
              ? error.message
              : "선택한 날짜의 학습을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) setDayLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, selectedDate, planRevision, retryCount]);

  function selectDate(value: string) {
    setSearchParams({ date: value }, { replace: true });
  }

  function changeMonth(direction: number) {
    const next = new Date(Date.UTC(
      year,
      monthNumber - 1 + direction,
      1
    ));

    selectDate(next.toISOString().slice(0, 10));
  }

  // 날짜를 바꾼 직후에도 이전 날짜의 응답을 보여주지 않음
  const currentMonth =
    monthData?.month === monthKey ? monthData : null;

  const currentDay =
    dayData?.date === selectedDate ? dayData : null;

  const exception = personalSchedules.find(
    (item) => item.date === selectedDate
  );

  const isPast = selectedDate < getKoreaDateKey();

  const inStudyPeriod = Boolean(
    detail &&
    selectedDate >= detail.start_date &&
    selectedDate <= detail.exam_date
  );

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
          <span>캘린더</span>
        </div>
      }
      bottom={<BottomNav />}
    >
      {saved.isLoading ? (
        <p role="status" className="text-sm text-gray-500">
          학습 목표를 불러오고 있어요.
        </p>
      ) : saved.error ? (
        <div>
          <p role="alert" className="text-sm text-red-600">
            {saved.error}
          </p>
          <button
            type="button"
            onClick={saved.retry}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      ) : !detail || !detail.has_plan ? (
        <Link
          to="/goal"
          className="block rounded-lg border border-gray-200 p-4 text-sm"
        >
          {detail
            ? "학습 계획을 먼저 완성해 주세요."
            : "학습 목표를 먼저 만들어 주세요."}
        </Link>
      ) : (
        <>
          {notice && (
            <p role="status" className="mb-4 text-sm text-gray-600">
              {notice}
            </p>
          )}

          <div className="flex items-center justify-between">
            <h1 className="text-base font-medium">
              {year}년 {monthNumber}월
            </h1>

            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="이전 달"
                className="flex h-11 w-11 items-center justify-center"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="다음 달"
                className="flex h-11 w-11 items-center justify-center"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {monthLoading && (
            <p role="status" className="mt-2 text-xs text-gray-500">
              월별 일정을 불러오고 있어요.
            </p>
          )}

          {monthError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {monthError}
            </p>
          )}

          <div className="mt-4 grid grid-cols-7 text-center">
            {["월", "화", "수", "목", "금", "토", "일"].map((day) => (
              <span key={day} className="py-2 text-xs text-gray-500">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: blankCount }, (_, index) => (
              <div key={`blank-${index}`} aria-hidden="true" />
            ))}

            {Array.from({ length: lastDay }, (_, index) => {
              const day = index + 1;
              const dateKey =
                `${monthKey}-${String(day).padStart(2, "0")}`;

              const info = currentMonth?.days.find(
                (item) => item.date === dateKey
              );

              const status = info?.day_status;
              const isSelected = dateKey === selectedDate;

              return (
                <button
                  key={dateKey}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${monthNumber}월 ${day}일${
                    status ? `, ${statusLabels[status]}` : ""
                  }`}
                  onClick={() => selectDate(dateKey)}
                  className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg ${
                    isSelected
                      ? "bg-neutral-900 text-white"
                      : status === "OFF"
                        ? "bg-gray-50 text-gray-500"
                        : "text-neutral-900"
                  }`}
                >
                  <span className="text-sm font-semibold">{day}</span>
                  <span className="h-3 text-xs leading-3" aria-hidden="true">
                    {status ? statusMarks[status] : ""}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-5 text-xs leading-5 text-gray-500">
            ● 완료 · ◐ 일부 진행 · ○ 미진행 · ! 기록 미입력
            <br />
            · 예정 · — 학습 불가일
          </p>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              {formatCalendarDate(selectedDate)} · 선택됨
            </h2>

            {dayLoading || (!currentDay && !dayError) ? (
              <p role="status" className="mt-2 text-xs text-gray-500">
                해당 날짜의 학습을 불러오고 있어요.
              </p>
            ) : dayError ? (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {dayError}
              </p>
            ) : currentDay ? (
              <p className="mt-2 text-xs leading-5 text-gray-500">
                공부 가능 시간{" "}
                {formatStudyMinutes(currentDay.available_minutes)}
                {exception?.reason && ` · ${exception.reason}`}
                <br />
                {currentDay.day_status
                  ? statusLabels[currentDay.day_status]
                  : "배정된 학습 없음"}
              </p>
            ) : null}
          </div>

          {!dayError && !dayLoading && currentDay?.tasks.map((task) => (
            <Link
              key={task.id}
              to={`/today-study?taskId=${task.id}`}
              className="mt-3 block rounded-lg border border-gray-200 bg-white p-4"
            >
              <p className="text-xs text-gray-500">
                {task.round}회독 · {statusLabels[task.status]}
              </p>
              <h3 className="mt-2 text-sm font-semibold">
                {task.chapter_title}
              </h3>
              <p className="mt-2 text-xs leading-5 text-gray-500">
                {task.start_page}–{task.end_page}페이지
                {" · "}예상 {formatStudyMinutes(task.estimated_minutes)}
              </p>
            </Link>
          ))}

          {(monthError || dayError) && (
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-3 h-12 w-full rounded-lg border border-gray-300 text-sm"
            >
              일정 다시 불러오기
            </button>
          )}

          <button
            type="button"
            disabled={isPast || !inStudyPeriod}
            onClick={() => navigate(`/calendar/edit/${selectedDate}`)}
            className="mt-3 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
          >
            이 날짜의 공부 시간 변경
          </button>

          {(isPast || !inStudyPeriod) && (
            <p className="mt-2 text-xs text-gray-500">
              {isPast
                ? "지난 날짜의 공부 시간은 수정할 수 없어요."
                : "학습 기간 안의 날짜만 수정할 수 있어요."}
            </p>
          )}
        </>
      )}
    </MobileLayout>
  );
}