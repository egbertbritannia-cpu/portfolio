import { ArrowDownRight, MapPin } from "lucide-react";
import { ContactSection } from "@/components/ContactSection";
import { Navbar } from "@/components/Navbar";
import { ProjectsSection } from "@/components/ProjectsSection";
import { portfolioData } from "@/data/portfolio";

export default function HomePage() {
  const { profile, about, experience, projects, skills } = portfolioData;
  const basePath = process.env.NEXT_PUBLIC_PERSONAL_PORTFOLIO_BASE_PATH ?? "";
  const resumeUrl = basePath + profile.resumeUrl;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      <Navbar name={profile.name} resumeUrl={resumeUrl} />

      <main className="mx-auto max-w-5xl px-6">
        {/* Hero */}
        <section className="py-16 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1 text-xs text-neutral-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{profile.availability}</span>
              </div>

              <h1 className="mt-7 text-4xl font-semibold tracking-tight text-neutral-950 sm:text-5xl lg:leading-[1.08]">
                {profile.headline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
                {profile.subheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
                >
                  View Selected Work
                  <ArrowDownRight className="h-4 w-4" />
                </a>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-950 transition-colors hover:border-neutral-950"
                >
                  Get in Touch
                </a>
                <span className="inline-flex items-center gap-1.5 pl-1 font-mono text-xs text-neutral-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-white p-2 shadow-xs">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-100">
                  <img
                    src={basePath + profile.avatarUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <figcaption className="flex items-center justify-between px-2 pt-2.5 pb-1 font-mono text-[11px] text-neutral-500">
                  <span>{profile.name}</span>
                  <span>{profile.role}</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* About & Tech Stack */}
        <section id="about" className="border-t border-neutral-200 py-20 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
                01 / About
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
                Engineering with clarity and restraint.
              </h2>
              <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                {about.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
                {about.focusAreas.map((area, index) => (
                  <div
                    key={area.title}
                    className="grid gap-2 p-6 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                  >
                    <div className="flex items-baseline gap-3 sm:col-span-5">
                      <span className="font-mono text-xs text-neutral-400">
                        0{index + 1}
                      </span>
                      <h3 className="text-sm font-semibold text-neutral-950">
                        {area.title}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-600 sm:col-span-7">
                      {area.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
            <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
              Core Stack &amp; Languages
            </p>
            <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {skills.map((group) => (
                <div key={group.category}>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
                    {group.category}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-mono text-xs text-neutral-700"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Experience */}
        <section id="experience" className="border-t border-neutral-200 py-20 sm:py-24">
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
            02 / Education &amp; Experience
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            Background
          </h2>

          <div className="mt-10 divide-y divide-neutral-200 border-y border-neutral-200">
            {experience.map((item) => (
              <div
                key={`${item.company}-${item.period}`}
                className="grid gap-4 py-8 md:grid-cols-12"
              >
                <div className="md:col-span-4">
                  <p className="font-mono text-xs text-neutral-500">{item.period}</p>
                  <h3 className="mt-1.5 text-base font-semibold text-neutral-950">
                    {item.role}
                  </h3>
                  <p className="text-sm text-neutral-600">
                    {item.company} · {item.location}
                  </p>
                </div>

                <div className="md:col-span-8">
                  <p className="text-sm leading-relaxed text-neutral-700">
                    {item.summary}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {item.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex gap-3 text-sm leading-relaxed text-neutral-600"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <ProjectsSection projects={projects} />

        {/* Contact */}
        <ContactSection
          email={profile.email}
          resumeUrl={resumeUrl}
          socials={profile.socials}
        />
      </main>

      <footer className="border-t border-neutral-200 py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-6 font-mono text-xs text-neutral-500 sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} {profile.name}. All rights reserved.
          </span>
          <span>Built with Next.js &amp; Tailwind CSS</span>
        </div>
      </footer>
    </div>
  );
}
