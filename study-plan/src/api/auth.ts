import { apiRequest } from "./client";

export type AuthUser = {
  id: string;
  email: string;
  onboardingCompleted: boolean;
};

export type AuthResponse = {
  user: AuthUser;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type SignupRequest = {
  email: string;
  password: string;
};

// 백엔드와 합의 후 수정할 주소
const AUTH_PATHS = {
  login: "/auth/login",
  signup: "/auth/signup",
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// 서버 응답을 프론트에서 사용하는 형태로 변환
function parseAuthResponse(data: unknown): AuthResponse {
  if (!isObject(data) || !isObject(data.user)) {
    throw new Error("인증 응답에 사용자 정보가 없어요.");
  }

  const user = data.user;

  if (
    (typeof user.id !== "string" && typeof user.id !== "number") ||
    typeof user.email !== "string" ||
    typeof user.onboardingCompleted !== "boolean"
  ) {
    throw new Error("인증 응답 형식이 예상과 달라요.");
  }

  return {
    user: {
      id: String(user.id),
      email: user.email,
      onboardingCompleted: user.onboardingCompleted,
    },
  };
}

export async function login(
  input: LoginRequest
): Promise<AuthResponse> {
  const data = await apiRequest<unknown>(AUTH_PATHS.login, {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      password: input.password,
    }),
  });

  return parseAuthResponse(data);
}

export async function signup(
  input: SignupRequest
): Promise<AuthResponse> {
  const data = await apiRequest<unknown>(AUTH_PATHS.signup, {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      password: input.password,
    }),
  });

  return parseAuthResponse(data);
}