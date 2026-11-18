import { useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import { signup } from "../api/auth";

export default function SignIn() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (password !== passwordConfirm) {
      setError("비밀번호가 일치하지 않아요.");
      return;
    }

    setIsSubmitting(true);

    try {
      await signup({
        email: email.trim(),
        password,
      });

      // 임시 명세: 회원가입 성공 시 서버가 로그인 쿠키도 설정
      navigate("/goal", { replace: true });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "회원가입에 실패했어요."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSubmitting}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <span>회원가입</span>
        </div>
      }
      bottom={
        <button
          type="submit"
          form="signup-form"
          disabled={isSubmitting}
          className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
        >
          {isSubmitting ? "가입 중..." : "가입하고 시작하기"}
        </button>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        나에게 맞는 계획의 시작
      </h1>

      <form id="signup-form" onSubmit={handleSubmit}>
        <label className="mt-6 flex flex-col gap-2 text-sm">
          이메일
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            placeholder="study@example.com"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          비밀번호
          <input
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            placeholder="비밀번호 입력"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          비밀번호 확인
          <input
            type="password"
            autoComplete="new-password"
            required
            value={passwordConfirm}
            onChange={(event) =>
              setPasswordConfirm(event.target.value)
            }
            disabled={isSubmitting}
            placeholder="비밀번호 다시 입력"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />
        </label>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}
      </form>
    </MobileLayout>
  );
}