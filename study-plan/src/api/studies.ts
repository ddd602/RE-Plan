import { apiRequest } from "./client";
import { getGoals, getGoalDetail } from "./dashboard";
import type { components } from "./schema";

type ServerTask = components["schemas"]["Task"];
type TaskDetail = components["schemas"]["TaskDetail"];
type RecordResult = components["schemas"]["RecordResult"];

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

  status?: components["schemas"]["TaskStatus"];
  completedEndPage?: number | null;
};

export type StudyFlow = {
  task: StudyTask;
  mode: StudyStatus;
  completedEndPage: number | null;
  actualMinutes: number;
};

export type SaveStudyRequest = {
  status: StudyStatus;
  completedEndPage: number | null;
  actualMinutes: number;
};

export type SavedStudyRecord = {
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

export type ScheduleChange = components["schemas"]["DayChange"];

export type NextStudy = {
  id: string;
  date: string;
  title: string;
  round: number;
  startPage: number;
  endPage: number;
  estimatedMinutes: number;
};

export type SaveStudyResponse = {
  record: SavedStudyRecord;
  completedRange: components["schemas"]["PageRange"] | null;
  remainingRange: components["schemas"]["PageRange"] | null;
  planChange: components["schemas"]["PlanChange"] | null;
  changes: ScheduleChange[];

  // 재계획이 없으면 응답에서 달성 가능 여부를 알 수 없음
  needsGoalAdjustment: boolean | null;

  nextStudy: NextStudy | null;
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

function taskPath(id: string) {
  const value = Number(id);

  if (!/^\d+$/.test(id) || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error("올바른 학습 ID가 없어요. 오늘 화면에서 다시 선택해 주세요.");
  }

  return `/tasks/${value}`;
}

function toNextStudy(task: ServerTask): NextStudy {
  return {
    id: String(task.id),
    date: task.date,
    title: task.chapter_title,
    round: task.round,
    startPage: task.start_page,
    endPage: task.end_page,
    estimatedMinutes: task.estimated_minutes,
  };
}

export async function getStudyTask(
  taskId: string,
  signal?: AbortSignal,
  category = "학습"
): Promise<StudyTask> {
  const result = await apiRequest<TaskDetail>(taskPath(taskId), {
    signal,
  });

  return {
    ...toNextStudy(result),
    category,
    availableHours: result.day_available_minutes / 60,
    status: result.status,
    completedEndPage:
      result.status === "DONE"
        ? result.end_page
        : result.completed_page ?? null,
  };
}

export async function saveStudyRecord(
  task: StudyTask,
  input: SaveStudyRequest
): Promise<SaveStudyResponse> {
  const path = taskPath(task.id);

  if (
    !Number.isInteger(input.actualMinutes) ||
    input.actualMinutes < 0 ||
    input.actualMinutes > 1440
  ) {
    throw new Error("공부 시간은 0~1440분 사이의 정수로 입력해 주세요.");
  }

  let endpoint: string;
  let body: string | undefined;

  if (input.status === "missed") {
    if (input.completedEndPage !== null || input.actualMinutes !== 0) {
      throw new Error("미진행은 완료 페이지 없이 0분으로 기록해 주세요.");
    }

    endpoint = `${path}/skip`;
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

    if (input.status === "completed") {
      if (page !== task.endPage) {
        throw new Error("전체 완료는 마지막 페이지까지 완료해야 해요.");
      }

      const payload: components["schemas"]["CompleteIn"] = {
        actual_minutes: input.actualMinutes,
      };

      endpoint = `${path}/complete`;
      body = JSON.stringify(payload);
    } else {
      if (page >= task.endPage) {
        throw new Error("마지막 페이지까지 공부했다면 전체 완료로 기록해 주세요.");
      }

      const payload: components["schemas"]["ProgressRecordIn"] = {
        completed_page: page,
        actual_minutes: input.actualMinutes,
      };

      endpoint = `${path}/progress`;
      body = JSON.stringify(payload);
    }
  }

  const result = await apiRequest<RecordResult>(endpoint, {
    method: "POST",
    body,
  });

  const savedTask = result.task;

  let status: StudyStatus;

  switch (savedTask.status) {
    case "DONE":
      status = "completed";
      break;
    case "PARTIAL":
      status = "partial";
      break;
    case "SKIPPED":
      status = "missed";
      break;
    default:
      throw new Error(
        "서버 응답의 기록 상태를 확인하지 못했어요. 오늘 화면에서 저장 여부를 확인해 주세요."
      );
  }

  return {
    record: {
      id: String(savedTask.id),
      date: savedTask.date,
      title: savedTask.chapter_title,
      round: savedTask.round,
      startPage: savedTask.start_page,
      endPage: savedTask.end_page,
      completedEndPage: result.completed_range?.end_page ?? null,

      // RecordResult에는 실제 공부 시간이 없으므로,
      // 요청이 성공한 입력값을 완료 화면에 표시
      actualMinutes: input.actualMinutes,
      status,
    },
    completedRange: result.completed_range,
    remainingRange: result.remaining_range,
    planChange: result.plan_change,
    changes: result.plan_change?.changes ?? [],
    needsGoalAdjustment: result.plan_change
      ? !result.plan_change.feasibility.achievable
      : null,
    nextStudy: result.next_task
      ? toNextStudy(result.next_task)
      : null,
  };
}

// 기존 StudyStatus.tsx의 호출 형태 유지
export async function getStudyStatistics(
  signal?: AbortSignal
): Promise<StatisticsResponse> {
  const goals = await getGoals(signal);

  if (goals.length === 0) {
    return { goal: null, statistics: null };
  }

  if (goals.length > 1) {
    throw new Error("학습 목표가 여러 개예요. 목표 선택 화면 연결이 필요해요.");
  }

  const detail = await getGoalDetail(goals[0].id, signal);

  const goal: NonNullable<StatisticsResponse["goal"]> = {
    examName: detail.exam_name,
    examDate: detail.exam_date,
    readingCount: detail.target_rounds,
    strategy: detail.round_mode === "STRATEGIC" ? "ai" : "all",
  };

  if (!detail.has_plan) {
    return { goal, statistics: null };
  }

  const stats = await apiRequest<components["schemas"]["Stats"]>(
    `/goals/${detail.id}/stats`,
    { signal }
  );

  return {
    goal,
    statistics: {
      overallProgress: stats.progress_percent,
      roundProgress: Array.from(
        { length: stats.target_rounds },
        (_, index) =>
          stats.rounds.find((round) => round.round === index + 1)
            ?.progress_percent ?? 0
      ),
      weeklyCompletionRate: stats.week.completion_percent,
      completedDays: stats.week.done_days,
      assignedDays: stats.week.study_days,
      remainingStudyHours:
        Math.round((stats.remaining_minutes / 60) * 10) / 10,
      availableStudyHours:
        Math.round((stats.available_minutes / 60) * 10) / 10,
    },
  };
}

export function getUnrecordedStudies(
  goalId: number,
  signal?: AbortSignal
) {
  if (!Number.isSafeInteger(goalId) || goalId <= 0) {
    throw new Error("학습 목표를 먼저 불러와 주세요.");
  }

  return apiRequest<components["schemas"]["UnrecordedList"]>(
    `/goals/${goalId}/unrecorded`,
    { signal }
  );
}