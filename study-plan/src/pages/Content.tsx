import { useState } from "react";
import OnboardingProgress from "../components/OnboardingProgress";
import type { ChangeEvent } from "react";
import MobileLayout from "../components/Layout";
import usePlanContext from "../hooks/usePlanContext";
import { analyzeChapterPhotos } from "../api/chapters";
import {
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";



type AnalysisFailure = {
  message: string;
  failedPhotoNumbers: number[];
};


export default function Content() {
  const navigate = useNavigate();
  const { photos, setPhotos, chapters, setChapters } =
    usePlanContext();

  const [failure, setFailure] = useState<AnalysisFailure | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState("");

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    const addedPhotos = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
    }));

    setPhotos((previous) => [...previous, ...addedPhotos]);
    setNotice("");
    event.target.value = "";
  }

  function removePhoto(id: string) {
    setPhotos((previous) =>
      previous.filter((photo) => photo.id !== id)
    );
  }

  function movePhoto(index: number, direction: -1 | 1) {
    setPhotos((previous) => {
      const targetIndex = index + direction;

      if (targetIndex < 0 || targetIndex >= previous.length) {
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
  if (isAnalyzing) return;

  setNotice("");

  if (photos.length === 0) {
    setFailure(null);
    setNotice("분석할 사진을 먼저 선택해 주세요.");
    return;
  }

  setIsAnalyzing(true);

  try {
    const result = await analyzeChapterPhotos(photos);

    if (result.success) {
      // 성공한 분석 결과로 단원 목록 교체
      setChapters(result.chapters);
      setFailure(null);
      navigate("/checkcontents");
    } else {
      // 실패 시 기존 사진과 단원 목록 유지
      setFailure({
        message: result.message,
        failedPhotoNumbers: result.failedPhotoNumbers,
      });
    }
  } catch (error) {
    setFailure({
      message:
        error instanceof Error
          ? error.message
          : "분석 요청을 완료하지 못했어요.",
      failedPhotoNumbers: [],
    });
  } finally {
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
              if (failure) {
                selectPhotosAgain();
              } else {
                navigate(-1);
              }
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
                ? `${failure.failedPhotoNumbers.join(", ")}번 사진을 확인해 주세요`
                : "분석을 완료하지 못했어요"}
            </h2>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              {failure.message}
              {chapters.length > 0 && (
                <>
                  <br />
                  기존 단원 정보는 유지돼요.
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
            <p className="text-sm font-semibold">
              + 목차 사진 추가
            </p>
            <p className="mt-2 text-xs leading-relaxed text-gray-500">
              단원명과 페이지가 잘 보이게 찍어주세요.
              <br />
              목차가 여러 장이면 모두 추가해 주세요.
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
                  <li
                    key={photo.id}
                    className="flex items-center gap-2"
                  >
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

          {notice && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {notice}
            </p>
          )}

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