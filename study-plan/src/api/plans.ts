import { apiRequest } from "./client";
import type { components } from "./schema";
import type {
  DaySchedule,
  PersonalSchedule,
  PlanPreview,
} from "../contexts/PlanContext";

type Weekly = components["schemas"]["WeeklyAvailability"]["weekly"];
type ServerPlan = components["schemas"]["Plan"];

export const WEEKDAYS = [
  { day: "월요일", key: "MON" },
  { day: "화요일", key: "TUE" },
  { day: "수요일", key: "WED" },
  { day: "목요일", key: "THU" },
  { day: "금요일", key: "FRI" },
  { day: "토요일", key: "SAT" },
  { day: "일요일", key: "SUN" },
] as const;

export type PlanPreviewResult = {
  plan: PlanPreview;
  finalReview: {
    startDate: string;
    endDate: string;
  } | null;
};

function goalPath(goalId: number) {
  if (!Number.isSafeInteger(goalId) || goalId <= 0) {
    throw new Error("학습 목표를 먼저 불러와 주세요.");
  }

  return `/goals/${goalId}`;
}

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function hoursToMinutes(hours: number) {
  if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
    throw new Error("공부 가능 시간은 0~24시간으로 입력해 주세요.");
  }

  return Math.round(hours * 60);
}

export function weeklyToSchedule(weekly: Weekly): DaySchedule[] {
  return WEEKDAYS.map(({ day, key }) => ({
    day,
    hours: (weekly[key] ?? 0) / 60,
  }));
}

export function exceptionToSchedule(
  item: components["schemas"]["ScheduleExceptionRead"]
): PersonalSchedule {
  return {
    date: item.date,
    hours: item.available_minutes / 60,
    reason: item.memo ?? "",
  };
}

export async function saveReadingStrategy(
  goalId: number,
  readingCount: number,
  strategy: "ai" | "all"
) {
  if (
    !Number.isInteger(readingCount) ||
    readingCount < 1 ||
    readingCount > 5
  ) {
    throw new Error("목표 회독 수는 1~5회독으로 설정해 주세요.");
  }

  const body: components["schemas"]["GoalUpdate"] = {
    target_rounds: readingCount,
    round_mode: strategy === "ai" ? "STRATEGIC" : "FULL",
  };

  return apiRequest<components["schemas"]["GoalUpdated"]>(
    goalPath(goalId),
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
}

export async function saveWeeklySchedule(
  goalId: number,
  schedule: DaySchedule[]
) {
  if (
    schedule.length !== 7 ||
    new Set(schedule.map((item) => item.day)).size !== 7
  ) {
    throw new Error("월요일부터 일요일까지 7일을 모두 설정해 주세요.");
  }

  const weekly: Weekly = {};

  for (const { day, key } of WEEKDAYS) {
    const item = schedule.find((entry) => entry.day === day);

    if (!item) {
      throw new Error(`${day} 공부 시간을 설정해 주세요.`);
    }

    weekly[key] = hoursToMinutes(item.hours);
  }

  const body: components["schemas"]["WeeklyAvailability"] = {
    weekly,
  };

  return apiRequest<
    components["schemas"]["WeeklyAvailabilitySaved"]
  >(`${goalPath(goalId)}/availability`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function getPersonalSchedules(
  goalId: number,
  signal?: AbortSignal
): Promise<PersonalSchedule[]> {
  const result = await apiRequest<
    components["schemas"]["ScheduleExceptionList"]
  >(`${goalPath(goalId)}/exceptions`, { signal });

  return result.exceptions.map(exceptionToSchedule);
}

export async function savePersonalSchedule(
  goalId: number,
  item: PersonalSchedule
) {
  if (!isValidDate(item.date)) {
    throw new Error("올바른 날짜를 선택해 주세요.");
  }

  if (Array.from(item.reason.trim()).length > 200) {
    throw new Error("일정 메모는 200자 이하로 입력해 주세요.");
  }

  const body: components["schemas"]["ScheduleExceptionIn"] = {
    date: item.date,
    available_minutes: hoursToMinutes(item.hours),
    memo: item.reason.trim() || null,
  };

  // 같은 날짜를 보내면 해당 날짜의 설정을 갱신
  return apiRequest<
    components["schemas"]["ScheduleExceptionSaved"]
  >(`${goalPath(goalId)}/exceptions`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function deletePersonalSchedule(
  goalId: number,
  date: string
) {
  if (!isValidDate(date)) {
    throw new Error("삭제할 일정의 날짜를 확인해 주세요.");
  }

  return apiRequest<
    components["schemas"]["ScheduleExceptionDeleted"]
  >(`${goalPath(goalId)}/exceptions/${encodeURIComponent(date)}`, {
    method: "DELETE",
  });
}

function mapPlan(
  goalId: number,
  result: ServerPlan
): PlanPreviewResult {
  const first = result.first_task;

  return {
    plan: {
      // 서버가 별도 plan_id를 주지 않으므로 UI 식별용으로만 사용
      id: `${goalId}:${result.version}`,
      rounds: (result.rounds ?? []).map((round) => ({
        id: String(round.round),
        label: round.label,
        startDate: round.start_date,
        endDate: round.end_date,
      })),
      firstStudy: first
        ? {
            round: first.round,
            title: first.chapter_title,
            startPage: first.start_page,
            endPage: first.end_page,
            estimatedHours: first.estimated_minutes / 60,
          }
        : null,
      canAchieveGoal: result.feasibility.achievable,
    },
    finalReview: result.final_review
      ? {
          startDate: result.final_review.start_date,
          endDate: result.final_review.end_date,
        }
      : null,
  };
}

export async function createPlanPreview(
  goalId: number
): Promise<PlanPreviewResult> {
  const result = await apiRequest<ServerPlan>(
    `${goalPath(goalId)}/plan`,
    { method: "POST" }
  );

  return mapPlan(goalId, result);
}

export async function getPlanPreview(
  goalId: number,
  signal?: AbortSignal
): Promise<PlanPreviewResult> {
  const result = await apiRequest<ServerPlan>(
    `${goalPath(goalId)}/plan`,
    { signal }
  );

  return mapPlan(goalId, result);
}