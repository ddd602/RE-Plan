import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import BottomNav from "../components/BottomNav";
import { getStudyStatistics } from "../api/studies";
import type { StatisticsResponse } from "../api/studies";

function ProgressRow({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) {
  const progress =
    value === null ? 0 : Math.min(100, Math.max(0, value));

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="shrink-0 font-medium">
          {value === null ? "—" : `${progress}%`}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value === null ? undefined : progress}
        aria-valuetext={value === null ? "데이터 없음" : undefined}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200"
      >
        <div
          className="h-full rounded-full bg-neutral-900"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function getDday(examDate: string) {
  if (!examDate) return "시험일 미설정";

  const [year, month, day] = examDate.split("-").map(Number);
  const today = new Date();

  const difference = Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      )) /
      86400000
  );

  if (!Number.isFinite(difference)) return "시험일 미설정";
  if (difference === 0) return "D-DAY";

  return difference > 0
    ? `D-${difference}`
    : `D+${Math.abs(difference)}`;
}

export default function StudyStatus() {
  const navigate = useNavigate();

  const [data, setData] = useState<StatisticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStatistics() {
      setIsLoading(true);
      setError("");
      setData(null);

      try {
        const result = await getStudyStatistics(controller.signal);

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "학습 현황을 불러오지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadStatistics();

    return () => controller.abort();
  }, [retryCount]);

  const goal = data?.goal ?? null;
  const statistics = data?.statistics ?? null;

  function getRoundLabel(round: number) {
    if (goal?.strategy === "all") {
      return `${round}회독 · 전체 학습`;
    }

    if (round === 1) return "1회독 · 개념 학습";
    if (round === 2) return "2회독 · 문제 풀이";

    return `${round}회독 · 집중 복습`;
  }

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

          <span>학습 현황</span>
        </div>
      }
      bottom={<BottomNav />}
    >
      <h1 className="text-2xl font-bold leading-snug">
        조금씩 쌓이는 나의 진도
      </h1>

      {/* 불러오는 중 */}
      {isLoading && (
        <p role="status" className="mt-4 text-sm text-gray-500">
          학습 현황을 불러오는 중이에요.
        </p>
      )}

      {/* 조회 실패 */}
      {!isLoading && error && (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-3 h-12 w-full rounded-lg border border-gray-300"
          >
            다시 불러오기
          </button>
        </div>
      )}

      {/* 등록된 목표 없음 */}
      {!isLoading && !error && !goal && (
        <p className="mt-4 text-sm text-gray-500">
          진행 중인 학습 목표가 없어요.
        </p>
      )}

      {/* 조회에 성공하고 목표가 있을 때만 표시 */}
      {!isLoading && !error && goal && (
        <>
          {/* 현재 목표 */}
          <div className="mt-5 flex items-center justify-between gap-3 text-sm">
            <p className="min-w-0 break-words">
              {goal.examName || "시험명 미설정"} · 목표{" "}
              {goal.readingCount}회독
            </p>

            <span className="shrink-0 font-semibold">
              {getDday(goal.examDate)}
            </span>
          </div>

          {/* 전체 및 회독별 진행률 */}
          <div className="mt-5 flex flex-col gap-5">
            <ProgressRow
              label="전체 진행률"
              value={statistics?.overallProgress ?? null}
            />

            {Array.from(
              { length: goal.readingCount },
              (_, index) => (
                <ProgressRow
                  key={index + 1}
                  label={getRoundLabel(index + 1)}
                  value={statistics?.roundProgress[index] ?? null}
                />
              )
            )}
          </div>

          {/* 이번 주 완료율 */}
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              이번 주 완료율{" "}
              {statistics
                ? `${statistics.weeklyCompletionRate}%`
                : "—"}
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              {statistics
                ? `완료 ${statistics.completedDays}일 / 학습 배정 ${statistics.assignedDays}일`
                : "아직 집계된 학습 통계가 없어요."}
              <br />
              학습 불가일은 계산에서 제외해요.
            </p>
          </div>

          {/* 남은 학습량과 공부 가능 시간 */}
          <div className="mt-5 flex flex-col gap-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span>남은 학습량</span>
              <span className="font-semibold">
                {statistics
                  ? `약 ${statistics.remainingStudyHours}시간`
                  : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span>남은 공부 가능 시간</span>
              <span className="font-semibold">
                {statistics
                  ? `약 ${statistics.availableStudyHours}시간`
                  : "—"}
              </span>
            </div>
          </div>

          <p className="mt-5 text-xs leading-5 text-gray-500">
            회독별 학습량과 유형을 반영해 집계해요.
            <br />
            전체 진행률은 단순 평균과 다를 수 있어요.
          </p>
        </>
      )}
    </MobileLayout>
  );
}