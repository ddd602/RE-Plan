import { apiRequest, ApiError } from "./client";
import type { Chapter, Photo } from "../contexts/PlanContext";
import type { components } from "./schema";

type ChapterInput = components["schemas"]["ChapterIn"];
type ChapterRead = components["schemas"]["ChapterRead"];
type ChapterList = components["schemas"]["ChapterList"];
type ChapterSaved = components["schemas"]["ChapterSaved"];
type TocAnalysis = components["schemas"]["TocAnalysis"];
type ChapterCreate = components["schemas"]["ChapterCreate"];
type ChapterPatch = components["schemas"]["ChapterPatch"];

export type ChapterWarning = components["schemas"]["WarningItem"];

export type AnalysisResult = {
  success: boolean;
  chapters: Chapter[];
  message: string;
  failedPhotoNumbers: number[];
};

const categoryToServer = {
  개념: "CONCEPT",
  문제: "PROBLEM",
  "개념·문제": "MIXED",
} as const;

const categoryFromServer = {
  CONCEPT: "개념",
  PROBLEM: "문제",
  MIXED: "개념·문제",
} as const;

const difficultyToServer = {
  쉬움: "EASY",
  보통: "NORMAL",
  어려움: "HARD",
} as const;

const difficultyFromServer = {
  EASY: "쉬움",
  NORMAL: "보통",
  HARD: "어려움",
} as const;

function validateBookId(bookId: number) {
  if (!Number.isSafeInteger(bookId) || bookId <= 0) {
    throw new Error("교재 정보가 없어요. 학습 목표를 먼저 불러와 주세요.");
  }
}

// 서버 단원 목록 → 기존 화면에서 사용하는 형태.
// 분석 결과에 ID가 없으면, 다른 ID와 겹치지 않는 임시 ID를 부여.
export function toUiChapters(
  items: Array<ChapterInput | ChapterRead>
): Chapter[] {
  const usedIds = new Set<number>();

  for (const item of items) {
    if (item.id != null) {
      if (usedIds.has(item.id)) {
        throw new Error("단원 응답의 ID가 중복되어 있어요.");
      }
      usedIds.add(item.id);
    }
  }

  let temporaryId = -1;

  return items.map((item) => {
    let id = item.id;

    if (id == null) {
      while (usedIds.has(temporaryId)) {
        temporaryId -= 1;
      }

      id = temporaryId;
      usedIds.add(id);
      temporaryId -= 1;
    }

    return {
      id,
      parentId: item.parent_id ?? null,
      order: item.order,
      title: item.title,
      startPage: item.start_page,
      endPage: item.end_page,
      category: categoryFromServer[item.study_type],
      difficulty: difficultyFromServer[item.difficulty],
      estimatedHours: item.estimated_minutes / 60,
      valueSource: item.value_source ?? "AI",
    };
  });
}

function toServerChapter(
  chapter: Chapter,
  fallbackOrder: number
): ChapterInput {
  const category =
    categoryToServer[
      chapter.category as keyof typeof categoryToServer
    ];

  const difficulty =
    difficultyToServer[
      chapter.difficulty as keyof typeof difficultyToServer
    ];

  if (!category || !difficulty) {
    throw new Error("학습 유형과 난이도를 목록에서 선택해 주세요.");
  }

  if (
    !chapter.title.trim() ||
    Array.from(chapter.title.trim()).length > 200
  ) {
    throw new Error("단원명은 1~200자로 입력해 주세요.");
  }

  if (
    !Number.isInteger(chapter.startPage) ||
    !Number.isInteger(chapter.endPage) ||
    chapter.startPage < 1 ||
    chapter.endPage < chapter.startPage
  ) {
    throw new Error("단원의 시작·끝 페이지를 확인해 주세요.");
  }

  const estimatedMinutes = Math.round(chapter.estimatedHours * 60);

  if (
    !Number.isFinite(chapter.estimatedHours) ||
    chapter.estimatedHours < 0 ||
    !Number.isSafeInteger(estimatedMinutes)
  ) {
    throw new Error("예상 공부 시간을 올바르게 입력해 주세요.");
  }

  return {
    id: chapter.id,
    parent_id: chapter.parentId ?? null,
    order: chapter.order ?? fallbackOrder,
    title: chapter.title.trim(),
    start_page: chapter.startPage,
    end_page: chapter.endPage,
    study_type: category,
    difficulty,
    estimated_minutes: estimatedMinutes,
    value_source: chapter.valueSource ?? "USER",
  };
}

