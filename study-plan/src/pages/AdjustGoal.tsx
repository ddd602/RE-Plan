import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import usePlanContext from "../hooks/usePlanContext";

type Adjustment = "time" | "rounds" | "chapters" | "keep";

export default function AdjustGoal() {
  const navigate = useNavigate();
  const { readingCount, setReadingCount } = usePlanContext();

  const [selected, setSelected] = useState<Adjustment>("time");
  const [message, setMessage] = useState("");

  const reducedCount = Math.max(1, readingCount - 1);

  const options: {
    value: Adjustment;
    title: string;
    description: string;
    disabled?: boolean;
  }[] = [
    {
      value: "time",
      title: "공부 가능 시간 늘리기 · 추천",
      description: "요일별 시간을 다시 설정해요.",
    },
    {
      value: "rounds",
      title: `목표를 ${reducedCount}회독으로 조정`,
      description: "전체 분량을 더 여유 있게 학습해요.",
      disabled: readingCount <= 1,
    },
    {
      value: "chapters",
      title: "중요 단원 중심으로 학습",
      description: "집중할 범위를 직접 확인하고 선택해요.",
    },
    {
      value: "keep",
      title: "현재 목표 유지",
      description: "가능한 범위까지 진행해요.",
    },
  ];

  function applyAdjustment() {
    if (selected === "time") {
      navigate("/weeklystudy");
      return;
    }

    if (selected === "rounds") {
      setReadingCount(reducedCount);
      navigate("/preview");
      return;
    }

    if (selected === "chapters") {
      setMessage("집중할 단원 선택 화면은 아직 연결 전이에요.");
      return;
    }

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
          <span>목표 조정 제안</span>
        </div>
      }
      bottom={
        <button
          type="button"
          onClick={applyAdjustment}
          className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
        >
          선택한 방법으로 조정
        </button>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        목표를 조금 조정해 볼까요?
      </h1>

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">
          현재 목표는 {readingCount}회독이에요
        </p>
        <p className="mt-2 text-xs leading-5 text-gray-500">
          일정 분석 후 필요한 시간과
          <br />
          공부 가능한 시간이 표시돼요.
        </p>
      </div>

      <fieldset className="mt-4 flex flex-col gap-3">
        <legend className="sr-only">목표 조정 방법</legend>

        {options.map((option) => (
          <label
            key={option.value}
            className={`flex items-start gap-3 rounded-lg border-2 p-4 ${
              option.disabled
                ? "cursor-not-allowed border-gray-200 opacity-40"
                : selected === option.value
                  ? "cursor-pointer border-neutral-800 bg-gray-50"
                  : "cursor-pointer border-gray-200"
            }`}
          >
            <input
              type="radio"
              name="adjustment"
              value={option.value}
              checked={selected === option.value}
              disabled={option.disabled}
              onChange={() => {
                setSelected(option.value);
                setMessage("");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
            />

            <div>
              <p className="text-sm font-semibold">
                {option.title}
              </p>
              <p className="mt-2 text-xs leading-5 text-gray-500">
                {option.description}
              </p>
            </div>
          </label>
        ))}
      </fieldset>

      {message && (
        <p role="status" className="mt-4 text-sm text-gray-600">
          {message}
        </p>
      )}
    </MobileLayout>
  );
}