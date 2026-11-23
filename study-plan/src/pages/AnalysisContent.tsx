import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronLeft } from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import type { Chapter } from "../contexts/PlanContext";
import { ApiError } from "../api/client";

import {
  addBookChapter,
  saveBookChapters,
  toUiChapters,
  updateBookChapter,
} from "../api/chapters";

import {
  getBookChapters,
  getGoalDetail,
} from "../api/dashboard";

const emptyForm = {
  title: "",
  startPage: "",
  endPage: "",
  category: "개념",
  difficulty: "보통",
  estimatedHours: "",
};

const inputClass =
  "h-12 w-full rounded-lg border border-gray-300 px-3 text-base";

// 상위·하위 단원의 페이지가 겹쳐도 중복 합산하지 않음
function countUniquePages(chapters: Chapter[]) {
  const ranges = chapters
    .map((chapter) => [chapter.startPage, chapter.endPage] as const)
    .sort((a, b) => a[0] - b[0]);

  let total = 0;
  let lastEnd = 0;

  for (const [start, end] of ranges) {
    const uncoveredStart = Math.max(start, lastEnd + 1);

    if (end >= uncoveredStart) {
      total += end - uncoveredStart + 1;
    }

    lastEnd = Math.max(lastEnd, end);
  }

  return total;
}

