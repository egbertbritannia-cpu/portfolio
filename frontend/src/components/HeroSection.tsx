import type { MouseEvent } from "react";

interface DisciplineBadge {
  code: "PM" | "BA" | "FE" | "BE";
  label: string;
  classes: string;
}

const DISCIPLINE_BADGES: readonly DisciplineBadge[] = [
  {
    code: "PM",
    label: "Quản lý sản phẩm",
    classes: "border-indigo-200 bg-indigo-50 text-indigo-900"
  },
  {
    code: "BA",
    label: "Phân tích nghiệp vụ",
    classes: "border-teal-200 bg-teal-50 text-teal-800"
  },
  {
    code: "FE",
    label: "Kỹ thuật giao diện",
    classes: "border-orange-200 bg-orange-50 text-orange-800"
  },
  {
    code: "BE",
    label: "Kỹ thuật hệ thống",
    classes: "border-blue-200 bg-blue-50 text-slate-800"
  }
];

function handleCtaClick(event: MouseEvent<HTMLAnchorElement>): void {
  const target = document.getElementById("team-members");
  if (target) {
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function HeroSection() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50/70 to-slate-50 py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div
            aria-label="Các vai trò chuyên môn nòng cốt"
            className="mb-5 flex flex-wrap items-center gap-2"
          >
            {DISCIPLINE_BADGES.map((badge) => (
              <span
                key={badge.code}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${badge.classes}`}
              >
                <span className="font-bold">{badge.code}</span>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <span>{badge.label}</span>
              </span>
            ))}
          </div>

          <h1
            id="hero-heading"
            className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
          >
            Ghost Studio
          </h1>

          <p className="mt-4 text-xl font-semibold tracking-tight text-indigo-700 sm:text-2xl">
            Xây dựng sản phẩm số tinh gọn, minh bạch và bền vững
          </p>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Đội ngũ kỹ thuật đa chức năng kết nối chặt chẽ giữa Quản lý sản phẩm
            (PM), Phân tích nghiệp vụ (BA), Kỹ thuật giao diện (FE) và Kỹ thuật
            hệ thống (BE) để kiến tạo những ứng dụng web tin cậy từ khâu định
            hình yêu cầu đến vận hành thực tế.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#team-members"
              onClick={handleCtaClick}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:text-base"
            >
              <span>Khám phá đội ngũ</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
