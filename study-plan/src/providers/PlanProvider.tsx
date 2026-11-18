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
} from "../contexts/PlanContext";



import type { StudyRecord } from "../contexts/PlanContext";

export default function PlanProvider({
  children,
}: {
  children: ReactNode;
}) {
  // 목표·교재 정보
  const [goal, setGoal] = useState<Goal>(initialGoal);

  // 선택한 목차 사진
  const [photos, setPhotos] = useState<Photo[]>([]);

  // 분석 후 확인·수정한 단원 목록
  const [chapters, setChapters] = useState<Chapter[]>([]);

  // 회독 수·전략
  const [readingCount, setReadingCount] = useState(3);
  const [strategy, setStrategy] = useState<"ai" | "all">("ai");

  // 요일별 공부 시간
  const [schedule, setSchedule] =
    useState<DaySchedule[]>(initialSchedule);

  // 날짜별 개인 일정
  const [personalSchedules, setPersonalSchedules] =
    useState<PersonalSchedule[]>([]);

  const [studyRecords, setStudyRecords] = useState<StudyRecord[]>([]);

  const [plan, setPlan] = useState<PlanPreview | null>(null);

  return (
    <PlanContext.Provider
      value={{
        goal,
        setGoal,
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
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}