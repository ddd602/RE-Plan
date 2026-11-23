import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";

export default function StudyTime() {
  const navigate = useNavigate();
  const { schedule, setSchedule } = usePlanContext();

  function changeHours(day: string, hours: number) {
    setSchedule((previous) =>
      previous.map((item) =>
        item.day === day ? { ...item, hours } : item
      )
    );
  }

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
            <ChevronLeft size={18} strokeWidth={1.7} />
          </button>

          <span>요일별 공부 시간</span>
        </div>
      }
      bottom={
        <Link to="/schedule" className="weekly-next">
          <span>날짜별 개인 일정 설정</span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      }
    >
      <section className="weekly-page">
        <OnboardingProgress step={4} label="기본 시간" />

        <h1 className="weekly-title">
          일주일의 공부 시간을 정해요
        </h1>

        <p className="weekly-description">
          평소 가능한 시간을 기준으로 설정해 주세요.
        </p>

        <div className="weekly-list">
          {schedule.map((item) => (
            <label key={item.day} className="weekly-row">
              <span className="weekly-day">{item.day}</span>

              <span className="weekly-right">
                <span className="weekly-badge">
                  <Clock3
                    size={14}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span>
                    {item.hours === 0
                      ? "0시간 · 불가"
                      : `${item.hours}시간`}
                  </span>
                </span>

                <ChevronRight
                  size={18}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </span>

              <select
                aria-label={`${item.day} 공부 시간`}
                value={item.hours}
                onChange={(event) =>
                  changeHours(item.day, Number(event.target.value))
                }
                className="weekly-select"
              >
                {Array.from({ length: 25 }, (_, hours) => (
                  <option key={hours} value={hours}>
                    {hours === 0
                      ? "0시간 · 불가"
                      : `${hours}시간`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <p className="weekly-note">
          0시간인 날에는 학습을 배정하지 않아요.
        </p>
      </section>
    </MobileLayout>
  );
}