export async function analyzeChapterPhotos(
  bookId: number,
  photos: Photo[]
): Promise<AnalysisResult> {
  validateBookId(bookId);

  if (photos.length < 1 || photos.length > 10) {
    throw new Error("목차 사진은 1~10장 선택해 주세요.");
  }

  const formData = new FormData();

  for (const photo of photos) {
    formData.append("images", photo.file, photo.file.name);
  }

  let data: TocAnalysis;

  try {
    data = await apiRequest<TocAnalysis>(
      `/books/${bookId}/toc/analyze`,
      {
        method: "POST",
        body: formData,
      }
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.code === "TOC_ANALYSIS_FAILED"
    ) {
      return {
        success: false,
        chapters: [],
        message: error.message,
        failedPhotoNumbers: [],
      };
    }

    throw error;
  }

  const chapters = toUiChapters(data.chapters);
  const failedPhotoNumbers = data.failed_images ?? [];

  const hasFailure =
    failedPhotoNumbers.length > 0 ||
    Boolean(data.failure_type) ||
    chapters.length === 0;

  return {
    success: !hasFailure,
    chapters,
    failedPhotoNumbers,
    message: hasFailure
      ? chapters.length > 0
        ? "일부 사진의 분석을 완료하지 못했어요. 인식된 단원은 확인 화면에서 수정할 수 있어요."
        : "사진에서 목차를 읽지 못했어요. 사진을 다시 선택하거나 직접 입력해 주세요."
      : "",
  };
}

// 계획 생성 전: 단원 목록 전체 확정
export async function saveBookChapters(
  bookId: number,
  chapters: Chapter[]
) {
  validateBookId(bookId);

  if (chapters.length === 0) {
    throw new Error("단원을 하나 이상 추가해 주세요.");
  }

  const payload: components["schemas"]["ChaptersSave"] = {
    chapters: chapters.map((chapter, index) =>
      toServerChapter(chapter, index + 1)
    ),
  };

  const result = await apiRequest<ChapterList>(
    `/books/${bookId}/chapters`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );

  return {
    chapters: toUiChapters(result.chapters),
    warnings: result.warnings ?? [],
  };
}

// 계획 생성 후: 새 단원 개별 추가
export async function addBookChapter(
  bookId: number,
  chapter: Chapter
) {
  validateBookId(bookId);

  const input = toServerChapter(chapter, 1);

  const payload: ChapterCreate = {
    parent_id: input.parent_id,
    order: input.order,
    title: input.title,
    start_page: input.start_page,
    end_page: input.end_page,
    study_type: input.study_type,
    difficulty: input.difficulty,
    estimated_minutes: input.estimated_minutes,
  };

  const result = await apiRequest<ChapterSaved>(
    `/books/${bookId}/chapters`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );

  return {
    chapter: toUiChapters([result.chapter])[0],
    warnings: result.warnings ?? [],
    planChange: result.plan_change,
  };
}

// 계획 생성 후: 기존 ID를 유지하며 수정
export async function updateBookChapter(chapter: Chapter) {
  if (!Number.isSafeInteger(chapter.id) || chapter.id <= 0) {
    throw new Error("저장된 단원 ID가 없어요.");
  }

  const input = toServerChapter(chapter, 1);

  const payload: ChapterPatch = {
    title: input.title,
    start_page: input.start_page,
    end_page: input.end_page,
    study_type: input.study_type,
    difficulty: input.difficulty,
    estimated_minutes: input.estimated_minutes,
  };

  const result = await apiRequest<ChapterSaved>(
    `/chapters/${chapter.id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );

  return {
    chapter: toUiChapters([result.chapter])[0],
    warnings: result.warnings ?? [],
    planChange: result.plan_change,
  };
}