import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import usePlanContext from "../hooks/usePlanContext";

const weekdays = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatHours(hours: number) {
  const totalMinutes = Math.round(hours * 60);
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;

  if (minute === 0) return `${hour}시간`;
  if (hour === 0) return `${minute}분`;

  return `${hour}시간 ${minute}분`;
}

export default function Calendar() {
  const navigate = useNavigate();
  const { schedule, personalSchedules } = usePlanContext();

  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(
    () => new Date()
  );

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  // 월요일부터 시작하도록 앞쪽 빈칸 계산
  const blankCount =
    (new Date(year, monthIndex, 1).getDay() + 6) % 7;

  const lastDay = new Date(
    year,
    monthIndex + 1,
    0
  ).getDate();

  const selectedKey = toDateString(selectedDate);

  function getDayInfo(date: Date) {
    const personal = personalSchedules.find(
      (item) => item.date === toDateString(date)
    );

    const basicHours =
      schedule.find(
        (item) => item.day === weekdays[date.getDay()]
      )?.hours ?? 0;

    return {
      hours: personal?.hours ?? basicHours,
      personal,
    };
  }

  const selectedInfo = getDayInfo(selectedDate);

  function changeMonth(direction: number) {
    const nextMonth = new Date(
      year,
      monthIndex + direction,
      1
    );

    setMonth(nextMonth);
    setSelectedDate(nextMonth);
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

          <span>캘린더</span>
        </div>
      }
      bottom={<BottomNav />}
    >
      {/* 표시 중인 월 */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-medium">
          {year}년 {monthIndex + 1}월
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

      {/* 요일 */}
      <div className="mt-4 grid grid-cols-7 text-center">
        {["월", "화", "수", "목", "금", "토", "일"].map(
          (day) => (
            <span
              key={day}
              className="py-2 text-xs text-gray-500"
            >
              {day}
            </span>
          )
        )}
      </div>

      {/* 날짜 */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: blankCount }, (_, index) => (
          <div
            key={`blank-${index}`}
            aria-hidden="true"
          />
        ))}

        {Array.from({ length: lastDay }, (_, index) => {
          const day = index + 1;
          const date = new Date(year, monthIndex, day);
          const dateKey = toDateString(date);
          const isSelected = dateKey === selectedKey;
          const isRestDay = getDayInfo(date).hours === 0;

          return (
            <button
              key={dateKey}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${monthIndex + 1}월 ${day}일${
                isRestDay ? ", 학습 불가일" : ""
              }`}
              onClick={() => setSelectedDate(date)}
              className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg ${
                isSelected
                  ? "bg-neutral-900 text-white"
                  : isRestDay
                    ? "bg-gray-50 text-gray-500"
                    : "text-neutral-900"
              }`}
            >
              <span className="text-sm font-semibold">
                {day}
              </span>

              <span className="h-3 text-xs leading-3">
                {isRestDay ? "—" : ""}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-xs leading-5 text-gray-500">
        — 학습 불가일 · 완료율 집계 제외
      </p>

      {/* 선택한 날짜 */}
      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          {selectedDate.getMonth() + 1}월{" "}
          {selectedDate.getDate()}일{" "}
          {weekdays[selectedDate.getDay()]} · 선택됨
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {selectedInfo.hours === 0
            ? "학습 불가일"
            : `공부 가능 시간 ${formatHours(selectedInfo.hours)}`}

          {selectedInfo.personal?.reason &&
            ` · ${selectedInfo.personal.reason}`}

          <br />

          {selectedInfo.hours === 0
            ? "완료율 집계에서 제외돼요."
            : "학습 계획 연결 후 배정된 학습이 표시돼요."}
        </p>
      </div>

      {/* 선택한 날짜의 상세 페이지로 이동 */}
      <button
        type="button"
        onClick={() =>
          navigate(`/calendar/edit/${selectedKey}`)
        }
        className="mt-3 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold"
      >
        이 날짜의 공부 시간 변경
      </button>
    </MobileLayout>
  );
}