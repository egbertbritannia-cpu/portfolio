"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Github, X } from "lucide-react";
import type { ProjectItem } from "@/data/portfolio";

interface ProjectsSectionProps {
  projects: ProjectItem[];
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selected) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelected(null);
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [selected]);

  return (
    <section id="projects" className="border-t border-neutral-200 py-20 sm:py-24">
      <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
            03 / Selected Work
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            Featured Projects
          </h2>
        </div>
        <p className="max-w-sm text-sm text-neutral-600">
          Select any project to inspect architecture notes, key outcomes, and links.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {projects.map((project, index) => {
          const isFeatured = index === 0 && projects.length % 2 === 1;
          return (
            <article
              key={project.slug}
              className={`group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 transition-all hover:border-neutral-400 hover:shadow-sm sm:p-7 ${
                isFeatured ? "md:col-span-2" : ""
              }`}
            >
            <div>
              <div className="flex items-center justify-between gap-2 font-mono text-xs text-neutral-500">
                <span>{project.category}</span>
                <span>{project.year}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-neutral-950">
                {project.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                {project.tagline}
              </p>
            </div>

            <div className="mt-6">
              <div className="flex flex-wrap gap-1.5">
                {project.stack.slice(0, 4).map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 font-mono text-[11px] text-neutral-700"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelected(project)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-neutral-950 transition-colors hover:text-neutral-600"
                >
                  Case study
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>

                <div className="flex items-center gap-3">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${project.title} source repository`}
                      className="text-neutral-500 transition-colors hover:text-neutral-950"
                    >
                      <Github className="h-4 w-4" />
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${project.title} live site`}
                      className="text-neutral-500 transition-colors hover:text-neutral-950"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
          );
        })}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setSelected(null)}
        >
          <div
            ref={dialogRef}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
                  {selected.category} · {selected.year} · {selected.role}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950"
                >
                  {selected.title}
                </h3>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close project details"
                className="rounded-full border border-neutral-200 p-2 text-neutral-600 transition-colors hover:border-neutral-400 hover:text-neutral-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-base leading-relaxed text-neutral-700">
              {selected.description}
            </p>

            <div className="mt-6">
              <h4 className="font-mono text-xs uppercase tracking-widest text-neutral-500">
                Key Highlights
              </h4>
              <ul className="mt-3 space-y-2.5">
                {selected.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 text-sm leading-relaxed text-neutral-700"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-900" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <h4 className="font-mono text-xs uppercase tracking-widest text-neutral-500">
                Tech Stack
              </h4>
              <div className="mt-3 flex flex-wrap gap-2">
                {selected.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 font-mono text-xs text-neutral-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {(selected.repoUrl || selected.liveUrl) && (
              <div className="mt-8 flex flex-wrap gap-3 border-t border-neutral-200 pt-6">
                {selected.repoUrl && (
                  <a
                    href={selected.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
                  >
                    <Github className="h-4 w-4" />
                    View Repository
                  </a>
                )}
                {selected.liveUrl && (
                  <a
                    href={selected.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-950 transition-colors hover:border-neutral-950"
                  >
                    Live Demo
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