export default function AnalysisContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    goal,
    goalId,
    bookId,
    chapters,
    setChapters,
    setPlan,
    setPlanRevision,
  } = usePlanContext();

  const routeState = location.state as {
    openAddForm?: boolean;
  } | null;

  const savingRef = useRef(false);

  const [isFormOpen, setIsFormOpen] = useState(
    routeState?.openAddForm === true
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [hasPlan, setHasPlan] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [checkError, setCheckError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] =
    useState<Record<string, string>>({});
  const [notices, setNotices] = useState<string[]>([]);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [planConflict, setPlanConflict] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkPlan() {
      setIsChecking(true);
      setCheckError("");

      try {
        if (goalId === null || bookId === null) {
          throw new Error(
            "目標と教科書の情報がありません。"
          );
        }

        const detail = await getGoalDetail(
          goalId,
          controller.signal
        );

        if (detail.book?.id !== bookId) {
          throw new Error("목표와 교재 정보가 일치하지 않아요.");
        }

        // 이미 계획이 있으면 분석 초안이 아닌 실제 저장된 단원 사용
        const saved = detail.has_plan
          ? await getBookChapters(bookId, controller.signal)
          : null;

        if (controller.signal.aborted) return;

        setHasPlan(detail.has_plan);

        if (saved) {
          setChapters(toUiChapters(saved.chapters));
          setNotices(
            (saved.warnings ?? []).map((warning) => warning.message)
          );
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setCheckError(
            goalId === null || bookId === null
              ? "목표·교재 정보가 없어요. 학습 목표를 먼저 불러와 주세요."
              : error instanceof Error
                ? error.message
                : "저장된 계획을 확인하지 못했어요."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsChecking(false);
        }
      }
    }

    void checkPlan();

    return () => controller.abort();
  }, [goalId, bookId, retryCount, setChapters]);

  const blocked =
    isChecking || Boolean(checkError) || isSaving || planConflict;

  function clearErrors() {
    setError("");
    setFieldErrors({});
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    clearErrors();
    setIsFormOpen(true);
  }

  function openEditForm(chapter: Chapter) {
    setEditingId(chapter.id);
    setForm({
      title: chapter.title,
      startPage: String(chapter.startPage),
      endPage: String(chapter.endPage),
      category: chapter.category,
      difficulty: chapter.difficulty,
      estimatedHours: String(chapter.estimatedHours),
    });
    clearErrors();
    setIsFormOpen(true);
  }

  function updateField(
    key: keyof typeof emptyForm,
    value: string
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
    clearErrors();
  }

  function handleError(error: unknown) {
    if (error instanceof ApiError) {
      setFieldErrors(error.fields);

      if (error.code === "PLAN_EXISTS") {
        setPlanConflict(true);
      }
    }

    setError(
      error instanceof Error
        ? error.message
        : "단원을 저장하지 못했어요."
    );
  }

  async function saveChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (blocked || savingRef.current || bookId === null) return;

    clearErrors();

    const startPage = Number(form.startPage);
    const endPage = Number(form.endPage);
    const hours = Number(form.estimatedHours);

    if (
      !form.title.trim() ||
      Array.from(form.title.trim()).length > 200
    ) {
      setError("단원명은 1~200자로 입력해 주세요.");
      return;
    }

    if (
      !Number.isInteger(startPage) ||
      !Number.isInteger(endPage) ||
      startPage < 1 ||
      endPage < startPage
    ) {
      setError("시작 페이지와 끝 페이지를 확인해 주세요.");
      return;
    }

    if (goal.lastPage !== null && endPage > goal.lastPage) {
      setError(`끝 페이지는 교재 마지막 ${goal.lastPage}페이지 이하여야 해요.`);
      return;
    }

    if (
      form.estimatedHours.trim() === "" ||
      !Number.isFinite(hours) ||
      hours < 0
    ) {
      setError("예상 시간은 0 이상의 숫자로 입력해 주세요.");
      return;
    }

    const original = chapters.find(
      (chapter) => chapter.id === editingId
    );

    const nextTemporaryId =
      Math.min(0, ...chapters.map((chapter) => chapter.id)) - 1;

    const nextOrder =
      Math.max(
        0,
        ...chapters
          .filter((chapter) => chapter.parentId == null)
          .map((chapter, index) => chapter.order ?? index + 1)
      ) + 1;

    const chapter: Chapter = {
      ...original,
      id: editingId ?? nextTemporaryId,
      parentId: original?.parentId ?? null,
      order: original?.order ?? nextOrder,
      title: form.title.trim(),
      startPage,
      endPage,
      category: form.category,
      difficulty: form.difficulty,
      // 전송되는 분 단위 정수와 화면 값을 일치시킴
      estimatedHours: Math.round(hours * 60) / 60,
      valueSource: "USER",
    };

    savingRef.current = true;
    setIsSaving(true);

    try {
      if (hasPlan) {
        const result =
          editingId === null
            ? await addBookChapter(bookId, chapter)
            : await updateBookChapter(chapter);

        setChapters((previous) =>
          editingId === null
            ? [...previous, result.chapter]
            : previous.map((item) =>
                item.id === editingId ? result.chapter : item
              )
        );

        setNotices([
          "단원을 저장했어요.",
          ...(result.planChange ? ["학습 계획이 조정됐어요."] : []),
          ...result.warnings.map((warning) => warning.message),
        ]);

        setPlan(null);
        setPlanRevision((revision) => revision + 1);
      } else {
        // 초안 편집: 하단 확인 버튼에서 서버에 전체 저장
        setChapters((previous) =>
          editingId === null
            ? [...previous, chapter]
            : previous.map((item) =>
                item.id === editingId ? chapter : item
              )
        );

        setIsConfirmed(false);
        setNotices([]);
      }

      setEditingId(null);
      setIsFormOpen(false);
    } catch (error) {
      handleError(error);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  async function confirmChapters() {
    if (blocked || savingRef.current || bookId === null) return;

    if (hasPlan) {
      navigate("/mygoal");
      return;
    }

    if (isConfirmed) {
      navigate("/strategy");
      return;
    }

    clearErrors();
    savingRef.current = true;
    setIsSaving(true);

    try {
      const result = await saveBookChapters(bookId, chapters);

      // 서버가 새로 발급한 실제 ID로 교체
      setChapters(result.chapters);
      setPlan(null);
      setPlanRevision((revision) => revision + 1);
      setIsConfirmed(true);

      if (result.warnings.length > 0) {
        setNotices([
          "목차는 저장됐어요. 아래 안내를 확인해 주세요.",
          ...result.warnings.map((warning) => warning.message),
        ]);
      } else {
        navigate("/strategy");
      }
    } catch (error) {
      handleError(error);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span>{hasPlan ? "교재 · 단원 정보" : "목차 분석 확인"}</span>
        </div>
      }
      bottom={
        <button
          type={isFormOpen ? "submit" : "button"}
          form={isFormOpen ? "chapter-form" : undefined}
          onClick={isFormOpen ? undefined : confirmChapters}
          disabled={
            blocked ||
            (!isFormOpen && !hasPlan && chapters.length === 0)
          }
          className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
        >
          {isSaving
            ? "저장 중..."
            : isFormOpen
              ? hasPlan ? "단원 저장" : "단원 목록에 반영"
              : hasPlan
                ? "내 목표로 돌아가기"
                : "확인하고 학습 조건 설정"}
        </button>
      }
    >
      {!hasPlan && (
        <OnboardingProgress step={2} label="분석 결과" />
      )}

      <h1 className="text-2xl font-bold leading-snug">
        {isFormOpen
          ? editingId !== null
            ? "단원 정보를 수정해 주세요"
            : "단원을 직접 입력해 주세요"
          : hasPlan
            ? "교재의 단원을 확인해 주세요"
            : "분석 결과를 확인해 주세요"}
      </h1>

      {isChecking && (
        <p role="status" className="mt-4 text-sm text-gray-500">
          저장된 계획을 확인하고 있어요.
        </p>
      )}

      {checkError && (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-600">
            {checkError}
          </p>

          {goalId === null || bookId === null ? (
            <Link to="/goal" className="mt-3 block text-sm underline">
              학습 목표 불러오기
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-3 h-12 w-full rounded-lg border border-gray-300"
            >
              다시 불러오기
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {Object.entries(fieldErrors).map(([field, message]) => (
        <p key={field} className="mt-2 text-xs text-red-600">
          {message}
        </p>
      ))}

      {planConflict && (
        <Link to="/goal" className="mt-3 block text-sm underline">
          이미 생성된 계획을 다시 불러오기
        </Link>
      )}

      {notices.length > 0 && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          {notices.map((message, index) => (
            <p key={index} className="text-xs leading-5 text-gray-500">
              {message}
            </p>
          ))}
        </div>
      )}

      {!isChecking && !checkError && (
        isFormOpen ? (
          <form
            id="chapter-form"
            onSubmit={saveChapter}
            className="mt-5"
          >
            <fieldset
              disabled={blocked}
              className="flex flex-col gap-4 disabled:opacity-60"
            >
              <label className="flex flex-col gap-2 text-sm">
                단원명
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  placeholder="단원명 입력"
                  className={inputClass}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex min-w-0 flex-col gap-2 text-sm">
                  시작 페이지
                  <input
                    required
                    type="number"
                    min={1}
                    max={goal.lastPage ?? undefined}
                    step={1}
                    value={form.startPage}
                    onChange={(event) =>
                      updateField("startPage", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>

                <label className="flex min-w-0 flex-col gap-2 text-sm">
                  끝 페이지
                  <input
                    required
                    type="number"
                    min={1}
                    max={goal.lastPage ?? undefined}
                    step={1}
                    value={form.endPage}
                    onChange={(event) =>
                      updateField("endPage", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-2 text-sm">
                학습 유형
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="개념">개념</option>
                  <option value="문제">문제</option>
                  <option value="개념·문제">개념·문제</option>
                </select>
              </label>

              <label className="flex flex-col gap-2 text-sm">
                난이도
                <select
                  value={form.difficulty}
                  onChange={(event) =>
                    updateField("difficulty", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="쉬움">쉬움</option>
                  <option value="보통">보통</option>
                  <option value="어려움">어려움</option>
                </select>
              </label>

              <label className="flex flex-col gap-2 text-sm">
                예상 공부 시간
                <div className="flex h-12 items-center gap-2 rounded-lg border border-gray-300 px-3">
                  <input
                    required
                    type="number"
                    min={0}
                    step="any"
                    value={form.estimatedHours}
                    onChange={(event) =>
                      updateField("estimatedHours", event.target.value)
                    }
                    className="min-w-0 flex-1 bg-transparent text-base"
                  />
                  <span className="text-gray-500">시간</span>
                </div>
              </label>

              <p className="text-xs leading-5 text-gray-500">
                예상 시간은 분 단위로 반올림해 저장해요.
              </p>

              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  clearErrors();
                }}
                className="h-12 w-full rounded-lg border border-gray-300 text-sm"
              >
                취소
              </button>
            </fieldset>
          </form>
        ) : (
          <>
            <p className="mt-3 text-xs text-gray-500">
              {chapters.length}개 단원 · {countUniquePages(chapters)}페이지
              {" · "}단원별 수정 가능
            </p>

            <div className="mt-5 flex flex-col gap-3">
              {chapters.length === 0 && (
                <p className="text-sm text-gray-500">
                  등록된 단원이 없어요. 분석 결과를 받거나 직접 추가해 주세요.
                </p>
              )}

              {chapters.map((chapter, index) => (
                <div
                  key={chapter.id}
                  className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="min-w-0 text-sm font-semibold">
                      {String(index + 1).padStart(2, "0")}{" "}
                      {chapter.title}
                    </h2>

                    <button
                      type="button"
                      onClick={() => openEditForm(chapter)}
                      disabled={blocked}
                      className="h-11 shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-sm disabled:opacity-40"
                    >
                      수정
                    </button>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-gray-500">
                    {chapter.startPage}–{chapter.endPage}p
                    {" · "}{chapter.category}
                    {" · "}{chapter.difficulty}
                    {" · "}약 {Number(chapter.estimatedHours.toFixed(2))}시간
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={openAddForm}
              disabled={blocked}
              className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm disabled:opacity-40"
            >
              + 단원 직접 추가
            </button>

            <p className="mt-4 text-xs leading-5 text-gray-500">
              {hasPlan
                ? "단원을 수정하면 필요한 경우 남은 학습 계획이 다시 조정돼요."
                : "단원 목록을 확인한 뒤 아래 버튼을 눌러 서버에 저장해 주세요."}
            </p>
          </>
        )
      )}
    </MobileLayout>
  );
}