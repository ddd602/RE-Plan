import { apiRequest } from "./client";
import type {
  Goal,
  Chapter,
  DaySchedule,
  PersonalSchedule,
  PlanPreview,
} from "../contexts/PlanContext";

export type CreatePlanRequest = {
  goal: Goal;
  chapters: Chapter[];
  readingCount: number;
  strategy: "ai" | "all";
  schedule: DaySchedule[];
  personalSchedules: PersonalSchedule[];
};

// 백엔드와 합의 후 수정
const PLAN_PATHS = {
  preview: "/plans/preview",
  activate: (id: string) =>
    `/plans/${encodeURIComponent(id)}/activate`,
};

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isId(value: unknown): value is string | number {
  return (
    (typeof value === "string" && value.length > 0) ||
    (typeof value === "number" && Number.isSafeInteger(value))
  );
}

function isDateString(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// 임시 응답 구조: { plan: { id, rounds, firstStudy, canAchieveGoal } }
function parsePlanResponse(data: unknown): PlanPreview {
  if (!isObject(data) || !isObject(data.plan)) {
    throw new Error("계획 생성 응답에 계획 정보가 없어요.");
  }

  const plan = data.plan;

  if (
    !isId(plan.id) ||
    !Array.isArray(plan.rounds) ||
    typeof plan.canAchieveGoal !== "boolean"
  ) {
    throw new Error("계획 생성 응답 형식이 예상과 달라요.");
  }

  const rounds = plan.rounds.map((item: unknown) => {
    if (
      !isObject(item) ||
      !isId(item.id) ||
      typeof item.label !== "string" ||
      !isDateString(item.startDate) ||
      !isDateString(item.endDate) ||
      item.endDate < item.startDate
    ) {
      throw new Error("회독별 일정 응답 형식을 확인해 주세요.");
    }

    return {
      id: String(item.id),
      label: item.label,
      startDate: item.startDate,
      endDate: item.endDate,
    };
  });

  if (new Set(rounds.map((item) => item.id)).size !== rounds.length) {
    throw new Error("회독별 일정의 ID가 중복되어 있어요.");
  }

  let firstStudy: PlanPreview["firstStudy"] = null;

  if (plan.firstStudy !== null) {
    const first = plan.firstStudy;

    if (
      !isObject(first) ||
      typeof first.round !== "number" ||
      !Number.isInteger(first.round) ||
      first.round < 1 ||
      typeof first.title !== "string" ||
      typeof first.startPage !== "number" ||
      !Number.isInteger(first.startPage) ||
      first.startPage < 1 ||
      typeof first.endPage !== "number" ||
      !Number.isInteger(first.endPage) ||
      first.endPage < first.startPage ||
      typeof first.estimatedHours !== "number" ||
      !Number.isFinite(first.estimatedHours) ||
      first.estimatedHours <= 0
    ) {
      throw new Error("첫날 학습 응답 형식을 확인해 주세요.");
    }

    firstStudy = {
      round: first.round,
      title: first.title,
      startPage: first.startPage,
      endPage: first.endPage,
      estimatedHours: first.estimatedHours,
    };
  }

  return {
    id: String(plan.id),
    rounds,
    firstStudy,
    canAchieveGoal: plan.canAchieveGoal,
  };
}

export async function createPlanPreview(
  input: CreatePlanRequest
): Promise<PlanPreview> {
  if (
    !input.goal.examName.trim() ||
    !input.goal.bookTitle.trim()
  ) {
    throw new Error("시험명과 교재명을 입력해 주세요.");
  }

  if (
    !isDateString(input.goal.startDate) ||
    !isDateString(input.goal.examDate) ||
    input.goal.examDate <= input.goal.startDate
  ) {
    throw new Error("시험 날짜는 학습 시작일 이후로 설정해 주세요.");
  }

  if (
    input.goal.lastPage === null ||
    !Number.isInteger(input.goal.lastPage) ||
    input.goal.lastPage < 1
  ) {
    throw new Error("교재 마지막 페이지를 올바르게 입력해 주세요.");
  }

  if (input.chapters.length === 0) {
    throw new Error("목차를 분석하거나 단원을 직접 추가해 주세요.");
  }

  if (
    !Number.isInteger(input.readingCount) ||
    input.readingCount < 1
  ) {
    throw new Error("목표 회독 수는 1 이상이어야 해요.");
  }

  const data = await apiRequest<unknown>(PLAN_PATHS.preview, {
    method: "POST",
    body: JSON.stringify({
      goal: input.goal,
      chapters: input.chapters,
      readingCount: input.readingCount,
      strategy: input.strategy,
      schedule: input.schedule,
      personalSchedules: input.personalSchedules,
    }),
  });

  return parsePlanResponse(data);
}

export async function activatePlan(planId: string): Promise<void> {
  // 임시 명세: 성공 시 HTTP 204 또는 JSON 응답
  await apiRequest<unknown>(PLAN_PATHS.activate(planId), {
    method: "POST",
  });
}