import { NavLink } from "react-router-dom";
import {
  House,
  CalendarDays,
  ChartColumn,
  BookText,
} from "lucide-react";

const menus = [
  { to: "/today", label: "오늘", icon: House },
  { to: "/calendar", label: "캘린더", icon: CalendarDays },
  { to: "/stats", label: "학습 현황", icon: ChartColumn },
  { to: "/mygoal", label: "내 목표", icon: BookText },
];

export default function BottomNav() {
  return (
    <nav
      aria-label="하단 메뉴"
      className="grid w-full grid-cols-4 gap-1 rounded-2xl bg-[var(--app-primary)] p-1.5"
    >
      {menus.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            [
              "flex min-h-14 min-w-0 flex-col",
              "items-center justify-center gap-1 rounded-xl",
              "transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2",
              "focus-visible:outline-[var(--app-nav-text)]",
              isActive
                ? "bg-[var(--app-nav-active)] font-semibold text-[var(--app-nav-text)]"
                : "text-[var(--app-nav-muted)] hover:bg-[var(--app-nav-active)]",
            ].join(" ")
          }
        >
          <Icon size={20} strokeWidth={1.6} />
          <span className="whitespace-nowrap text-[10px] leading-4">
            {label}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}