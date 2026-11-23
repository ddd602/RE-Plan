import {
  BrowserRouter,
  Navigate,
  Outlet,
  Routes,
  Route,
} from "react-router-dom";

import PlanProvider from "./providers/PlanProvider";
import usePlanContext from "./hooks/usePlanContext";
import { getAccessToken } from "./api/client";

import Login from "./pages/Login";
import SignIn from "./pages/SignIn";
import Goal from "./pages/Goal";
import SetGoal from "./pages/SetGoal";
import Content from "./pages/Content";
import AnalysisContent from "./pages/AnalysisContent";
import Strategy from "./pages/Strategy";
import WeeklyStudy from "./pages/WeeklyStudy";
import Schedule from "./pages/Schedule";
import Preview from "./pages/Preview";
import Today from "./pages/Today";
import Calendar from "./pages/Calendar";
import EditStudyTime from "./pages/EditStudyTime";
import AdjustGoal from "./pages/AdjustGoal";
import StudyStatus from "./pages/StudyStatus";
import MyGoal from "./pages/MyGoal";
import TodayStudy from "./pages/TodayStudy";
import StudyRecord from "./pages/StudyRecord";
import StudyReplan from "./pages/StudyReplan";
import StudyComplete from "./pages/StudyComplete";
import Unrecorded from "./pages/Unrecorded";

// 토큰 존재 여부를 확인하고, 서버 데이터 복원 후 페이지 표시.
// 토큰 유효성 및 데이터 접근 권한은 서버에서 최종 확인.
function ProtectedLayout() {
  const token = getAccessToken();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  return (
    <PlanProvider key={token}>
      <Outlet />
    </PlanProvider>
  );
}

// 목표가 있어야 사용할 수 있는 페이지
function RequireGoal() {
  const { goalId, bookId } = usePlanContext();

  if (goalId === null || bookId === null) {
    return <Navigate to="/goal" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 로그인 없이 접근하는 화면 */}
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<SignIn />} />

        {/* 로그인 확인 및 공통 데이터 복원 */}
        <Route element={<ProtectedLayout />}>
          <Route path="/goal" element={<Goal />} />
          <Route path="/setgoal" element={<SetGoal />} />
          <Route path="/today" element={<Today />} />
          <Route path="/mygoal" element={<MyGoal />} />
          <Route path="/stats" element={<StudyStatus />} />

          {/* 목표 등록 이후 사용하는 화면 */}
          <Route element={<RequireGoal />}>
            <Route path="/contents" element={<Content />} />
            <Route
              path="/checkcontents"
              element={<AnalysisContent />}
            />
            <Route path="/strategy" element={<Strategy />} />
            <Route path="/weeklystudy" element={<WeeklyStudy />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/preview" element={<Preview />} />

            <Route path="/calendar" element={<Calendar />} />
            <Route
              path="/calendar/edit/:date"
              element={<EditStudyTime />}
            />

            <Route path="/adjust-goal" element={<AdjustGoal />} />
            <Route path="/today-study" element={<TodayStudy />} />
            <Route path="/study-record" element={<StudyRecord />} />
            <Route path="/study-replan" element={<StudyReplan />} />
            <Route
              path="/study-complete"
              element={<StudyComplete />}
            />
            <Route path="/unrecorded" element={<Unrecorded />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
    </BrowserRouter>
  );
}