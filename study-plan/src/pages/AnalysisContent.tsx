import { useState } from "react";
import OnboardingProgress from "../components/OnboardingProgress";
import type { FormEvent } from "react";
import MobileLayout from "../components/Layout";
import { ChevronLeft } from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import usePlanContext from "../hooks/usePlanContext";
import type { Chapter } from "../contexts/PlanContext";

const emptyForm = {
  title: "",
  startPage: "",
  endPage: "",
  category: "개념",
  difficulty: "보통",
  estimatedHours: "",
};

export default function AnalysisContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { chapters, setChapters } = usePlanContext();

  const [isFormOpen, setIsFormOpen] = useState(
    () => location.state?.openAddForm === true
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const totalPages = chapters.reduce(
    (total, chapter) =>
      total + chapter.endPage - chapter.startPage + 1,
    0
  );

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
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
    setError("");
    setIsFormOpen(true);
  }

  function updateField(key: keyof typeof emptyForm, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function saveChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const startPage = Number(form.startPage);
    const endPage = Number(form.endPage);
    const estimatedHours = Number(form.estimatedHours);

    if (
      !form.title.trim() ||
      !form.category.trim() ||
      !form.difficulty.trim()
    ) {
      setError("단원명, 학습 유형, 난이도를 입력해 주세요.");
      return;
    }

    if (
      !Number.isInteger(startPage) ||
      !Number.isInteger(endPage) ||
      startPage < 1 ||
      endPage < startPage
    ) {
      setError("끝 페이지는 시작 페이지 이상이어야 해요.");
      return;
    }

    if (
      form.estimatedHours === "" ||
      !Number.isFinite(estimatedHours) ||
      estimatedHours <= 0
    ) {
      setError("예상 시간을 0보다 크게 입력해 주세요.");
      return;
    }

    const values = {
      title: form.title.trim(),
      startPage,
      endPage,
      category: form.category.trim(),
      difficulty: form.difficulty.trim(),
      estimatedHours,
    };

    setChapters((previous) => {
      if (editingId !== null) {
        return previous.map((chapter) =>
          chapter.id === editingId
            ? { ...chapter, ...values }
            : chapter
        );
      }

      const nextId = previous.reduce(
        (max, chapter) => Math.max(max, chapter.id),
        0
      ) + 1;

      return [...previous, { id: nextId, ...values }];
    });

    setIsFormOpen(false);
    setEditingId(null);
    setError("");
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="이전 페이지로 돌아가기"
            className="flex h-11 w-11 items-center justify-center"
          >
            <ChevronLeft size={20} />
          </button>
          <span>목차 분석 확인</span>
        </div>
      }
      bottom={
        isFormOpen ? (
          <button
            type="submit"
            form="chapter-form"
            className="h-12 w-full rounded-lg bg-neutral-900 text-white"
          >
            단원 저장
          </button>
        ) : (
          <Link
            to="/strategy"
            className="flex h-12 w-full items-center justify-center rounded-lg bg-neutral-900 text-white"
          >
            확인하고 학습 조건 설정
          </Link>
        )
      }
    >
	<OnboardingProgress step={2} label="분석 결과" />

      <h1 className="text-2xl font-bold leading-snug">
        {isFormOpen
          ? editingId !== null
            ? "단원 정보를 수정해 주세요"
            : "단원을 직접 입력해 주세요"
          : "분석 결과를 확인해 주세요"}
      </h1>

      {isFormOpen ? (
        <form
          id="chapter-form"
          onSubmit={saveChapter}
          className="mt-5 flex flex-col gap-4"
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
              className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex min-w-0 flex-col gap-2 text-sm">
              시작 페이지
              <input
                required
                type="number"
                min={1}
                step={1}
                value={form.startPage}
                onChange={(event) =>
                  updateField("startPage", event.target.value)
                }
                className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2 text-sm">
              끝 페이지
              <input
                required
                type="number"
                min={1}
                step={1}
                value={form.endPage}
                onChange={(event) =>
                  updateField("endPage", event.target.value)
                }
                className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
              />
            </label>
          </div>

          <label className="flex flex-col gap-2 text-sm">
            학습 유형
            <input
              required
              value={form.category}
              onChange={(event) =>
                updateField("category", event.target.value)
              }
              placeholder="개념, 문제, 개념·문제"
              className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm">
            난이도
            <input
              required
              value={form.difficulty}
              onChange={(event) =>
                updateField("difficulty", event.target.value)
              }
              placeholder="쉬움, 보통, 어려움"
              className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base"
            />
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

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => setIsFormOpen(false)}
            className="h-12 w-full rounded-lg border border-gray-300 text-sm"
          >
            취소
          </button>
        </form>
      ) : (
        <>
          <p className="mt-3 text-xs text-gray-500">
            {chapters.length}개 단원 · {totalPages}페이지 · 단원별 수정 가능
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
                    className="h-11 shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-sm"
                  >
                    수정
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-gray-500">
                  {chapter.startPage}–{chapter.endPage}p
                  {" · "}
                  {chapter.category}
                  {" · "}
                  {chapter.difficulty}
                  {" · "}약 {chapter.estimatedHours}시간
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm"
          >
            + 단원 직접 추가
          </button>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            AI가 분석한 난이도와 소요 시간은 추정값이에요.
            <br />
            실제 교재와 다르면 직접 수정할 수 있어요.
          </p>
        </>
      )}
    </MobileLayout>
  );
}