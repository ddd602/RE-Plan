import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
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

export default function Schedule() {
  const navigate = useNavigate();

  const {
    goal,
    chapters,
    readingCount,
    strategy,
    personalSchedules,
    schedule,
    setPlan,
  } = usePlanContext();

  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  async function handleCreatePlan() {
    if (isCreating) return;

    setError("");
    setIsCreating(true);

    // 기존 생성 결과만 초기화하고 입력 데이터는 유지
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

      // 서버에서 받은 계획을 Context에 저장
      setPlan(result);

      // 생성 성공 후 미리보기로 이동
      navigate("/preview");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "계획을 생성하지 못했어요. 다시 시도해 주세요."
      );
    } finally {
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

          <button
            type="button"
            onClick={handleCreatePlan}
            disabled={isCreating}
            className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
          >
            {isCreating
              ? "계획 생성 중..."
              : "맞춤 학습 계획 만들기"}
          </button>
        </div>
      }
    >
      <p className="mb-4 text-xs text-gray-500">
        새 계획 5/6 - 개인 일정
      </p>

      <h1 className="text-2xl leading-snug font-bold">
        약속과 쉬는 날도 반영해요
      </h1>

      <p className="mt-4 text-xs leading-relaxed text-gray-500">
        날짜별 시간은 요일별 기본 시간보다 우선해요.
      </p>

      {/* Context에 저장된 개인 일정 */}
      <div className="mt-5 flex flex-col gap-4">
        {personalSchedules.length === 0 ? (
          <p className="text-sm text-gray-500">
            등록한 개인 일정이 없어요.
          </p>
        ) : (
          personalSchedules.map((item) => {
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
                  {item.reason && ` / ${item.reason}`}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* 날짜별 시간 추가 */}
      <button
        type="button"
        disabled={isCreating}
        onClick={() =>
          alert("날짜별 시간 추가 기능은 아직 연결 전이에요.")
        }
        className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
      >
        + 날짜별 시간 추가
      </button>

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