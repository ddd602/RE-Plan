import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import { login } from "../api/auth";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      const { user } = await login({
        email: email.trim(),
        password,
      });

      navigate(
        user.onboardingCompleted ? "/today" : "/goal",
        { replace: true }
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "로그인에 실패했어요."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <MobileLayout
      title="로그인"
      bottom={
        <div className="flex flex-col gap-3">
          <button
            type="submit"
            form="login-form"
            disabled={isSubmitting}
            className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
          >
            {isSubmitting ? "로그인 중..." : "로그인"}
          </button>

          <Link
            to="/signup"
            className="flex h-12 w-full items-center justify-center rounded-lg border border-gray-300"
          >
            이메일로 회원가입
          </Link>
        </div>
      }
    >
      <h1 className="text-2xl font-bold leading-snug">
        다시 계획하고,
        <br />
        계속 나아가요.
      </h1>

      <p className="mt-3 text-xs text-gray-500">
        내 생활과 진도에 맞춰 바뀌는 학습 계획
      </p>

      <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">RE:PLAN</p>
        <p className="mt-2 text-xs text-gray-500">
          계획이 밀려도, 목표는 밀리지 않도록.
        </p>
      </div>

      <form id="login-form" onSubmit={handleSubmit}>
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            placeholder="비밀번호 입력"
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