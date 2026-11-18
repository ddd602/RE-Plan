import MobileLayout from "../components/Layout";
import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function SignIn() {
    const navigate = useNavigate()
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
                    <span>내 첫 학습 목표</span>
                </div>
            }
            bottom={
                <Link
            to="/setgoal"
            className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
          >
                새 학습 목표 만들기
          </Link>
            }
        >
            <h1 className="text-2xl leading-snug font-bold">
                어떤 시험을 준비하나요?
            </h1>

            <p className="mt-3 text-xs text-gray-500">
                교재와 시험일만 있으면 시작할 수 있어요
            </p>


            <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-semibold">아직 학습 목표가 없어요</p>
                <p className="mt-2 text-xs text-gray-500">
                    교재 목차를 올리면 하루에 무엇을 얼마나 <br />공부할지 함께 정리해 드려요
                </p>
            </div>

            <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-semibold">계획 만들기는 이렇게</p>
                <p className="mt-2 text-xs text-gray-500">
                    01 시험과 교재등록<br/>
                    02 목표 회독 수와 공부 시간 설정<br/>
                    03 나에게 맞는 학습 계획 확인
                </p>
            </div>


        </MobileLayout>
    );
}