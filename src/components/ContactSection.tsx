"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, FileText, Mail } from "lucide-react";
import type { SocialLink } from "@/data/portfolio";

interface ContactSectionProps {
  email: string;
  resumeUrl: string;
  socials: SocialLink[];
}

export function ContactSection({ email, resumeUrl, socials }: ContactSectionProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        setCopied(false);
        timeoutRef.current = null;
      }, 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <section id="contact" className="border-t border-neutral-200 py-20 sm:py-24">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
            04 / Contact
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            Let&apos;s build something thoughtful.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600">
            Whether you&apos;re hiring for a senior engineering role, exploring an AI
            workflow architecture, or just want to compare notes—my inbox is open.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-8 md:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied {email}
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Email
                </>
              )}
            </button>

            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-950 transition-colors hover:border-neutral-950"
            >
              <Mail className="h-4 w-4" />
              Send Email
            </a>

            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-950 transition-colors hover:border-neutral-950"
            >
              <FileText className="h-4 w-4" />
              Resume (PDF)
            </a>
          </div>

          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between py-3.5 text-sm transition-colors hover:text-neutral-950"
              >
                <span className="font-medium text-neutral-900">{social.label}</span>
                <span className="inline-flex items-center gap-2 font-mono text-xs text-neutral-500 group-hover:text-neutral-950">
                  {social.handle}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
