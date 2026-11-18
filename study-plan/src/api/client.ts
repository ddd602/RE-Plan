const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function getErrorMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }

  if ("message" in data && typeof data.message === "string") {
    return data.message;
  }

  if ("detail" in data && typeof data.detail === "string") {
    return data.detail;
  }

  return null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("API 서버 주소가 아직 설정되지 않았어요.");
  }

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  // 사진 업로드(FormData)는 브라우저가 Content-Type을 설정
  if (
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/${path.replace(/^\/+/, "")}`,
      {
        ...options,
        // 임시: 쿠키 인증 방식
        credentials: "include",
        headers,
      }
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    throw new Error("서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.");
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
    throw new ApiError(
      getErrorMessage(data) ??
        `요청을 처리하지 못했어요. (${response.status})`,
      response.status,
      data
    );
  }

  // 실제 응답 구조 검증은 각 API 파일에서 처리
  return data as T;
}