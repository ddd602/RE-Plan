import type { ReactNode } from "react";

type LayoutProps = {
  title: ReactNode;
  children: ReactNode;
  bottom?: ReactNode;
};

export default function Layout({
  title,
  children,
  bottom,
}: LayoutProps) {
  return (
    // 기존 레이아웃 JSX
    <div className="min-h-dvh bg-gray-100">
      <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-white">
        {/* 상단 */}
        <header className="flex h-14 shrink-0 items-center px-5 font-semibold">
          <div className="-ml-2">{title}</div>
        </header>

        {/* 페이지마다 바뀌는 내용 */}
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
          {children}
        </main>

        {/* 하단 버튼 */}
        {bottom && (
          <footer className="shrink-0 border-t border-gray-200 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
            {bottom}
          </footer>
        )}
      </div>
    </div>
  );
}
