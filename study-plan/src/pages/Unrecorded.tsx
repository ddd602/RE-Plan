import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import useSavedGoal from "../hooks/useSavedGoal";
import usePlanContext from "../hooks/usePlanContext";

import {
  getUnrecordedStudies,
  getStudyTask,
  saveStudyRecord,
} from "../api/studies";

import type { StudyFlow } from "../api/studies";
import type { components } from "../api/schema";
import { formatMinutes, formatStudyDate } from "./TodayStudy";

type UnrecordedTask = components["schemas"]["Task"];

export default function Unrecorded() {
  const navigate = useNavigate();
  const saved = useSavedGoal();

  const {
    setStudyRecords,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const detail = saved.data?.detail;

  const goalId =
    !saved.isLoading && !saved.error
      ? detail?.id ?? null
      : null;

  const [tasks, setTasks] = useState<UnrecordedTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadedGoalId, setLoadedGoalId] =
    useState<number | null>(null);

  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [actionError, setActionError] = useState("");
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
  const [action, setAction] = useState<"record" | "skip" | null>(null);

  const busyRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    setTasks([]);
    setLoadError("");
    setLoadedGoalId(null);

    if (goalId === null) {
      setIsLoading(false);
      return () => controller.abort();
    }

    const currentGoalId = goalId;
    setIsLoading(true);

    async function load() {
      try {
        const result = await getUnrecordedStudies(
          currentGoalId,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setTasks(result.tasks);
          setLoadedGoalId(currentGoalId);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "미기록 학습을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [goalId, retryCount]);

  const busy = busyTaskId !== null;
  const requestError = saved.error || loadError;

  const loading =
    saved.isLoading ||
    isLoading ||
    (
      goalId !== null &&
      loadedGoalId !== goalId &&
      !requestError
    );

  async function handleTask(
    item: UnrecordedTask,
    nextAction: "record" | "skip"
  ) {
    if (busyRef.current || goalId === null) return;

    busyRef.current = true;
    setBusyTaskId(item.id);
    setAction(nextAction);
    setActionError("");

    try {
      const category =
        saved.data?.chapters.find(
          (chapter) => chapter.id === item.chapter_id
        )?.category ?? "학습";

      // 목록을 연 뒤 계획이 바뀌었을 수 있으므로 최신 범위 확인
      const task = await getStudyTask(
        String(item.id),
        undefined,
        category
      );

      // 이미 기록된 학습을 미기록으로 덮어쓰지 않음
      if (task.status !== "PLANNED") {
        setActionError(
          "이미 기록 상태가 변경된 학습이에요. 목록을 새로 확인해 주세요."
        );
        setRetryCount((count) => count + 1);
        return;
      }

      if (nextAction === "record") {
        const flow: StudyFlow = {
          task,
          mode: "partial",
          completedEndPage: null,
          actualMinutes: 0,
        };

        navigate("/study-record", { state: flow });
        return;
      }

      const result = await saveStudyRecord(task, {
        status: "missed",
        completedEndPage: null,
        actualMinutes: 0,
      });

      setStudyRecords((previous) => {
        const exists = previous.some(
          (record) => record.id === result.record.id
        );

        return exists
          ? previous.map((record) =>
              record.id === result.record.id
                ? result.record
                : record
            )
          : [...previous, result.record];
      });

      setPlan(null);
      setPlanRevision((revision) => revision + 1);

      navigate("/study-replan", {
        state: result,
        replace: true,
      });
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "학습 기록을 처리하지 못했어요."
      );
    } finally {
      busyRef.current = false;
      setBusyTaskId(null);
      setAction(null);
    }
  }

  function retry() {
    setActionError("");

    if (saved.error) {
      saved.retry();
    } else {
      setRetryCount((count) => count + 1);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => navigate("/today")}
            aria-label="오늘 화면으로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span>미진행 · 기록 정정</span>
        </div>
      }
      bottom={
        <button
          type="button"
          disabled={busy}
          onClick={() => navigate("/today")}
          className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
        >
          오늘로 돌아가기
        </button>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        지난 학습 기록을 확인해 주세요
      </h1>

      <p className="mt-3 text-xs leading-5 text-gray-500">
        기록이 비어 있는 지난 학습이에요.
        <br />
        공부했다면 실제 진도를 입력해 주세요.
      </p>

      {loading ? (
        <p role="status" className="mt-5 text-sm text-gray-500">
          미기록 학습을 불러오고 있어요.
        </p>
      ) : requestError ? (
        <div className="mt-5">
          <p role="alert" className="text-sm text-red-600">
            {requestError}
          </p>

          <button
            type="button"
            onClick={retry}
            className="mt-3 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      ) : !detail ? (
        <Link
          to="/goal"
          className="mt-5 block rounded-lg border border-gray-200 p-4 text-sm"
        >
          학습 목표를 먼저 만들어 주세요.
        </Link>
      ) : (
        <>
          {actionError && (
            <div className="mt-4">
              <p role="alert" className="text-sm text-red-600">
                {actionError}
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={retry}
                className="mt-2 text-sm underline disabled:opacity-40"
              >
                최신 기록 다시 확인
              </button>
            </div>
          )}

          {tasks.length === 0 ? (
            <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h2 className="text-sm font-semibold">
                확인할 미기록 학습이 없어요
              </h2>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                오늘의 학습을 이어서 진행해 주세요.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-5 text-sm font-semibold">
                기록 확인이 필요한 학습 {tasks.length}개
              </p>

              <div className="mt-4 flex flex-col gap-4">
                {tasks.map((task) => {
                  const isCurrentBusy = busyTaskId === task.id;

                  return (
                    <section
                      key={task.id}
                      className="rounded-lg border border-gray-200 bg-white p-4"
                    >
                      <p className="text-xs text-gray-500">
                        {formatStudyDate(task.date)} · 기록 미입력
                      </p>

                      <p className="mt-3 text-xs text-gray-500">
                        {task.round}회독
                      </p>

                      <h2 className="mt-2 text-base font-semibold">
                        {task.chapter_title}
                      </h2>

                      <p className="mt-3 text-sm">
                        {task.start_page}–{task.end_page}페이지
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        예상 {formatMinutes(task.estimated_minutes)}
                      </p>

                      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <p className="text-sm font-semibold">
                          아직 확정된 기록이 아니에요
                        </p>

                        <p className="mt-2 text-xs leading-5 text-gray-500">
                          실제 공부한 범위를 입력하거나
                          <br />
                          공부하지 못한 학습을 미진행으로 확정해 주세요.
                        </p>
                      </div>

                      <div className="mt-4 flex flex-col gap-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleTask(task, "record")}
                          className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white disabled:opacity-40"
                        >
                          {isCurrentBusy && action === "record"
                            ? "학습 확인 중..."
                            : "실제로 공부한 진도 입력"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleTask(task, "skip")}
                          className="h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
                        >
                          {isCurrentBusy && action === "skip"
                            ? "미진행 저장 중..."
                            : "미진행 확정하고 일정 보기"}
                        </button>
                      </div>
                    </section>
                  );
                })}
              </div>

              <p className="mt-5 text-xs leading-5 text-gray-500">
                미진행을 확정하면 남은 학습 계획을 다시 조정해요.
                <br />
                이미 완료한 학습 기록은 유지돼요.
              </p>
            </>
          )}
        </>
      )}
    </MobileLayout>
  );
}