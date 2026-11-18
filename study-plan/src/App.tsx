import { BrowserRouter, Routes, Route } from "react-router-dom";
import PlanProvider from "./providers/PlanProvider";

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

export default function App() {
  return (
    <BrowserRouter>
      <PlanProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<SignIn />} />
          <Route path="/goal" element={<Goal />} />
          <Route path="/setgoal" element={<SetGoal />} />
          <Route path="/contents" element={<Content />} />
          <Route path="/checkcontents" element={<AnalysisContent />} />
          <Route path="/strategy" element={<Strategy />} />
          <Route path="/weeklystudy" element={<WeeklyStudy />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/preview" element={<Preview />} />
          <Route path="/today" element={<Today />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route
            path="/calendar/edit/:date"
            element={<EditStudyTime />}
          />

          <Route
            path="/adjust-goal"
            element={<AdjustGoal />}
          />
          <Route path="/stats" element={<StudyStatus />} />
          <Route path="/mygoal" element={<MyGoal />} />
          <Route path="/today-study" element={<TodayStudy />} />
          <Route path="/study-record" element={<StudyRecord />} />
          <Route path="/study-replan" element={<StudyReplan />} />
          <Route path="/study-complete" element={<StudyComplete />} />
        </Routes>
      </PlanProvider>
    </BrowserRouter>
  );
}