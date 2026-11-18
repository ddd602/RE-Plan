import MobileLayout from "../components/Layout";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";

export default function SetGoal() {
    const navigate = useNavigate();
    const { goal, setGoal } = usePlanContext();
    return (
        <MobileLayout
            title={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label="이전 페이지로 돌아가기"
                        className="flex h-9 w-9 items-center justify-center">
                        <ChevronLeft size={20} />
                    </button>
                    <span>학습 목표 등록</span>
                </div>
            }
            bottom={
                <Link
                    to="/contents"
                    className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
                >
                    목차 등록하기
                </Link>
            }
        >
            <h1 className="text-2xl leading-snug font-bold">
                도착할 목표를 알려주세요
            </h1>


            <label className="mt-6 flex flex-col gap-2 text-sm">
                시험명
                <input
                    value={goal.examName}
                    onChange={(e) =>
                        setGoal((prev) => ({ ...prev, examName: e.target.value }))}
                    placeholder="SQLD"
                    className="h-12 rounded-lg border border-gray-300 px-3"
                />
            </label>

            <label className="mt-4 flex flex-col gap-2 text-sm">
                시험날짜
                <input
                    // 시험 날짜
                    value={goal.examDate}
                    onChange={(e) =>
                        setGoal((prev) => ({ ...prev, examDate: e.target.value }))
                    }
                    type="date"
                    className="h-12 rounded-lg border border-gray-300 px-3"
                />
            </label>

            <label className="mt-4 flex flex-col gap-2 text-sm">
                학습 시작일
                <input
                    // 학습 시작일
                    value={goal.startDate}
                    onChange={(e) =>
                        setGoal((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    type="date"
                    className="h-12 rounded-lg border border-gray-300 px-3"
                />
            </label>

            <label className="mt-6 flex flex-col gap-2 text-sm">
                교재명
                <input
                    // 교재명
                    value={goal.bookTitle}
                    onChange={(e) =>
                        setGoal((prev) => ({ ...prev, bookTitle: e.target.value }))
                    }
                    placeholder="SQLD자격증 대비 문제집"
                    className="h-12 rounded-lg border border-gray-300 px-3"
                />
            </label>

            <label className="mt-6 flex flex-col gap-2 text-sm">
                교재 마지막 페이지
                <input
                    // 교재 마지막 페이지
                    type="number"
                    min={1}
                    value={goal.lastPage ?? ""}
                    onChange={(e) =>
                        setGoal((prev) => ({
                            ...prev,
                            lastPage: e.target.value === "" ? null : Number(e.target.value),
                        }))
                    }
                    placeholder="300 페이지"
                    className="h-12 rounded-lg border border-gray-300 px-3"
                />
            </label>

            <p className="mt-3 text-xs text-gray-500">
                학습 시작일 이후의 시험날짜를 선택해 주세요.
            </p>
        </MobileLayout>
    );
}