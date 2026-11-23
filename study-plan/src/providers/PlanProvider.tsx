import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import MobileLayout from "../components/Layout";

import {
  PlanContext,
  initialGoal,
  initialSchedule,
} from "../contexts/PlanContext";

import type {
  Goal,
  Photo,
  Chapter,
  DaySchedule,
  PersonalSchedule,
  PlanPreview,
  StudyRecord,
} from "../contexts/PlanContext";

import {
  getGoals,
  getGoalDetail,
  getBookChapters,
  getGoalExceptions,
} from "../api/dashboard";

import { toUiChapters } from "../api/chapters";
import {
  exceptionToSchedule,
  weeklyToSchedule,
} from "../api/plans";

import {
  clearAccessToken,
  getAccessToken,
} from "../api/client";

export default function PlanProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [goal, setGoal] = useState<Goal>(() => ({
    ...initialGoal,
  }));

  const [goalId, setGoalId] = useState<number | null>(null);
  const [bookId, setBookId] = useState<number | null>(null);

  const [savedGoal, setSavedGoal] = useState<Goal | null>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);

  const [readingCount, setReadingCount] = useState(3);
  const [strategy, setStrategy] = useState<"ai" | "all">("ai");

  const [schedule, setSchedule] = useState<DaySchedule[]>(() =>
    initialSchedule.map((item) => ({ ...item }))
  );

  const [personalSchedules, setPersonalSchedules] =
    useState<PersonalSchedule[]>([]);

  const [studyRecords, setStudyRecords] =
    useState<StudyRecord[]>([]);

  const [plan, setPlan] = useState<PlanPreview | null>(null);
  const [planRevision, setPlanRevision] = useState(0);

  const [isRestoring, setIsRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function restore() {
      setIsRestoring(true);
      setRestoreError("");

      try {
        if (!getAccessToken()) {
          window.location.replace("/");
          return;
        }

        const goals = await getGoals(signal);

        if (signal.aborted) return;

        if (goals.length === 0) {
          setGoal({ ...initialGoal });
          setGoalId(null);
          setBookId(null);
          setSavedGoal(null);

          setPhotos([]);
          setChapters([]);
          setStudyRecords([]);
          setPersonalSchedules([]);

          setReadingCount(3);
          setStrategy("ai");

          setSchedule(
            initialSchedule.map((item) => ({ ...item }))
          );

          setPlan(null);
          return;
        }

        if (goals.length > 1) {
          throw new Error(
            "학습 목표가 여러 개예요. 목표 선택 화면 연결이 필요해요."
          );
        }

        const detail = await getGoalDetail(goals[0].id, signal);

        if (signal.aborted) return;

        const book = detail.book;

        if (!book) {
          throw new Error(
            "목표에 연결된 교재 정보가 없어요. 교재 등록 상태를 확인해 주세요."
          );
        }

        const [chapterResult, exceptionResult] = await Promise.all([
          getBookChapters(book.id, signal),
          getGoalExceptions(detail.id, signal),
        ]);

        if (signal.aborted) return;

        const restoredGoal: Goal = {
          examName: detail.exam_name,
          examDate: detail.exam_date,
          startDate: detail.start_date,
          bookTitle: book.title,
          lastPage: book.last_page,
        };

        // 필요한 조회가 모두 성공한 뒤 Context를 한 번에 복원
        setGoal(restoredGoal);
        setSavedGoal({ ...restoredGoal });
        setGoalId(detail.id);
        setBookId(book.id);

        setChapters(toUiChapters(chapterResult.chapters));

        setReadingCount(detail.target_rounds);
        setStrategy(
          detail.round_mode === "STRATEGIC" ? "ai" : "all"
        );

        setSchedule(
          detail.weekly
            ? weeklyToSchedule(detail.weekly)
            : initialSchedule.map((item) => ({ ...item }))
        );

        setPersonalSchedules(
          exceptionResult.exceptions.map(exceptionToSchedule)
        );

        // 사진 파일과 미저장 초안은 새로고침 후 복원하지 않음
        setPhotos([]);

        // 기록·계획 조회는 각 화면에서 실제 API로 처리
        setStudyRecords([]);
        setPlan(null);
      } catch (error) {
        if (!signal.aborted) {
          setRestoreError(
            error instanceof Error
              ? error.message
              : "저장된 학습 정보를 불러오지 못했어요."
          );
        }
      } finally {
        if (!signal.aborted) {
          setIsRestoring(false);
        }
      }
    }

    void restore();

    return () => controller.abort();
  }, [retryCount]);

  function returnToLogin() {
    clearAccessToken();

    // 페이지를 다시 열어 이전 계정의 메모리 상태도 제거
    window.location.replace("/");
  }

  if (isRestoring) {
    return (
      <MobileLayout title="RE:PLAN">
        <h1 className="text-2xl font-bold leading-snug">
          학습 정보를 불러오고 있어요
        </h1>

        <p
          role="status"
          className="mt-4 text-sm leading-6 text-gray-500"
        >
          저장된 목표와 공부 시간을 확인하고 있어요.
        </p>
      </MobileLayout>
    );
  }

  if (restoreError) {
    return (
      <MobileLayout
        title="학습 정보 불러오기"
        bottom={
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="h-12 w-full rounded-lg bg-neutral-900 text-sm font-semibold text-white"
            >
              다시 불러오기
            </button>

            <button
              type="button"
              onClick={returnToLogin}
              className="h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold"
            >
              로그인 화면으로 돌아가기
            </button>
          </div>
        }
      >
        <h1 className="text-2xl font-bold leading-snug">
          학습 정보를 불러오지 못했어요
        </h1>

        <p role="alert" className="mt-4 text-sm text-red-600">
          {restoreError}
        </p>
      </MobileLayout>
    );
  }

  return (
    <PlanContext.Provider
      value={{
        goal,
        setGoal,
        goalId,
        setGoalId,
        bookId,
        setBookId,
        savedGoal,
        setSavedGoal,
        photos,
        setPhotos,
        chapters,
        setChapters,
        readingCount,
        setReadingCount,
        strategy,
        setStrategy,
        schedule,
        setSchedule,
        personalSchedules,
        setPersonalSchedules,
        studyRecords,
        setStudyRecords,
        plan,
        setPlan,
        planRevision,
        setPlanRevision,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}