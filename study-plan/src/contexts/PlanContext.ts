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
};

export type DaySchedule = {
    day: string;    // 요일
    hours: number; // 공부 가능 시간 — 0이면 공부 불가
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

export type PersonalSchedule = {
    date: string;   // 날짜 — "2026-11-03"
    hours: number;  // 그날 공부 가능한 시간 — 0이면 학습 불가
    reason: string; // 사유 — "개인 약속"
};

export const initialGoal: Goal = {
    examName: "",
    examDate: "",
    startDate: "",
    bookTitle: "",
    lastPage: null,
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

type PlanContextType = {
    goal: Goal;
    setGoal: Dispatch<SetStateAction<Goal>>;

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
};

export const PlanContext = createContext<PlanContextType | null>(null);