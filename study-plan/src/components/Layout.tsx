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
    <div className="min-h-dvh bg-[var(--app-background)]">
      <div className="replan-app mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[var(--app-surface)] text-[var(--app-text)]">
        {/* 상단 */}
        <header className="flex h-14 shrink-0 items-center border-b border-[var(--app-border)] px-5 text-sm font-semibold">
          <div className="-ml-2">{title}</div>
        </header>

        {/* 페이지 내용 */}
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
          {children}
        </main>

        {/* 하단 버튼 및 내비게이션 */}
        {bottom && (
          <footer className="shrink-0 border-t border-[var(--app-border)] bg-[var(--app-surface)] px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
            {bottom}
          </footer>
        )}
      </div>
    </div>
  );
}