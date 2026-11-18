// src/components/BottomNav.tsx
import { NavLink } from "react-router-dom";
import { House, CalendarDays, ChartColumn, BookText } from "lucide-react";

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
      className="grid w-full grid-cols-4 bg-white"
    >
      {menus.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex min-h-16 min-w-0 flex-col items-center justify-center gap-1.5 ${
              isActive ? "font-semibold text-neutral-900" : "text-gray-500"
            }`
          }
        >
          <Icon size={24} strokeWidth={1.8} />
          <span className="whitespace-nowrap text-xs">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}