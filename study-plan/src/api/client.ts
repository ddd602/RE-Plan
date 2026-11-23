const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
)
  .trim()
  .replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "replan_access_token";

type ApiRequestOptions = RequestInit & {
  // 로그인·회원가입에서는 false로 설정
  auth?: boolean;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  code: string | null;
  fields: Record<string, string>;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.details = details;
    this.code = null;
    this.fields = {};

    if (isObject(details) && isObject(details.error)) {
      const serverError = details.error;

      if (typeof serverError.code === "string") {
        this.code = serverError.code;
      }

      if (isObject(serverError.fields)) {
        for (const [field, value] of Object.entries(serverError.fields)) {
          if (typeof value === "string") {
            this.fields[field] = value;
          }
        }
      }
    }
  }
}

function getErrorMessage(data: unknown): string | null {
  if (!isObject(data)) return null;

  // 백엔드 공통 오류 형식
  if (
    isObject(data.error) &&
    typeof data.error.message === "string"
  ) {
    return data.error.message;
  }

  // 다른 형태의 오류 응답도 기본 처리
  if (typeof data.message === "string") {
    return data.message;
  }

  if (typeof data.detail === "string") {
    return data.detail;
  }

  return null;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("API 서버 주소가 아직 설정되지 않았어요.");
  }

  const { auth = true, ...requestOptions } = options;

  const headers = new Headers(requestOptions.headers);
  const token = auth ? getAccessToken() : null;

  headers.set("Accept", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // FormData는 브라우저가 boundary를 포함한 Content-Type을 설정
  if (requestOptions.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (
    typeof requestOptions.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/${path.replace(/^\/+/, "")}`,
      {
        ...requestOptions,
        credentials: "omit",
        headers,
      }
    );
  } catch (error) {
    if (
      requestOptions.signal?.aborted ||
      (error instanceof Error && error.name === "AbortError")
    ) {
      throw error;
    }

    throw new Error(
      "서버에 연결할 수 없어요. 서버 실행 상태와 주소를 확인해 주세요."
    );
  }

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new ApiError(
          "서버 응답 형식을 확인해 주세요.",
          response.status
        );
      }
    }
  }

  if (!response.ok) {
    const error = new ApiError(
      getErrorMessage(data) ??
        `요청을 처리하지 못했어요. (${response.status})`,
      response.status,
      data
    );

    // 보호된 API의 인증 만료·실패 시 로그인으로 이동.
    // 이전 요청이 새 로그인 토큰을 지우지 않도록 토큰도 비교.
    if (
      auth &&
      response.status === 401 &&
      getAccessToken() === token
    ) {
      clearAccessToken();

      if (window.location.pathname !== "/") {
        window.location.replace("/");
      }
    }

    throw error;
  }

  // 응답 구조 검증은 각 API 파일에서 처리
  return data as T;
}