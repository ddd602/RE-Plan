import { apiRequest } from "./client";
import type { Goal } from "../contexts/PlanContext";

export type CreatedGoal = {
  goal_id: number;
  book_id: number;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPositiveInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function validateGoal(goal: Goal): void {
  const examName = goal.examName.trim();
  const bookTitle = goal.bookTitle.trim();

  if (!examName) {
    throw new Error("시험명을 입력해 주세요.");
  }

  if (Array.from(examName).length > 100) {
    throw new Error("시험명은 100자 이하로 입력해 주세요.");
  }

  if (!bookTitle) {
    throw new Error("교재명을 입력해 주세요.");
  }

  if (Array.from(bookTitle).length > 200) {
    throw new Error("교재명은 200자 이하로 입력해 주세요.");
  }

  if (
    !isDateString(goal.startDate) ||
    !isDateString(goal.examDate)
  ) {
    throw new Error("학습 시작일과 시험 날짜를 올바르게 입력해 주세요.");
  }

  if (goal.examDate <= goal.startDate) {
    throw new Error("시험 날짜는 학습 시작일 이후로 설정해 주세요.");
  }

  if (!isPositiveInteger(goal.lastPage)) {
    throw new Error("교재 마지막 페이지는 1 이상의 정수로 입력해 주세요.");
  }
}

// 목표와 교재를 함께 생성
export async function createGoal(goal: Goal): Promise<CreatedGoal> {
  validateGoal(goal);

  const data = await apiRequest<unknown>("/goals", {
    method: "POST",
    body: JSON.stringify({
      exam_name: goal.examName.trim(),
      exam_date: goal.examDate,
      start_date: goal.startDate,
      book_title: goal.bookTitle.trim(),
      book_last_page: goal.lastPage,
    }),
  });

  if (
    !isObject(data) ||
    !isPositiveInteger(data.goal_id) ||
    !isPositiveInteger(data.book_id)
  ) {
    throw new Error("목표 등록 응답의 목표·교재 ID를 확인해 주세요.");
  }

  return {
    goal_id: data.goal_id,
    book_id: data.book_id,
  };
}

// 명세에서 지원하는 시험 날짜 수정
export async function updateGoalExamDate(
  goalId: number,
  examDate: string
): Promise<void> {
  if (!isPositiveInteger(goalId)) {
    throw new Error("저장된 목표 정보가 없어요.");
  }

  if (!isDateString(examDate)) {
    throw new Error("시험 날짜를 올바르게 입력해 주세요.");
  }

  await apiRequest<unknown>(`/goals/${goalId}`, {
    method: "PATCH",
    body: JSON.stringify({
      exam_date: examDate,
    }),
  });
}