import { useEffect, useState } from "react";
import usePlanContext from "./usePlanContext";

import {
  getGoals,
  getGoalDetail,
  getBookChapters,
  getGoalToday,
} from "../api/dashboard";

import type {
  GoalDetail,
  TodayView,
} from "../api/dashboard";

import { toUiChapters } from "../api/chapters";
import type { Chapter } from "../contexts/PlanContext";

type SavedGoalData = {
  detail: GoalDetail;
  chapters: Chapter[];
  today: TodayView | null;
};

export default function useSavedGoal(includeToday = false) {
  const { goalId, planRevision } = usePlanContext();

  const [data, setData] = useState<SavedGoalData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      setIsLoading(true);
      setError("");
      setData(null);

      try {
        let targetGoalId = goalId;

        // 目標未登録の状態でもサーバーの最新一覧を確認
        if (targetGoalId === null) {
          const goals = await getGoals(signal);

          if (signal.aborted) return;

          if (goals.length === 0) {
            return;
          }

          if (goals.length > 1) {
            throw new Error(
              "학습 목표가 여러 개예요. 목표 선택 화면 연결이 필요해요."
            );
          }

          targetGoalId = goals[0].id;
        }

        const detail = await getGoalDetail(targetGoalId, signal);

        if (signal.aborted) return;

        const book = detail.book;

        if (!book) {
          throw new Error(
            "목표에 연결된 교재 정보가 없어요. 교재 등록 상태를 확인해 주세요."
          );
        }

        const [chapterResult, today] = await Promise.all([
          getBookChapters(book.id, signal),
          includeToday && detail.has_plan
            ? getGoalToday(detail.id, signal)
            : Promise.resolve(null),
        ]);

        if (signal.aborted) return;

        // 화면 조회 결과만 갱신.
        // Context의 입력값·사진·단원 초안은 수정하지 않음.
        setData({
          detail,
          chapters: toUiChapters(chapterResult.chapters),
          today,
        });
      } catch (error) {
        if (!signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "학습 목표를 불러오지 못했어요."
          );
        }
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [goalId, includeToday, planRevision, retryCount]);

  function retry() {
    setRetryCount((count) => count + 1);
  }

  return {
    data,
    isLoading,
    error,
    retry,
  };
}