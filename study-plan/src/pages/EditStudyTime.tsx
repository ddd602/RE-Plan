import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import MobileLayout from "../components/Layout";
import useSavedGoal from "../hooks/useSavedGoal";
import usePlanContext from "../hooks/usePlanContext";

import {
  getCalendarDay,
  updateDayStudyTime,
  getKoreaDateKey,
  formatCalendarDate,
  formatStudyMinutes,
} from "../api/calendar";

import {
  exceptionToSchedule,
  isValidDate,
  weeklyToSchedule,
} from "../api/plans";

const weekdays = [
  "일요일", "월요일", "화요일", "수요일",
  "목요일", "금요일", "토요일",
];

export default function EditStudyTime() {
  const navigate = useNavigate();
  const { date = "" } = useParams();
  const saved = useSavedGoal();

  const {
    personalSchedules,
    setPersonalSchedules,
    setSchedule,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const detail = saved.data?.detail;
  const goalId =
    !saved.isLoading && !saved.error ? detail?.id ?? null : null;

  const validDate = isValidDate(date);
  const weekdayIndex = validDate
    ? new Date(`${date}T00:00:00Z`).getUTCDay()
    : 0;

  const weekday = weekdays[weekdayIndex];
  const serverWeekday = [
    "SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT",
  ][weekdayIndex] as "SUN" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

  const basicMinutes = detail?.weekly?.[serverWeekday];
  const existingMemo =
    personalSchedules.find((item) => item.date === date)?.reason ?? "";

  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [reason, setReason] = useState("");
  const [loadedDate, setLoadedDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedResult, setSavedResult] = useState<{
    message: string;
    needsAdjustment: boolean;
  } | null>(null);

  const savingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoadedDate("");
    setLoadError("");

    if (goalId === null || !validDate) {
      setIsLoading(false);
      return () => controller.abort();
    }

    setIsLoading(true);

    async function load() {
      try {
        const result = await getCalendarDay(
          goalId as number,
          date,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setHours(Math.floor(result.available_minutes / 60));
        setMinutes(result.available_minutes % 60);
        setReason(existingMemo);
        setLoadedDate(date);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "날짜별 시간을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, date, validDate, existingMemo, retryCount]);

  const isRestDay = hours === 0 && minutes === 0;
  const isPast = validDate && date < getKoreaDateKey();

  const outsidePeriod = Boolean(
    detail &&
    (date < detail.start_date || date > detail.exam_date)
  );

  const blocked =
    saved.isLoading ||
    Boolean(saved.error) ||
    goalId === null ||
    !validDate ||
    isPast ||
    outsidePeriod ||
    isLoading ||
    Boolean(loadError) ||
    loadedDate !== date ||
    isSaving ||
    savedResult !== null;

  async function saveSchedule() {
    if (blocked || savingRef.current || goalId === null) return;

    savingRef.current = true;
    setIsSaving(true);
    setError("");

    try {
      const result = await updateDayStudyTime(
        goalId,
        date,
        hours * 60 + minutes,
        reason
      );

      const item = exceptionToSchedule(result.exception);

      setPersonalSchedules((previous) => [
        ...previous.filter((entry) => entry.date !== date),
        item,
      ].sort((a, b) => a.date.localeCompare(b.date)));

      if (result.weekly) {
        setSchedule(weeklyToSchedule(result.weekly));
      }

      setPlan(null);

      const needsAdjustment =
        result.plan_change?.feasibility.achievable === false;

      const message = result.plan_change
        ? "공부 시간을 저장하고 남은 학습 계획을 조정했어요."
        : "공부 시간을 저장했어요.";

      // 여기서는 먼저 결과를 보여주고, 화면을 나갈 때 재조회 표시를 갱신
      setSavedResult({ message, needsAdjustment });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "공부 시간을 저장하지 못했어요."
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  function finish(path: string) {
    if (savedResult) {
      setPlanRevision((revision) => revision + 1);
    }

    navigate(path, {
      replace: true,
      state: { notice: savedResult?.message },
    });
  }

  const calendarPath = validDate
    ? `/calendar?date=${date}`
    : "/calendar";

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              if (savedResult) finish(calendarPath);
              else navigate(-1);
            }}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <span>날짜별 시간 변경</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {savedResult ? (
            <>
              {savedResult.needsAdjustment && (
                <button
                  type="button"
                  onClick={() => finish("/adjust-goal")}
                  className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
                >
                  부족한 공부 시간 · 목표 조정 확인
                </button>
              )}
              <button
                type="button"
                onClick={() => finish(calendarPath)}
                className="h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold"
              >
                변경된 일정 확인
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={saveSchedule}
              disabled={blocked}
              className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
            >
              {isSaving ? "저장 중..." : "저장하고 일정 자동 조정"}
            </button>
          )}
        </div>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        이날은 얼마나 가능할까요?
      </h1>

      {savedResult && (
        <p role="status" className="mt-4 text-sm text-gray-600">
          {savedResult.message}
        </p>
      )}

      {(saved.isLoading || isLoading) && (
        <p role="status" className="mt-4 text-sm text-gray-500">
          저장된 공부 시간을 불러오고 있어요.
        </p>
      )}

      {(saved.error || loadError) && (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-600">
            {saved.error || loadError}
          </p>
          <button
            type="button"
            onClick={() => {
              if (saved.error) saved.retry();
              else setRetryCount((count) => count + 1);
            }}
            className="mt-3 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      )}

      {!validDate && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          올바르지 않은 날짜예요. 캘린더에서 다시 선택해 주세요.
        </p>
      )}

      {!saved.isLoading && !saved.error && !detail && (
        <Link to="/goal" className="mt-4 block text-sm underline">
          학습 목표 만들기
        </Link>
      )}

      {(isPast || outsidePeriod) && (
        <p className="mt-4 text-sm text-gray-500">
          {isPast
            ? "지난 날짜의 공부 시간은 수정할 수 없어요."
            : "학습 기간 안의 날짜만 수정할 수 있어요."}
        </p>
      )}

      {validDate && detail && (
        <>
          <div className="mt-6">
            <p className="text-sm font-medium">날짜</p>
            <div className="mt-2 flex min-h-12 items-center rounded-lg border border-gray-300 px-3 text-sm">
              {date.split("-").join(".")} · {formatCalendarDate(date)}
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">이 날짜의 기본 시간</h2>
            <p className="mt-2 text-xs text-gray-500">
              {weekday}{" "}
              {basicMinutes == null
                ? "기본 시간 미설정"
                : formatStudyMinutes(basicMinutes)}
            </p>
          </div>

          {loadedDate === date && (
            <>
              <fieldset disabled={blocked} className="mt-5">
                <legend className="text-sm font-medium">
                  이날 공부 가능 시간
                </legend>

                <div className="mt-2 flex h-12 items-center gap-2 rounded-lg border border-gray-300 px-3">
                  <select
                    aria-label="공부 가능 시간"
                    value={hours}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setHours(value);
                      if (value === 24) setMinutes(0);
                      setError("");
                    }}
                    className="min-w-0 flex-1 bg-white text-base"
                  >
                    {Array.from({ length: 25 }, (_, value) => (
                      <option key={value} value={value}>
                        {value}시간
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="공부 가능 분"
                    value={minutes}
                    disabled={hours === 24}
                    onChange={(event) => {
                      setMinutes(Number(event.target.value));
                      setError("");
                    }}
                    className="min-w-0 flex-1 bg-white text-base disabled:opacity-40"
                  >
                    {Array.from({ length: 60 }, (_, value) => (
                      <option key={value} value={value}>
                        {value}분
                      </option>
                    ))}
                  </select>
                </div>
              </fieldset>

              <label className="mt-5 flex flex-col gap-2 text-sm font-medium">
                일정 메모 (선택)
                <input
                  disabled={blocked}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setError("");
                  }}
                  placeholder="개인 약속"
                  className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base font-normal disabled:opacity-50"
                />
              </label>

              {isRestDay && (
                <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <h2 className="text-sm font-semibold">
                    학습 불가일로 설정돼요
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    남은 학습을 다른 날로 조정해요.
                    <br />
                    이미 완료한 학습 기록은 유지돼요.
                  </p>
                </div>
              )}
            </>
          )}

          <p className="mt-6 text-xs leading-5 text-gray-500">
            저장하면 변경된 공부 가능 시간을 기준으로
            <br />
            남은 학습 계획을 다시 조정해요.
          </p>
        </>
      )}
    </MobileLayout>
  );
}