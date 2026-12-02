export function TeamMembersShell() {
  return (
    <section
      id="team-members"
      aria-labelledby="team-members-heading"
      className="py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="team-members-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Đội ngũ thành viên
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">
            Hồ sơ năng lực, kinh nghiệm thực chiến và dự án tiêu biểu của các
            thành viên theo từng vai trò PM, BA, FE và BE.
          </p>
        </div>

        <div
          data-testid="team-members-shell-slot"
          className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-sm text-slate-500 sm:p-8"
        >
          Danh sách thành viên và bộ lọc theo vai trò sẽ được tải trực tiếp từ
          hệ thống API trong bước tiếp theo.
        </div>
      </div>
    </section>
  );
}
