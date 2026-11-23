import { apiRequest } from "./client";
import type { components } from "./schema";

export type GoalSummary = components["schemas"]["GoalRead"];
export type GoalDetail = components["schemas"]["GoalDetail"];
export type ChapterList = components["schemas"]["ChapterList"];
export type ExceptionList =
  components["schemas"]["ScheduleExceptionList"];
export type TodayView = components["schemas"]["TodayView"];

export function getGoals(signal?: AbortSignal) {
  return apiRequest<GoalSummary[]>("/goals", {
    signal,
  });
}

export function getGoalDetail(
  goalId: number,
  signal?: AbortSignal
) {
  return apiRequest<GoalDetail>(`/goals/${goalId}`, {
    signal,
  });
}

export function getBookChapters(
  bookId: number,
  signal?: AbortSignal
) {
  return apiRequest<ChapterList>(
    `/books/${bookId}/chapters`,
    { signal }
  );
}

export function getGoalExceptions(
  goalId: number,
  signal?: AbortSignal
) {
  return apiRequest<ExceptionList>(
    `/goals/${goalId}/exceptions`,
    { signal }
  );
}

export function getGoalToday(
  goalId: number,
  signal?: AbortSignal
) {
  // 날짜는 서버가 한국 시간 기준으로 결정
  return apiRequest<TodayView>(
    `/goals/${goalId}/today`,
    { signal }
  );
}