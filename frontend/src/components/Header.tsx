import { useEffect, useRef, type MouseEvent } from "react";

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
  const portfolioLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    function openPortfolio(event: KeyboardEvent) {
      if (
        event.defaultPrevented || event.isComposing || event.repeat ||
        !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey ||
        event.code !== "KeyP"
      ) {
        return;
      }

      event.preventDefault();
      portfolioLink.current?.click();
    }

    window.addEventListener("keydown", openPortfolio);
    return () => window.removeEventListener("keydown", openPortfolio);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-6 lg:px-8">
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
          className="flex flex-wrap items-center gap-1 sm:gap-2"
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
          <a
            ref={portfolioLink}
            href="/portfolioo/"
            aria-keyshortcuts="Alt+Shift+P"
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Blocks Blue
            <kbd aria-hidden="true" className="hidden rounded border border-indigo-200 px-1.5 py-0.5 text-xs md:inline">
              Alt + Shift + P
            </kbd>
          </a>
          <a
            href="/personal/"
            className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Hồ sơ cá nhân
          </a>
        </nav>
      </div>
    </header>
  );
}
