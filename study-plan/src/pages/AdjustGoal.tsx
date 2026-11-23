import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import useSavedGoal from "../hooks/useSavedGoal";
import usePlanContext from "../hooks/usePlanContext";

import {
  getGoalFeasibility,
  keepCurrentGoal,
  reduceGoalRounds,
  formatStudyMinutes,
} from "../api/calendar";

import type {
  AdjustOption,
  FeasibilityView,
} from "../api/calendar";

const descriptions: Record<AdjustOption, string> = {
  INCREASE_TIME: "요일별 공부 가능 시간을 다시 설정해요.",
  REDUCE_ROUNDS: "서버가 제안한 회독 수로 목표를 조정해요.",
  FOCUS_CHAPTERS: "현재는 지원하지 않는 기능이에요.",
  KEEP_GOAL: "현재 목표를 유지하고 가능한 범위까지 진행해요.",
};

export default function AdjustGoal() {
  const navigate = useNavigate();
  const saved = useSavedGoal();

  const {
    setReadingCount,
    setStrategy,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const detail = saved.data?.detail;
  const goalId =
    !saved.isLoading && !saved.error ? detail?.id ?? null : null;

  const [data, setData] = useState<FeasibilityView | null>(null);
  const [selected, setSelected] = useState<AdjustOption | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setSelected(null);
    setLoadError("");

    if (goalId === null) {
      setIsLoading(false);
      return () => controller.abort();
    }

    setIsLoading(true);

    async function load() {
      try {
        const result = await getGoalFeasibility(
          goalId as number,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setData(result);

        const availableOptions = result.options.filter(
          (option) =>
            option.available &&
            option.option !== "FOCUS_CHAPTERS"
        );

        setSelected(
          availableOptions.find(
            (option) => option.option === "INCREASE_TIME"
          )?.option ??
          availableOptions[0]?.option ??
          null
        );
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "목표 조정 정보를 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [goalId, retryCount]);

  async function applyAdjustment() {
    if (
      savingRef.current ||
      goalId === null ||
      !data ||
      selected === null
    ) return;

    const option = data.options.find(
      (item) => item.option === selected
    );

    if (
      !option?.available ||
      selected === "FOCUS_CHAPTERS"
    ) return;

    setError("");

    if (selected === "INCREASE_TIME") {
      navigate("/weeklystudy?mode=edit");
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      let notice = "";

      if (selected === "REDUCE_ROUNDS") {
        const count = option.suggested_target_rounds;

        if (
          count == null ||
          !Number.isInteger(count) ||
          count < 1 ||
          count >= data.target_rounds
        ) {
          throw new Error(
            "제안된 회독 수가 올바르지 않아요. 조정 정보를 다시 확인해 주세요."
          );
        }

        const result = await reduceGoalRounds(goalId, count);

        setReadingCount(result.goal.target_rounds);
        setStrategy(
          result.goal.round_mode === "STRATEGIC" ? "ai" : "all"
        );

        notice = `목표를 ${result.goal.target_rounds}회독으로 저장했어요.`;

        if (result.plan_change?.feasibility.achievable === false) {
          notice += " 아직 공부 시간이 부족해 추가 조정이 필요해요.";
        }
      } else {
        const result = await keepCurrentGoal(goalId);

        notice = result.feasibility.achievable
          ? "현재 목표를 유지했어요."
          : "현재 목표를 유지했어요. 남은 공부 시간은 목표 달성에 부족해요.";
      }

      setPlan(null);
      setPlanRevision((revision) => revision + 1);

      navigate(detail?.has_plan ? "/calendar" : "/goal", {
        replace: true,
        state: { notice },
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "목표를 조정하지 못했어요."
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  const loading = saved.isLoading || isLoading;
  const requestError = saved.error || loadError;

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSaving}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <span>목표 조정 제안</span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {data?.feasibility.achievable ? (
            <Link
              to={detail?.has_plan ? "/calendar" : "/goal"}
              className="flex h-12 items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              현재 계획 확인
            </Link>
          ) : (
            <button
              type="button"
              onClick={applyAdjustment}
              disabled={
                loading ||
                Boolean(requestError) ||
                isSaving ||
                selected === null
              }
              className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
            >
              {isSaving ? "조정 중..." : "선택한 방법으로 조정"}
            </button>
          )}
        </div>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        {data?.feasibility.achievable
          ? "현재 목표로 진행할 수 있어요"
          : "목표를 조금 조정해 볼까요?"}
      </h1>

      {loading ? (
        <p role="status" className="mt-5 text-sm text-gray-500">
          목표 달성 가능 여부를 확인하고 있어요.
        </p>
      ) : requestError ? (
        <div className="mt-5">
          <p role="alert" className="text-sm text-red-600">
            {requestError}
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
      ) : !detail ? (
        <Link to="/goal" className="mt-5 block text-sm underline">
          학습 목표를 먼저 만들어 주세요.
        </Link>
      ) : data ? (
        <>
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-sm font-semibold">
              현재 목표는 {data.target_rounds}회독이에요
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              남은 학습량{" "}
              {formatStudyMinutes(data.feasibility.remaining_minutes)}
              <br />
              공부 가능 시간{" "}
              {formatStudyMinutes(data.feasibility.available_minutes)}

              {data.feasibility.shortage_minutes > 0 && (
                <>
                  <br />
                  {formatStudyMinutes(data.feasibility.shortage_minutes)}
                  이 부족해요.
                </>
              )}
            </p>

            {data.reason && (
              <p className="mt-2 text-xs leading-5 text-gray-500">
                {data.reason}
              </p>
            )}
          </div>

          {!data.feasibility.achievable && (
            <fieldset
              disabled={isSaving}
              className="mt-4 flex flex-col gap-3"
            >
              <legend className="sr-only">목표 조정 방법</legend>

              {data.options.map((option) => {
                const unavailable =
                  !option.available ||
                  option.option === "FOCUS_CHAPTERS";

                return (
                  <label
                    key={option.option}
                    className={`flex items-start gap-3 rounded-lg border-2 p-4 ${
                      unavailable
                        ? "cursor-not-allowed border-gray-200 opacity-40"
                        : selected === option.option
                          ? "cursor-pointer border-neutral-800 bg-gray-50"
                          : "cursor-pointer border-gray-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="adjustment"
                      value={option.option}
                      checked={selected === option.option}
                      disabled={unavailable}
                      onChange={() => {
                        setSelected(option.option);
                        setError("");
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
                    />

                    <div>
                      <p className="text-sm font-semibold">
                        {option.label}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-gray-500">
                        {descriptions[option.option]}

                        {option.option === "REDUCE_ROUNDS" &&
                          option.suggested_target_rounds != null && (
                            <>
                              <br />
                              제안 목표: {option.suggested_target_rounds}회독
                            </>
                          )}
                      </p>
                    </div>
                  </label>
                );
              })}
            </fieldset>
          )}
        </>
      ) : null}
    </MobileLayout>
  );
}