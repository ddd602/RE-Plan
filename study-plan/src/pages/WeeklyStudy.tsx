import { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";

import {
  saveWeeklySchedule,
  weeklyToSchedule,
} from "../api/plans";

export default function StudyTime() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("mode") === "edit";

  const {
    goalId,
    schedule,
    setSchedule,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const savingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState("");
  const [notices, setNotices] = useState<string[]>([]);

  function changeHours(day: string, hours: number) {
    setSchedule((previous) =>
      previous.map((item) =>
        item.day === day ? { ...item, hours } : item
      )
    );

    setIsSaved(false);
    setError("");
    setNotices([]);
  }

  async function handleSave() {
    if (savingRef.current || goalId === null) return;

    const nextPath = isEditMode ? "/mygoal" : "/schedule";

    if (isSaved) {
      navigate(nextPath);
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setError("");

    try {
      const result = await saveWeeklySchedule(goalId, schedule);

      setSchedule(weeklyToSchedule(result.weekly));
      setPlan(null);
      setPlanRevision((revision) => revision + 1);
      setIsSaved(true);

      const messages = [
        ...(result.warnings ?? []).map((warning) => warning.message),
        ...(result.plan_change ? ["학습 계획이 조정됐어요."] : []),
      ];

      if (messages.length > 0) {
        setNotices(messages);
      } else {
        navigate(nextPath);
      }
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

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSaving}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={18} strokeWidth={1.7} />
          </button>
          <span>요일별 공부 시간</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {goalId === null ? (
            <Link to="/goal" className="weekly-next">
              <span>학습 목표 불러오기</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="weekly-next disabled:opacity-40"
            >
              <span>
                {isSaving
                  ? "저장 중..."
                  : isSaved
                    ? "확인하고 계속하기"
                    : isEditMode
                      ? "변경 내용 저장"
                      : "날짜별 개인 일정 설정"}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      }
    >
      <section className="weekly-page">
        {!isEditMode && (
          <OnboardingProgress step={4} label="기본 시간" />
        )}

        <h1 className="weekly-title">
          일주일의 공부 시간을 정해요
        </h1>

        <p className="weekly-description">
          평소 가능한 시간을 기준으로 설정해 주세요.
        </p>

        <div className="weekly-list">
          {schedule.map((item) => {
            // 서버에서 1.5시간 같은 값이 와도 선택 상태 유지
            const options = Array.from(
              new Set([
                ...Array.from({ length: 25 }, (_, hours) => hours),
                item.hours,
              ])
            ).sort((a, b) => a - b);

            return (
              <label key={item.day} className="weekly-row">
                <span className="weekly-day">{item.day}</span>

                <span className="weekly-right">
                  <span className="weekly-badge">
                    <Clock3
                      size={14}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>
                      {item.hours === 0
                        ? "0시간 · 불가"
                        : `${Number(item.hours.toFixed(2))}시간`}
                    </span>
                  </span>

                  <ChevronRight
                    size={18}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>

                <select
                  aria-label={`${item.day} 공부 시간`}
                  value={item.hours}
                  disabled={isSaving}
                  onChange={(event) =>
                    changeHours(item.day, Number(event.target.value))
                  }
                  className="weekly-select"
                >
                  {options.map((hours) => (
                    <option key={hours} value={hours}>
                      {hours === 0
                        ? "0시간 · 불가"
                        : `${Number(hours.toFixed(2))}시간`}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>

        <p className="weekly-note">
          0시간인 날에는 학습을 배정하지 않아요.
        </p>

        {notices.length > 0 && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4"
          >
            <p className="text-sm font-semibold">
              공부 시간을 저장했어요
            </p>
            {notices.map((notice, index) => (
              <p
                key={index}
                className="mt-2 text-xs leading-5 text-gray-500"
              >
                {notice}
              </p>
            ))}
          </div>
        )}
      </section>
    </MobileLayout>
  );
}