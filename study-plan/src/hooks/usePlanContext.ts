import { useContext } from "react";
import { PlanContext } from "../contexts/PlanContext";

export default function usePlanContext() {
  const context = useContext(PlanContext);

  if (context === null) {
    throw new Error("usePlanContext는 PlanProvider 안에서 사용해야 합니다.");
  }

  return context;
}