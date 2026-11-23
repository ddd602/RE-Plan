import { useState } from "react";
import type { ReactNode } from "react";

import {
  PlanContext,
  initialGoal,
  initialSchedule,
} from "../contexts/PlanContext";

import type {
  Goal,
  Photo,
  Chapter,
  DaySchedule,
  PersonalSchedule,
  PlanPreview,
  StudyRecord,
} from "../contexts/PlanContext";

export default function PlanProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [goal, setGoal] = useState<Goal>(initialGoal);

  // 서버에 저장된 목표·교재 ID
  const [goalId, setGoalId] = useState<number | null>(null);
  const [bookId, setBookId] = useState<number | null>(null);

  // 입력 중인 값과 서버 저장 완료 값을 구분
  const [savedGoal, setSavedGoal] = useState<Goal | null>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);

  const [readingCount, setReadingCount] = useState(3);
  const [strategy, setStrategy] = useState<"ai" | "all">("ai");

  const [schedule, setSchedule] =
    useState<DaySchedule[]>(initialSchedule);

  const [personalSchedules, setPersonalSchedules] =
    useState<PersonalSchedule[]>([]);

  const [studyRecords, setStudyRecords] =
    useState<StudyRecord[]>([]);

  const [plan, setPlan] = useState<PlanPreview | null>(null);

  const [planRevision, setPlanRevision] = useState(0);

  return (
    <PlanContext.Provider
      value={{
        goal,
        setGoal,
        goalId,
        setGoalId,
        bookId,
        setBookId,
        savedGoal,
        setSavedGoal,
        photos,
        setPhotos,
        chapters,
        setChapters,
        readingCount,
        setReadingCount,
        strategy,
        setStrategy,
        schedule,
        setSchedule,
        personalSchedules,
        setPersonalSchedules,
        studyRecords,
        setStudyRecords,
        plan,
        setPlan,
        planRevision,
        setPlanRevision,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}