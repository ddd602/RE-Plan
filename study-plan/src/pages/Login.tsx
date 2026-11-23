import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import { login } from "../api/auth";
import { ApiError } from "../api/client";

export default function Login() {
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(field: string) {
    setError("");
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      const result = await login({
        email: email.trim(),
        password,
      });

      navigate(result.has_goal ? "/today" : "/goal", {
        replace: true,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields);
      }

      setError(
        error instanceof Error
          ? error.message
          : "로그인에 실패했어요."
      );
    } finally {
      submittingRef.current = false;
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
            aria-disabled={isSubmitting}
            onClick={(event) => {
              if (submittingRef.current) {
                event.preventDefault();
              }
            }}
            className={`flex h-12 w-full items-center justify-center rounded-lg border border-gray-300 ${
              isSubmitting ? "opacity-40" : ""
            }`}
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

      <form
        id="login-form"
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <label className="mt-6 flex flex-col gap-2 text-sm">
          이메일
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError("email");
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "login-email-error" : undefined
            }
            placeholder="study@example.com"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />

          {fieldErrors.email && (
            <span
              id="login-email-error"
              className="text-xs text-red-600"
            >
              {fieldErrors.email}
            </span>
          )}
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          비밀번호
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearFieldError("password");
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "login-password-error" : undefined
            }
            placeholder="비밀번호 입력"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />

          {fieldErrors.password && (
            <span
              id="login-password-error"
              className="text-xs text-red-600"
            >
              {fieldErrors.password}
            </span>
          )}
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