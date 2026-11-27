import React from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card/60 px-4 py-12 text-muted-foreground sm:px-6">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-[#0B7A70] dark:text-teal-400">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
                  <path
                    d="M12 4.5v15M4.5 12h15"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="text-lg font-extrabold tracking-tight text-foreground">
                Skin<span className="text-[#0B7A70] dark:text-teal-400">AI</span>
              </span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Dual-track clinical dermatology and skincare intelligence combining OpenCV optical quality screening, calibrated neural triage, and explainable visual maps.
            </p>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Quick Links
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#home" className="transition-colors hover:text-foreground">
                  Overview
                </a>
              </li>
              <li>
                <a
                  href="#choose-portal-section"
                  className="transition-colors hover:text-foreground"
                >
                  Clinical Tracks
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-foreground">
                  Architecture
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Security &amp; Isolation
            </h2>
            <ul className="space-y-2 text-xs">
              <li>JWT Auth + bcrypt Credential Hashing</li>
              <li>User-Isolated SQLite Record Archive</li>
              <li>OpenCV Optical Quality Gate</li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <div
              role="note"
              aria-label="Medical Disclaimer"
              className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-[#92400E] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            >
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Medical Disclaimer</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                For informational, research, and educational triage only. SkinAI is not a certified medical device and does not replace professional dermatological care.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs sm:flex-row sm:items-center">
          <p>© 2026 SkinAI Clinical Dermatology Platform.</p>
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B7A70] dark:text-teal-400" />
            <span>JWT Auth + User-Isolated SQLite + OpenCV Quality Gate</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
