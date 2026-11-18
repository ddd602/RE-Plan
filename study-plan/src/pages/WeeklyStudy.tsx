import MobileLayout from "../components/Layout";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";


export default function StudyTime() {
  const navigate = useNavigate();
  const { schedule, setSchedule } = usePlanContext();

  function changeHours(day: string, hours: number) {
    setSchedule((previous) =>
      previous.map((item) =>
        item.day === day ? { ...item, hours } : item
      )
    );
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
          <span>요일별 공부 시간</span>
        </div>
      }
      bottom={
        <Link
          to="/schedule"
          className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
        >
          날짜별 개인 일정 설정
        </Link>
      }
    >
      <p className="mb-4 text-xs text-gray-500">
        새 계획 4/6 - 기본 시간
      </p>

      <h1 className="text-2xl leading-snug font-bold">
        일주일의 공부 시간을 정해요
      </h1>

      <p className="mt-4 text-xs leading-relaxed text-gray-500">
        평소 가능한 시간을 기준으로 설정해 주세요.
      </p>

      {/* 요일별 공부 시간 */}
      <div className="mt-5 flex flex-col gap-2">
        {schedule.map((item) => (
          <label
            key={item.day}
            className="relative flex min-h-12 items-center justify-between rounded-lg border-b border-gray-300 px-3 py-3 focus-within:ring-2 focus-within:ring-gray-400"
          >
            <span className="text-sm font-medium">
              {item.day}
            </span>

            <div className="flex items-center gap-3">
              <span className="text-sm">
                {item.hours === 0
                  ? "0시간 · 불가"
                  : `${item.hours}시간`}
              </span>

              <ChevronRight size={18} strokeWidth={1.5} />
            </div>

            {/* 행 전체를 누르면 시간 선택 */}
            <select
              aria-label={`${item.day} 공부 시간`}
              value={item.hours}
              onChange={(event) =>
                changeHours(item.day, Number(event.target.value))
              }
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {Array.from({ length: 25 }, (_, hours) => (
                <option key={hours} value={hours}>
                  {hours === 0 ? "0시간 · 불가" : `${hours}시간`}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-gray-500">
        0시간인 날에는 학습을 배정하지 않아요.
      </p>
    </MobileLayout>
  );
}