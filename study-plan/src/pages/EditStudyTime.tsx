import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import MobileLayout from "../components/Layout";
import usePlanContext from "../hooks/usePlanContext";

const weekdays = [
  "일요일", "월요일", "화요일", "수요일",
  "목요일", "금요일", "토요일",
];

export default function EditStudyTime() {
  const navigate = useNavigate();
  const { date = "" } = useParams();

  const { schedule, personalSchedules, setPersonalSchedules } =
    usePlanContext();

  const [year, month, day] = date.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, day);
  const weekday = weekdays[selectedDate.getDay()];

  const basicHours =
    schedule.find((item) => item.day === weekday)?.hours ?? 0;

  const existing = personalSchedules.find(
    (item) => item.date === date
  );

  const initialMinutes = Math.round(
    (existing?.hours ?? basicHours) * 60
  );

  const [hours, setHours] = useState(
    Math.floor(initialMinutes / 60)
  );
  const [minutes, setMinutes] = useState(initialMinutes % 60);
  const [reason, setReason] = useState(existing?.reason ?? "");

  const isRestDay = hours === 0 && minutes === 0;

  function saveSchedule() {
    setPersonalSchedules((previous) => [
      ...previous.filter((item) => item.date !== date),
      {
        date,
        hours: hours + minutes / 60,
        reason: reason.trim(),
      },
    ]);

    // 현재는 Context 저장만 진행.
    // 추후 재배정 API 결과에 따라 캘린더 또는 목표 조정 화면으로 이동.
    navigate("/calendar");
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
          <span>날짜별 시간 변경</span>
        </div>
      }
      bottom={
        <button
          type="button"
          onClick={saveSchedule}
          className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
        >
          저장하고 일정 자동 조정
        </button>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        이날은 얼마나 가능할까요?
      </h1>

      <div className="mt-6">
        <p className="text-sm font-medium">날짜</p>
        <div className="mt-2 flex min-h-12 items-center rounded-lg border border-gray-300 px-3 text-sm">
          {date.split("-").join(".")} {weekday}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          이 날짜의 기본 시간
        </h2>
        <p className="mt-2 text-xs text-gray-500">
          {weekday} {basicHours}시간
        </p>
      </div>

      <fieldset className="mt-5">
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
            onChange={(event) =>
              setMinutes(Number(event.target.value))
            }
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
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="개인 약속"
          className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base font-normal"
        />
      </label>

      {isRestDay && (
        <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h2 className="text-sm font-semibold">
            학습 불가일로 설정돼요
          </h2>
          <p className="mt-2 text-xs leading-5 text-gray-500">
            공부를 배정하지 않고 완료율에서 제외해요.
            <br />
            이미 완료한 학습 기록은 유지돼요.
          </p>
        </div>
      )}

      <p className="mt-6 text-xs leading-5 text-gray-500">
        저장하면 남은 전체 일정을 자동 조정해요.
        <br />
        1시간으로 바꾸면 1시간 분량만 배정해요.
      </p>
    </MobileLayout>
  );
}