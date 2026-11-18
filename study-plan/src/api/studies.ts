// src/api/studies.ts
import { apiRequest } from "./client";

export type StudyStatus = "completed" | "partial" | "missed";

export type StudyTask = {
  id: string;
  date: string;
  title: string;
  round: number;
  category: string;
  startPage: number;
  endPage: number;
  estimatedMinutes: number;
  availableHours: number;
};

export type StudyFlow = {
  task: StudyTask;
  mode: StudyStatus;
  completedEndPage: number | null;
  actualMinutes: number;
};

export type TodayResponse = {
  date: string;
  goal: {
    examName: string;
    examDate: string;
    readingCount: number;
    currentRound: number;
    progress: number;
    canAchieveGoal: boolean;
  } | null;

  // 여러 단원이 배정될 수 있으므로 배열
  tasks: StudyTask[];
};

export type SaveStudyRequest = {
  status: StudyStatus;
  completedEndPage: number | null;
  actualMinutes: number;
};

export type SavedStudyRecord = {
  // Context의 기존 id와 맞추기 위해 학습 ID 사용
  id: string;
  date: string;
  title: string;
  round: number;
  startPage: number;
  endPage: number;
  completedEndPage: number | null;
  actualMinutes: number;
  status: StudyStatus;
};

export type ScheduleChange = {
  id: string;
  date: string;
  availableHours: number;
  before: string;
  after: string;
};

export type SaveStudyResponse = {
  record: SavedStudyRecord;

  // 현재 임시 명세는 기록 저장과 재조정을 함께 완료
  changes: ScheduleChange[];
  needsGoalAdjustment: boolean;
  nextStudy: StudyTask | null;
};

export type StudyStatistics = {
  overallProgress: number;
  roundProgress: number[];
  weeklyCompletionRate: number;
  completedDays: number;
  assignedDays: number;
  remainingStudyHours: number;
  availableStudyHours: number;
};

export type StatisticsResponse = {
  goal: {
    examName: string;
    examDate: string;
    readingCount: number;
    strategy: "ai" | "all";
  } | null;
  statistics: StudyStatistics | null;
};

const STUDY_PATHS = {
  today: "/studies/today",
  record: (id: string) =>
    `/studies/${encodeURIComponent(id)}/record`,
  statistics: "/studies/statistics",
};

export function getTodayStudy(
  date: string,
  signal?: AbortSignal
): Promise<TodayResponse> {
  const query = new URLSearchParams({ date });

  return apiRequest<TodayResponse>(
    `${STUDY_PATHS.today}?${query.toString()}`,
    { signal }
  );
}

export function saveStudyRecord(
  task: StudyTask,
  input: SaveStudyRequest
): Promise<SaveStudyResponse> {
  if (!task.id) {
    throw new Error("학습 ID가 없어요.");
  }

  if (input.status === "missed") {
    if (
      input.completedEndPage !== null ||
      input.actualMinutes !== 0
    ) {
      throw new Error("미진행 기록은 완료 페이지 없이 0분으로 저장해야 해요.");
    }
  } else {
    const page = input.completedEndPage;

    if (
      page === null ||
      !Number.isInteger(page) ||
      page < task.startPage ||
      page > task.endPage
    ) {
      throw new Error("완료 페이지가 학습 범위를 벗어났어요.");
    }

    if (
      (input.status === "completed" && page !== task.endPage) ||
      (input.status === "partial" && page >= task.endPage)
    ) {
      throw new Error("완료 상태와 입력한 페이지가 일치하지 않아요.");
    }

    if (
      !Number.isInteger(input.actualMinutes) ||
      input.actualMinutes < 1 ||
      input.actualMinutes > 1440
    ) {
      throw new Error("공부 시간은 1–1440분 사이로 입력해 주세요.");
    }
  }

  return apiRequest<SaveStudyResponse>(
    STUDY_PATHS.record(task.id),
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
}

export function getStudyStatistics(
  signal?: AbortSignal
): Promise<StatisticsResponse> {
  return apiRequest<StatisticsResponse>(
    STUDY_PATHS.statistics,
    { signal }
  );
}