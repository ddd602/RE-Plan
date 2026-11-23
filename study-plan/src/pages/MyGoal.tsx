import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import usePlanContext from "../hooks/usePlanContext";

const editMenus = [
{ label: "시험 날짜 수정", to: "/setgoal?mode=edit" },
{ label: "목표 회독 수 · 회독 방식 수정", to: "/strategy?mode=edit" },
{ label: "요일별 공부 시간 수정", to: "/weeklystudy?mode=edit" },
  { label: "교재 · 단원 정보 확인", to: "/checkcontents" },
];

export default function MyGoal() {
  const navigate = useNavigate();
  const { goal, readingCount, strategy } = usePlanContext();

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>

          <span>내 목표</span>
        </div>
      }
      bottom={<BottomNav />}
    >
      {/* 현재 목표 */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h1 className="text-sm font-semibold">
          {goal.examName
            ? `${goal.examName} 시험 준비`
            : "학습 목표 미설정"}
        </h1>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          {goal.examDate
            ? goal.examDate.split("-").join(".")
            : "시험 날짜 미설정"}
          {" · "}
          {strategy === "ai" ? "전략적" : "전체"} {readingCount}회독
          <br />
          {goal.bookTitle || "교재 미설정"}
        </p>
      </div>

      {/* 목표 수정 메뉴 */}
      <div className="mt-4 flex flex-col gap-3">
        {editMenus.map((menu) => (
          <Link
            key={menu.to}
            to={menu.to}
            className="flex min-h-12 w-full items-center justify-center rounded-lg border border-gray-300 px-3 py-3 text-center text-sm font-semibold"
          >
            {menu.label}
          </Link>
        ))}
      </div>

      {/* 변경 이력 — 추후 API 연결 */}
      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          최근 계획 변경 이력
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          변경 이력 연결 후 표시돼요.
        </p>
      </div>

      {/* 알림 설정 — 추후 연결 */}
      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h2 className="text-sm font-semibold">
          학습 알림
        </h2>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          알림 설정 기능은 준비 중이에요.
        </p>
      </div>

      <p className="mt-4 text-xs leading-5 text-gray-500">
        계획을 바꿔도 완료한 기록은 남아요.
      </p>
    </MobileLayout>
  );
}