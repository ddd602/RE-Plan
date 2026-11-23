import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import {
  ChevronLeft,
  List,
  CalendarDays,
  BookOpen,
  FileText,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";

const fieldClass =
  "flex h-12 items-center gap-3 rounded-xl border " +
  "border-[var(--app-border)] bg-[var(--app-card)] px-3 " +
  "focus-within:ring-2 focus-within:ring-[var(--app-nav-active)]";

const inputClass =
  "h-full min-w-0 flex-1 bg-transparent text-sm " +
  "text-[var(--app-text)] outline-none";

const iconClass = "shrink-0 text-[var(--app-muted)]";

export default function SetGoal() {
  const navigate = useNavigate();
  const { goal, setGoal } = usePlanContext();

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-9 w-9 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>

          <span>학습 목표 등록</span>
        </div>
      }
      bottom={
        <Link
          to="/contents"
          className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
        >
          목차 등록하기
        </Link>
      }
    >
      <OnboardingProgress step={1} label="목표" />

      <h1 className="text-2xl font-bold leading-snug">
        도착할 목표를 알려주세요
      </h1>

      <label className="mt-6 flex flex-col gap-2 text-sm">
        시험명

        <div className={fieldClass}>
          <List size={18} className={iconClass} aria-hidden="true" />

          <input
            value={goal.examName}
            onChange={(event) =>
              setGoal((previous) => ({
                ...previous,
                examName: event.target.value,
              }))
            }
            placeholder="SQLD"
            className={inputClass}
          />
        </div>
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
            type="date"
            value={goal.examDate}
            onChange={(event) =>
              setGoal((previous) => ({
                ...previous,
                examDate: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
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
            type="date"
            value={goal.startDate}
            onChange={(event) =>
              setGoal((previous) => ({
                ...previous,
                startDate: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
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
            value={goal.bookTitle}
            onChange={(event) =>
              setGoal((previous) => ({
                ...previous,
                bookTitle: event.target.value,
              }))
            }
            placeholder="SQLD자격증 대비 문제집"
            className={inputClass}
          />
        </div>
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
            type="number"
            min={1}
            step={1}
            value={goal.lastPage ?? ""}
            onChange={(event) =>
              setGoal((previous) => ({
                ...previous,
                lastPage:
                  event.target.value === ""
                    ? null
                    : Number(event.target.value),
              }))
            }
            placeholder="300 페이지"
            className={inputClass}
          />
        </div>
      </label>

      <p className="mt-3 text-xs text-gray-500">
        학습 시작일 이후의 시험날짜를 선택해 주세요.
      </p>
    </MobileLayout>
  );
}