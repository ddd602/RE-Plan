import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import MobileLayout from "../components/Layout";
import OnboardingProgress from "../components/OnboardingProgress";
import usePlanContext from "../hooks/usePlanContext";
import { analyzeChapterPhotos } from "../api/chapters";

type AnalysisFailure = {
  message: string;
  failedPhotoNumbers: number[];
};

export default function Content() {
  const navigate = useNavigate();

  const {
    bookId,
    photos,
    setPhotos,
    chapters,
    setChapters,
  } = usePlanContext();

  const analyzingRef = useRef(false);

  const [failure, setFailure] = useState<AnalysisFailure | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState("");

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (analyzingRef.current || files.length === 0) return;

    if (photos.length + files.length > 10) {
      setNotice("목차 사진은 최대 10장까지 선택할 수 있어요.");
      return;
    }

    const addedPhotos = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
    }));

    setPhotos((previous) => [...previous, ...addedPhotos]);
    setNotice("");
  }

  function removePhoto(id: string) {
    if (analyzingRef.current) return;

    setPhotos((previous) =>
      previous.filter((photo) => photo.id !== id)
    );

    setNotice("");
  }

  function movePhoto(index: number, direction: -1 | 1) {
    if (analyzingRef.current) return;

    setPhotos((previous) => {
      const targetIndex = index + direction;

      if (
        index < 0 ||
        index >= previous.length ||
        targetIndex < 0 ||
        targetIndex >= previous.length
      ) {
        return previous;
      }

      const updated = [...previous];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated;
    });
  }

  async function handleAnalyze() {
    if (analyzingRef.current) return;

    setNotice("");

    if (bookId === null) {
      setNotice("학습 목표를 먼저 불러와 주세요.");
      return;
    }

    if (photos.length === 0 || photos.length > 10) {
      setFailure(null);
      setNotice("분석할 사진을 1~10장 선택해 주세요.");
      return;
    }

    analyzingRef.current = true;
    setIsAnalyzing(true);

    try {
      const result = await analyzeChapterPhotos(bookId, photos);

      // 일부 성공한 경우에도 인식된 결과를 보관.
      // 결과가 하나도 없으면 기존 단원 정보를 유지.
      if (result.chapters.length > 0) {
        setChapters(result.chapters);
      }

      if (result.success) {
        setFailure(null);
        navigate("/checkcontents");
      } else {
        setFailure({
          message: result.message,
          failedPhotoNumbers: result.failedPhotoNumbers,
        });
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "분석 요청을 완료하지 못했어요."
      );
    } finally {
      analyzingRef.current = false;
      setIsAnalyzing(false);
    }
  }

  function selectPhotosAgain() {
    setFailure(null);
    setNotice("");
  }

  function openManualInput() {
    navigate("/checkcontents", {
      state: { openAddForm: true },
    });
  }

  return (
    <MobileLayout
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => {
              if (failure) selectPhotosAgain();
              else navigate(-1);
            }}
            aria-label="이전 화면으로 돌아가기"
            className="flex h-11 w-11 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span>
            {failure ? "목차 인식 실패" : "교재 목차 업로드"}
          </span>
        </div>
      }
      bottom={
        <div className="flex flex-col gap-3">
          {notice && (
            <p role="alert" className="text-sm text-red-600">
              {notice}
            </p>
          )}

          {bookId === null ? (
            <Link
              to="/goal"
              className="flex h-12 items-center justify-center rounded-lg bg-neutral-900 text-white"
            >
              학습 목표 불러오기
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="h-12 w-full rounded-lg bg-neutral-900 text-white disabled:opacity-40"
            >
              {isAnalyzing
                ? "분석 중..."
                : failure
                  ? "다시 분석하기"
                  : "목차 분석하기"}
            </button>
          )}
        </div>
      }
    >
      {failure ? (
        <>
          <h1 className="text-2xl font-bold leading-snug">
            목차를 읽기 어려워요
          </h1>

          <div
            role="alert"
            className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4"
          >
            <h2 className="text-sm font-semibold">
              {failure.failedPhotoNumbers.length > 0
                ? `${failure.failedPhotoNumbers.length}장의 사진을 인식하지 못했어요`
                : "분석을 완료하지 못했어요"}
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              {failure.message}
              {chapters.length > 0 && (
                <>
                  <br />
                  현재 보관된 단원 {chapters.length}개를 확인할 수 있어요.
                </>
              )}
            </p>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="text-sm font-semibold">
              이렇게 다시 촬영해 보세요
            </h2>

            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-gray-500">
              <li>밝은 곳에서 수직으로 촬영</li>
              <li>단원명과 페이지 번호가 모두 보이게</li>
              <li>목차가 길면 여러 장으로 나누기</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={selectPhotosAgain}
            disabled={isAnalyzing}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
          >
            사진 다시 선택
          </button>

          <button
            type="button"
            onClick={openManualInput}
            disabled={isAnalyzing}
            className="mt-3 h-12 w-full rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-40"
          >
            목차 직접 입력
          </button>

          {chapters.length > 0 && (
            <button
              type="button"
              onClick={() => navigate("/checkcontents")}
              disabled={isAnalyzing}
              className="mt-3 h-12 w-full rounded-lg border border-gray-300 text-sm disabled:opacity-40"
            >
              보관된 단원 확인
            </button>
          )}

          <p className="mt-4 text-xs leading-5 text-gray-500">
            일시적인 분석 오류라면 같은 사진으로
            <br />
            다시 시도할 수 있어요.
          </p>
        </>
      ) : (
        <>
          <OnboardingProgress step={2} label="목차" />

          <h1 className="text-2xl font-bold leading-snug">
            목차를 사진으로 올려요
          </h1>

          <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-sm font-semibold">+ 목차 사진 추가</p>
            <p className="mt-2 text-xs leading-relaxed text-gray-500">
              단원명과 페이지가 잘 보이게 찍어주세요.
              <br />
              목차가 여러 장이면 최대 10장까지 추가해 주세요.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            <label className="relative flex h-12 w-full items-center justify-center rounded-lg border border-gray-300 text-sm focus-within:ring-2 focus-within:ring-gray-500">
              카메라로 촬영
              <input
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="카메라로 촬영"
                onChange={addPhotos}
                disabled={isAnalyzing}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>

            <label className="relative flex h-12 w-full items-center justify-center rounded-lg border border-gray-300 text-sm focus-within:ring-2 focus-within:ring-gray-500">
              앨범에서 선택
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label="앨범에서 선택"
                onChange={addPhotos}
                disabled={isAnalyzing}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="text-sm font-semibold" aria-live="polite">
              선택한 사진 {photos.length}장
            </p>

            {photos.length === 0 ? (
              <p className="mt-3 text-xs text-gray-500">
                아직 선택한 사진이 없어요.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {photos.map((photo, index) => (
                  <li key={photo.id} className="flex items-center gap-2">
                    <span className="shrink-0 text-xs text-gray-500">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span
                      className="min-w-0 flex-1 truncate text-xs"
                      title={photo.file.name}
                    >
                      {photo.file.name}
                    </span>

                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => movePhoto(index, -1)}
                        disabled={isAnalyzing || index === 0}
                        aria-label={`${photo.file.name} 위로 이동`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-30"
                      >
                        <ChevronUp size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => movePhoto(index, 1)}
                        disabled={
                          isAnalyzing || index === photos.length - 1
                        }
                        aria-label={`${photo.file.name} 아래로 이동`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-30"
                      >
                        <ChevronDown size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        disabled={isAnalyzing}
                        aria-label={`${photo.file.name} 삭제`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-30"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={openManualInput}
            disabled={isAnalyzing || bookId === null}
            className="mt-4 h-12 w-full rounded-lg border border-gray-300 text-sm disabled:opacity-40"
          >
            목차 직접 입력
          </button>

          <p className="mt-4 text-xs leading-relaxed text-gray-500">
            분석에는 잠시 시간이 걸릴 수 있어요.
            <br />
            완료되면 단원과 페이지를 확인할 수 있어요.
          </p>
        </>
      )}
    </MobileLayout>
  );
}