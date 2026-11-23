import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import useSavedGoal from "../hooks/useSavedGoal";

const editMenus = [
  {
    label: "시험 날짜 수정",
    to: "/setgoal?mode=edit",
  },
  {
    label: "목표 회독 수 · 회독 방식 수정",
    to: "/strategy?mode=edit",
  },
  {
    label: "요일별 공부 시간 수정",
    to: "/weeklystudy?mode=edit",
  },
  {
    label: "교재 · 단원 정보 확인",
    to: "/checkcontents",
  },
];

export default function MyGoal() {
  const navigate = useNavigate();
  const { data, isLoading, error, retry } = useSavedGoal();

  const goal = data?.detail;

  const continuePath =
    goal && goal.chapter_count > 0
      ? "/checkcontents"
      : "/contents";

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
      {isLoading ? (
        <p role="status" className="text-sm text-gray-500">
          저장된 학습 목표를 불러오고 있어요.
        </p>
      ) : error ? (
        <div>
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={retry}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold"
          >
            다시 불러오기
          </button>
        </div>
      ) : !goal ? (
        <>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h1 className="text-sm font-semibold">
              아직 학습 목표가 없어요
            </h1>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              준비하는 시험과 교재를 등록하고
              <br />
              나에게 맞는 학습 계획을 만들어 보세요.
            </p>
          </div>

          <Link
            to="/goal"
            className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
          >
            새 학습 목표 만들기
          </Link>
        </>
      ) : (
        <>
          {/* 서버에서 불러온 현재 목표 */}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h1 className="text-sm font-semibold">
              {goal.exam_name} 시험 준비
            </h1>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              {goal.exam_date.split("-").join(".")}
              {" · "}
              {goal.round_mode === "STRATEGIC" ? "전략적" : "전체"}
              {" "}
              {goal.target_rounds}회독
              <br />
              {goal.book?.title ?? "교재 미설정"}
            </p>
          </div>

          {/* 목표만 등록하고 계획 생성은 끝내지 않은 경우 */}
          {!goal.has_plan && (
            <div className="mt-4 rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-semibold">
                학습 계획을 완성해 주세요
              </p>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                목표는 저장돼 있어요.
                <br />
                목차와 공부 시간을 확인하고 계획을 생성해 주세요.
              </p>

              <Link
                to={continuePath}
                className="mt-3 flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white"
              >
                학습 계획 이어서 만들기
              </Link>
            </div>
          )}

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

          {/* 아직 제공되지 않은 기능 */}
          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              최근 계획 변경 이력
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              변경 이력 기능은 준비 중이에요.
            </p>
          </div>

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
        </>
      )}
    </MobileLayout>
  );
}