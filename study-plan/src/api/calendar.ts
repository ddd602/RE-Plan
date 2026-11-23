import { apiRequest } from "./client";
import { isValidDate } from "./plans";
import type { components } from "./schema";

export type CalendarMonth = components["schemas"]["CalendarMonth"];
export type DayView = components["schemas"]["DayView"];
export type FeasibilityView = components["schemas"]["FeasibilityView"];
export type AdjustOption = components["schemas"]["AdjustOption"];

function goalPath(goalId: number) {
  if (!Number.isSafeInteger(goalId) || goalId <= 0) {
    throw new Error("학습 목표를 먼저 불러와 주세요.");
  }

  return `/goals/${goalId}`;
}

export function getCalendarMonth(
  goalId: number,
  month: string,
  signal?: AbortSignal
) {
  if (!/^\d{4}-\d{2}$/.test(month) || !isValidDate(`${month}-01`)) {
    throw new Error("조회할 월을 확인해 주세요.");
  }

  const query = new URLSearchParams({ month });

  return apiRequest<CalendarMonth>(
    `${goalPath(goalId)}/calendar?${query}`,
    { signal }
  );
}

export function getCalendarDay(
  goalId: number,
  date: string,
  signal?: AbortSignal
) {
  if (!isValidDate(date)) {
    throw new Error("올바른 날짜를 선택해 주세요.");
  }

  return apiRequest<DayView>(
    `${goalPath(goalId)}/days/${encodeURIComponent(date)}`,
    { signal }
  );
}

export function updateDayStudyTime(
  goalId: number,
  date: string,
  availableMinutes: number,
  memo: string
) {
  if (!isValidDate(date)) {
    throw new Error("올바른 날짜를 선택해 주세요.");
  }

  if (
    !Number.isInteger(availableMinutes) ||
    availableMinutes < 0 ||
    availableMinutes > 1440
  ) {
    throw new Error("공부 시간은 0~24시간으로 설정해 주세요.");
  }

  if (Array.from(memo.trim()).length > 200) {
    throw new Error("일정 메모는 200자 이하로 입력해 주세요.");
  }

  const body: components["schemas"]["ScheduleExceptionUpdate"] = {
    available_minutes: availableMinutes,
    memo: memo.trim() || null,
  };

  return apiRequest<
    components["schemas"]["ScheduleExceptionSaved"]
  >(`${goalPath(goalId)}/exceptions/${encodeURIComponent(date)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function getGoalFeasibility(
  goalId: number,
  signal?: AbortSignal
) {
  return apiRequest<FeasibilityView>(
    `${goalPath(goalId)}/feasibility`,
    { signal }
  );
}

export function reduceGoalRounds(
  goalId: number,
  targetRounds: number
) {
  if (
    !Number.isInteger(targetRounds) ||
    targetRounds < 1 ||
    targetRounds > 5
  ) {
    throw new Error("제안된 회독 수를 확인해 주세요.");
  }

  const body: components["schemas"]["GoalUpdate"] = {
    target_rounds: targetRounds,
  };

  return apiRequest<components["schemas"]["GoalUpdated"]>(
    goalPath(goalId),
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
}

export function keepCurrentGoal(goalId: number) {
  const body: components["schemas"]["AdjustIn"] = {
    option: "KEEP_GOAL",
  };

  return apiRequest<components["schemas"]["AdjustResult"]>(
    `${goalPath(goalId)}/adjust`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

export function getKoreaDateKey() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatCalendarDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("ko-KR", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

export function formatStudyMinutes(value: number) {
  const minutes = Math.max(0, Math.round(value));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}분`;
  if (rest === 0) return `${hours}시간`;

  return `${hours}시간 ${rest}분`;
}