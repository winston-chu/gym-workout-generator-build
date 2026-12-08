import { Download, ArrowDownRight } from 'lucide-react';

interface TopBarProps {
  hasPlan: boolean;
  onDownloadPdf: () => void;
  onFocusForm: () => void;
}

export function TopBar({ hasPlan, onDownloadPdf, onFocusForm }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Gym Workout Generator
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#profile-form"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Profile
          </a>
          <a
            href="#weekly-schedule"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Weekly Schedule
          </a>
          <a
            href="#workout-guidance"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Guidance
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {hasPlan ? (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download Workout Plan</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onFocusForm}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <span>Create Plan</span>
              <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
