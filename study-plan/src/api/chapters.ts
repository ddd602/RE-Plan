// src/api/chapters.ts
import { apiRequest, ApiError } from "./client";
import type { Chapter, Photo } from "../contexts/PlanContext";

export type AnalysisResult =
  | {
      success: true;
      chapters: Chapter[];
    }
  | {
      success: false;
      message: string;
      failedPhotoNumbers: number[];
    };

// 백엔드와 합의 후 수정
const ANALYZE_PATH = "/chapters/analyze";

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChapter(value: unknown): value is Chapter {
  if (!isObject(value)) return false;

  return (
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    typeof value.title === "string" &&
    value.title.trim().length > 0 &&
    typeof value.startPage === "number" &&
    Number.isInteger(value.startPage) &&
    value.startPage >= 1 &&
    typeof value.endPage === "number" &&
    Number.isInteger(value.endPage) &&
    value.endPage >= value.startPage &&
    typeof value.category === "string" &&
    typeof value.difficulty === "string" &&
    typeof value.estimatedHours === "number" &&
    Number.isFinite(value.estimatedHours) &&
    value.estimatedHours > 0
  );
}

function parseAnalysisResult(
  data: unknown,
  photoCount: number
): AnalysisResult {
  if (!isObject(data)) {
    throw new Error("목차 분석 응답 형식이 예상과 달라요.");
  }

  if (data.success === false) {
    const numbers = data.failedPhotoNumbers ?? [];

    if (
      typeof data.message !== "string" ||
      !Array.isArray(numbers) ||
      !numbers.every(
        (value: unknown) =>
          typeof value === "number" &&
          Number.isInteger(value) &&
          value >= 1 &&
          value <= photoCount
      )
    ) {
      throw new Error("목차 분석 오류 응답 형식을 확인해 주세요.");
    }

    return {
      success: false,
      message: data.message,
      failedPhotoNumbers: numbers as number[],
    };
  }

  if (
    data.success === true &&
    Array.isArray(data.chapters) &&
    data.chapters.every(isChapter)
  ) {
    const chapters: Chapter[] = data.chapters;

    if (chapters.length === 0) {
      return {
        success: false,
        message: "사진에서 단원을 찾지 못했어요. 목차가 잘 보이는지 확인해 주세요.",
        failedPhotoNumbers: [],
      };
    }

    if (
      new Set(chapters.map((chapter) => chapter.id)).size !==
      chapters.length
    ) {
      throw new Error("분석 결과의 단원 ID가 중복되어 있어요.");
    }

    return {
      success: true,
      chapters,
    };
  }

  throw new Error("목차 분석 응답 형식이 예상과 달라요.");
}

export async function analyzeChapterPhotos(
  photos: Photo[]
): Promise<AnalysisResult> {
  if (photos.length === 0) {
    throw new Error("분석할 사진을 먼저 선택해 주세요.");
  }

  const formData = new FormData();

  // 사용자가 정렬한 순서대로 전송
  photos.forEach((photo) => {
    formData.append("photos", photo.file, photo.file.name);
  });

  formData.append(
    "photoIds",
    JSON.stringify(photos.map((photo) => photo.id))
  );

  let data: unknown;

  try {
    data = await apiRequest<unknown>(ANALYZE_PATH, {
      method: "POST",
      body: formData,
    });
  } catch (error) {
    // 임시 명세: 인식 실패는 HTTP 422로 반환할 수도 있음
    if (
      error instanceof ApiError &&
      error.status === 422 &&
      isObject(error.details) &&
      error.details.success === false
    ) {
      return parseAnalysisResult(error.details, photos.length);
    }

    throw error;
  }

  return parseAnalysisResult(data, photos.length);
}