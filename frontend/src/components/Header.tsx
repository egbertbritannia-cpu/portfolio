import type { MouseEvent } from "react";

function scrollToTarget(
  event: MouseEvent<HTMLAnchorElement>,
  targetId: string
): void {
  const target = document.getElementById(targetId);
  if (target) {
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="#hero"
          onClick={(event) => scrollToTarget(event, "hero")}
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg px-1 text-base font-bold tracking-tight text-slate-900 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-extrabold tracking-wider text-white shadow-xs"
          >
            GS
          </span>
          <span>Ghost Studio</span>
        </a>

        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-1 sm:gap-2"
        >
          <a
            href="#hero"
            onClick={(event) => scrollToTarget(event, "hero")}
            className="inline-flex min-h-[44px] items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Giới thiệu
          </a>
          <a
            href="#team-members"
            onClick={(event) => scrollToTarget(event, "team-members")}
            className="inline-flex min-h-[44px] items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Thành viên
          </a>
        </nav>
      </div>
    </header>
  );
}
