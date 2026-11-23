import { useEffect, useState } from "react";
import usePlanContext from "./usePlanContext";

import {
    getGoals,
    getGoalDetail,
    getBookChapters,
    getGoalExceptions,
    getGoalToday,
} from "../api/dashboard";

import type {
    GoalDetail,
    TodayView,
} from "../api/dashboard";

import {
    initialGoal,
    initialSchedule,
} from "../contexts/PlanContext";

import type {
    Chapter,
    Goal,
} from "../contexts/PlanContext";

const weekdays = [
    { day: "월요일", key: "MON" },
    { day: "화요일", key: "TUE" },
    { day: "수요일", key: "WED" },
    { day: "목요일", key: "THU" },
    { day: "금요일", key: "FRI" },
    { day: "토요일", key: "SAT" },
    { day: "일요일", key: "SUN" },
] as const;

const studyTypeLabels = {
    CONCEPT: "개념",
    PROBLEM: "문제",
    MIXED: "개념·문제",
} as const;

const difficultyLabels = {
    EASY: "쉬움",
    NORMAL: "보통",
    HARD: "어려움",
} as const;

type SavedGoalData = {
    detail: GoalDetail;
    chapters: Chapter[];
    today: TodayView | null;
};

export default function useSavedGoal(includeToday = false) {
    const {
        setGoal,
        setGoalId,
        setBookId,
        setSavedGoal,
        setChapters,
        setReadingCount,
        setStrategy,
        setSchedule,
        setPersonalSchedules,
        setPhotos,
        setStudyRecords,
        setPlan,
        planRevision,
    } = usePlanContext();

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
                const goals = await getGoals(signal);

                if (signal.aborted) return;

                if (goals.length === 0) {
                    // 다른 계정의 이전 화면 데이터가 남지 않도록 초기화
                    setGoal({ ...initialGoal });
                    setGoalId(null);
                    setBookId(null);
                    setSavedGoal(null);
                    setChapters([]);
                    setPhotos([]);
                    setStudyRecords([]);
                    setReadingCount(3);
                    setStrategy("ai");
                    setSchedule(initialSchedule.map((item) => ({ ...item })));
                    setPersonalSchedules([]);
                    setPlan(null);
                    return;
                }

                // 백엔드 안내상 현재 시연 범위는 목표 0개 또는 1개
                if (goals.length > 1) {
                    throw new Error(
                        "학습 목표가 여러 개예요. 목표 선택 화면 연결이 필요해요."
                    );
                }

                const detail = await getGoalDetail(goals[0].id, signal);

                if (signal.aborted) return;

                if (!detail.book) {
                    throw new Error(
                        "목표에 연결된 교재 정보가 없어요. 교재 등록 상태를 확인해 주세요."
                    );
                }

                const [chapterResult, exceptionResult] = await Promise.all([
                    getBookChapters(detail.book.id, signal),
                    getGoalExceptions(detail.id, signal),
                ]);

                if (signal.aborted) return;

                const restoredGoal: Goal = {
                    examName: detail.exam_name,
                    examDate: detail.exam_date,
                    startDate: detail.start_date,
                    bookTitle: detail.book.title,
                    lastPage: detail.book.last_page,
                };

                const restoredChapters: Chapter[] =
                    chapterResult.chapters.map((chapter) => ({
                        id: chapter.id,
                        title: chapter.title,
                        startPage: chapter.start_page,
                        endPage: chapter.end_page,
                        category: studyTypeLabels[chapter.study_type],
                        difficulty: difficultyLabels[chapter.difficulty],
                        estimatedHours: chapter.estimated_minutes / 60,
                        parentId: chapter.parent_id ?? null,
                        order: chapter.order,
                        valueSource: chapter.value_source,
                    }));

                const weekly = detail.weekly;

                setGoal(restoredGoal);
                setSavedGoal({ ...restoredGoal });
                setGoalId(detail.id);
                setBookId(detail.book.id);
                setChapters(restoredChapters);
                setReadingCount(detail.target_rounds);
                setStrategy(
                    detail.round_mode === "STRATEGIC" ? "ai" : "all"
                );

                setSchedule(
                    weekly
                        ? weekdays.map(({ day, key }) => ({
                            day,
                            hours: (weekly[key] ?? 0) / 60,
                        }))
                        : initialSchedule.map((item) => ({ ...item }))
                );

                setPersonalSchedules(
                    exceptionResult.exceptions.map((item) => ({
                        date: item.date,
                        hours: item.available_minutes / 60,
                        reason: item.memo ?? "",
                    }))
                );

                // 오래된 로컬 미리보기를 실제 서버 계획처럼 보여주지 않음
                setPlan(null);

                const today =
                    includeToday && detail.has_plan
                        ? await getGoalToday(detail.id, signal)
                        : null;

                if (signal.aborted) return;

                setData({
                    detail,
                    chapters: restoredChapters,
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
    }, [
        includeToday,
        retryCount,
        planRevision,
        setGoal,
        setGoalId,
        setBookId,
        setSavedGoal,
        setChapters,
        setReadingCount,
        setStrategy,
        setSchedule,
        setPersonalSchedules,
        setPhotos,
        setStudyRecords,
        setPlan,
    ]);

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