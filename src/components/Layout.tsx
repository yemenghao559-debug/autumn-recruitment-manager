import { BookOpenCheck, BriefcaseBusiness, CalendarDays, FileUser, House, Library, Menu, Settings, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", label: "首页", icon: House, end: true },
  { to: "/jobs", label: "岗位", icon: BriefcaseBusiness },
  { to: "/schedules", label: "事项", icon: CalendarDays },
  { to: "/general-prep", label: "通用准备", icon: BookOpenCheck },
  { to: "/materials", label: "素材库", icon: Library },
  { to: "/resumes", label: "简历管理", icon: FileUser },
  { to: "/settings", label: "设置", icon: Settings },
];

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden border-r border-line bg-[#f2f5f0] px-4 py-6 lg:fixed lg:inset-y-0 lg:flex lg:w-[232px] lg:flex-col">
        <Brand />
        <nav className="mt-10 space-y-1.5">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:bg-white/70 hover:text-ink"}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/80 bg-white/60 p-4">
          <p className="text-sm font-medium text-slate-700">今天也向前一点</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">把重要的机会和准备，放在看得见的地方。</p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur lg:hidden">
        <Brand compact />
        <button className="btn-ghost !p-2" onClick={() => setMobileOpen(true)} aria-label="打开导航">
          <Menu size={22} />
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-900/25" onClick={() => setMobileOpen(false)} aria-label="关闭导航遮罩" />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-[#f2f5f0] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button className="btn-ghost !p-2" onClick={() => setMobileOpen(false)} aria-label="关闭导航"><X size={20} /></button>
            </div>
            <nav className="mt-10 space-y-2">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${isActive ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"}`}>
                  <Icon size={18} />{label}
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <main className="min-w-0 lg:col-start-2">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-sm font-semibold text-white">秋</span>
      {!compact && <div><p className="text-sm font-semibold tracking-wide text-ink">秋招作战室</p><p className="text-[11px] text-slate-500">MVP · LOCAL</p></div>}
      {compact && <span className="text-sm font-semibold">秋招作战室</span>}
    </div>
  );
}
