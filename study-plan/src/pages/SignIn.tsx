import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileLayout from "../components/Layout";
import { signup } from "../api/auth";
import { ApiError } from "../api/client";

export default function SignIn() {
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [termsAgreed, setTermsAgreed] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(...fields: string[]) {
    setError("");
    setFieldErrors((previous) => {
      const next = { ...previous };

      for (const field of fields) {
        delete next[field];
      }

      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError("");
    setFieldErrors({});

    const validationErrors: Record<string, string> = {};

    if (!email.trim()) {
      validationErrors.email = "이메일을 입력해 주세요.";
    }

    const passwordLength = Array.from(password).length;

    if (passwordLength < 8 || passwordLength > 72) {
      validationErrors.password =
        "비밀번호는 8~72자로 입력해 주세요.";
    }

    if (password !== passwordConfirm) {
      validationErrors.password_confirm =
        "비밀번호가 일치하지 않아요.";
    }

    if (!termsAgreed) {
      validationErrors.terms_agreed =
        "필수 약관에 동의해 주세요.";
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await signup({
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
        terms_agreed: termsAgreed,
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
          : "회원가입에 실패했어요."
      );
    } finally {
      submittingRef.current = false;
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

      <form
        id="signup-form"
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
              fieldErrors.email ? "signup-email-error" : undefined
            }
            placeholder="study@example.com"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />

          {fieldErrors.email && (
            <span
              id="signup-email-error"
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
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearFieldError("password", "password_confirm");
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password
                ? "signup-password-hint signup-password-error"
                : "signup-password-hint"
            }
            placeholder="비밀번호 입력"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />

          <span
            id="signup-password-hint"
            className="text-xs text-gray-500"
          >
            8~72자로 입력해 주세요.
          </span>

          {fieldErrors.password && (
            <span
              id="signup-password-error"
              className="text-xs text-red-600"
            >
              {fieldErrors.password}
            </span>
          )}
        </label>

        <label className="mt-4 flex flex-col gap-2 text-sm">
          비밀번호 확인
          <input
            name="password_confirm"
            type="password"
            autoComplete="new-password"
            required
            value={passwordConfirm}
            onChange={(event) => {
              setPasswordConfirm(event.target.value);
              clearFieldError("password_confirm");
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.password_confirm)}
            aria-describedby={
              fieldErrors.password_confirm
                ? "signup-password-confirm-error"
                : undefined
            }
            placeholder="비밀번호 다시 입력"
            className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
          />

          {fieldErrors.password_confirm && (
            <span
              id="signup-password-confirm-error"
              className="text-xs text-red-600"
            >
              {fieldErrors.password_confirm}
            </span>
          )}
        </label>

        <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              name="terms_agreed"
              type="checkbox"
              required
              checked={termsAgreed}
              onChange={(event) => {
                setTermsAgreed(event.target.checked);
                clearFieldError("terms_agreed");
              }}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.terms_agreed)}
              aria-describedby={
                fieldErrors.terms_agreed
                  ? "signup-terms-error"
                  : undefined
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900"
            />

            <span>필수 약관에 동의해요.</span>
          </label>

          {fieldErrors.terms_agreed && (
            <p
              id="signup-terms-error"
              className="mt-2 text-xs text-red-600"
            >
              {fieldErrors.terms_agreed}
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}
      </form>
    </MobileLayout>
  );
}