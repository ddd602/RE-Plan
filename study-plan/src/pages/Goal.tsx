
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import useSavedGoal from "../hooks/useSavedGoal";

export default function Goal() {
  const navigate = useNavigate();
  const { data, isLoading, error, retry } = useSavedGoal();

  const detail = data?.detail;

  const continuePath = !detail
    ? "/setgoal"
    : detail.has_plan
      ? "/today"
      : detail.chapter_count > 0
        ? "/checkcontents"
        : "/contents";

  const buttonLabel = !detail
    ? "새 학습 목표 만들기"
    : detail.has_plan
      ? "오늘의 학습 보기"
      : "학습 계획 이어서 만들기";

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-9 w-9 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>

          <span>
            {detail ? "내 학습 목표" : "내 첫 학습 목표"}
          </span>
        </div>
      }
      bottom={
        isLoading ? (
          <button
            type="button"
            disabled
            className="h-12 w-full rounded-lg bg-neutral-900 text-white opacity-40"
          >
            목표 확인 중...
          </button>
        ) : error ? (
          <button
            type="button"
            onClick={retry}
            className="h-12 w-full rounded-lg bg-neutral-900 text-white"
          >
            다시 불러오기
          </button>
        ) : (
          <Link
            to={continuePath}
            className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
          >
            {buttonLabel}
          </Link>
        )
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        {detail
          ? "준비하던 목표를 이어가요"
          : "어떤 시험을 준비하나요?"}
      </h1>

      <p className="mt-3 text-xs text-gray-500">
        교재와 시험일만 있으면 시작할 수 있어요
      </p>

      {isLoading ? (
        <p role="status" className="mt-6 text-sm text-gray-500">
          저장된 학습 목표를 확인하고 있어요.
        </p>
      ) : error ? (
        <p role="alert" className="mt-6 text-sm text-red-600">
          {error}
        </p>
      ) : detail ? (
        <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm font-semibold">
            {detail.exam_name} 시험 준비
          </p>

          <p className="mt-2 text-xs leading-5 text-gray-500">
            {detail.exam_date.replaceAll("-", ".")} 시험
            {" · "}목표 {detail.target_rounds}회독
            <br />
            {detail.book?.title}
          </p>

          <p className="mt-3 text-xs leading-5 text-gray-500">
            {detail.has_plan
              ? "저장된 계획으로 오늘의 학습을 시작해 주세요."
              : "목표는 저장됐어요. 남은 설정을 이어서 완료해 주세요."}
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm font-semibold">
            아직 학습 목표가 없어요
          </p>

          <p className="mt-2 text-xs text-gray-500">
            교재 목차를 올리면 하루에 무엇을 얼마나
            <br />
            공부할지 함께 정리해 드려요
          </p>
        </div>
      )}

      <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">
          계획 만들기는 이렇게
        </p>

        <p className="mt-2 text-xs leading-5 text-gray-500">
          01 시험과 교재등록
          <br />
          02 목표 회독 수와 공부 시간 설정
          <br />
          03 나에게 맞는 학습 계획 확인
        </p>
      </div>
    </MobileLayout>
  );
}