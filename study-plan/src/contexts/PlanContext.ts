import { createContext } from "react";
import type { Dispatch, SetStateAction } from "react";

export type Goal = {
  examName: string;
  examDate: string;
  startDate: string;
  bookTitle: string;
  lastPage: number | null;
};

export type Photo = {
  id: string;
  file: File;
};

export type Chapter = {
  id: number;
  title: string;
  startPage: number;
  endPage: number;
  category: string;
  difficulty: string;
  estimatedHours: number;

  parentId?: number | null;
  order?: number;
  valueSource?: "AI" | "USER";
};

export type DaySchedule = {
  day: string;
  hours: number;
};

export type PersonalSchedule = {
  date: string;
  hours: number;
  reason: string;
};

export type StudyRecord = {
  id: string;
  date: string;
  title: string;
  round: number;
  startPage: number;
  endPage: number;
  completedEndPage: number | null;
  actualMinutes: number;
  status: "completed" | "partial" | "missed";
};

export type PlanPreview = {
  id: string;

  rounds: {
    id: string;
    label: string;
    startDate: string;
    endDate: string;
  }[];

  firstStudy: {
    round: number;
    title: string;
    startPage: number;
    endPage: number;
    estimatedHours: number;
  } | null;

  canAchieveGoal: boolean;
};

export const initialGoal: Goal = {
  examName: "",
  examDate: "",
  startDate: "",
  bookTitle: "",
  lastPage: null,
};

export const initialSchedule: DaySchedule[] = [
  { day: "월요일", hours: 2 },
  { day: "화요일", hours: 2 },
  { day: "수요일", hours: 2 },
  { day: "목요일", hours: 2 },
  { day: "금요일", hours: 2 },
  { day: "토요일", hours: 3 },
  { day: "일요일", hours: 0 },
];

type PlanContextType = {
  goal: Goal;
  setGoal: Dispatch<SetStateAction<Goal>>;

  goalId: number | null;
  setGoalId: Dispatch<SetStateAction<number | null>>;

  bookId: number | null;
  setBookId: Dispatch<SetStateAction<number | null>>;

  savedGoal: Goal | null;
  setSavedGoal: Dispatch<SetStateAction<Goal | null>>;

  photos: Photo[];
  setPhotos: Dispatch<SetStateAction<Photo[]>>;

  chapters: Chapter[];
  setChapters: Dispatch<SetStateAction<Chapter[]>>;

  readingCount: number;
  setReadingCount: Dispatch<SetStateAction<number>>;

  strategy: "ai" | "all";
  setStrategy: Dispatch<SetStateAction<"ai" | "all">>;

  schedule: DaySchedule[];
  setSchedule: Dispatch<SetStateAction<DaySchedule[]>>;

  personalSchedules: PersonalSchedule[];
  setPersonalSchedules: Dispatch<SetStateAction<PersonalSchedule[]>>;

  studyRecords: StudyRecord[];
  setStudyRecords: Dispatch<SetStateAction<StudyRecord[]>>;

  plan: PlanPreview | null;
  setPlan: Dispatch<SetStateAction<PlanPreview | null>>;

  // 서버 데이터가 변경될 때 증가시킬 값.
  // 오늘·캘린더 연결 시 이 값을 기준으로 다시 조회.
  planRevision: number;
  setPlanRevision: Dispatch<SetStateAction<number>>;
};

export const PlanContext = createContext<PlanContextType | null>(null);