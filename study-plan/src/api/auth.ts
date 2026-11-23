import { apiRequest, setAccessToken } from "./client";

export type AuthResponse = {
  access_token: string;
  token_type: "bearer";
  has_goal: boolean;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type SignupRequest = {
  email: string;
  password: string;
  password_confirm: string;
  terms_agreed: boolean;
};

const AUTH_PATHS = {
  login: "/auth/login",
  signup: "/auth/signup",
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseAuthResponse(data: unknown): AuthResponse {
  if (
    !isObject(data) ||
    typeof data.access_token !== "string" ||
    data.access_token.trim() === "" ||
    data.token_type !== "bearer" ||
    typeof data.has_goal !== "boolean"
  ) {
    throw new Error("인증 응답 형식이 예상과 달라요.");
  }

  return {
    access_token: data.access_token,
    token_type: data.token_type,
    has_goal: data.has_goal,
  };
}

export async function login(
  input: LoginRequest
): Promise<AuthResponse> {
  const data = await apiRequest<unknown>(AUTH_PATHS.login, {
    method: "POST",
    auth: false,
    body: JSON.stringify({
      email: input.email.trim(),
      password: input.password,
    }),
  });

  const result = parseAuthResponse(data);

  setAccessToken(result.access_token);

  return result;
}

export async function signup(
  input: SignupRequest
): Promise<AuthResponse> {
  const data = await apiRequest<unknown>(AUTH_PATHS.signup, {
    method: "POST",
    auth: false,
    body: JSON.stringify({
      email: input.email.trim(),
      password: input.password,
      password_confirm: input.password_confirm,
      terms_agreed: input.terms_agreed,
    }),
  });

  const result = parseAuthResponse(data);

  // 회원가입 응답에도 토큰이 있으므로 바로 로그인 상태로 저장
  setAccessToken(result.access_token);

  return result;
}