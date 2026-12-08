import { Info } from 'lucide-react';

interface WorkoutGuidanceProps {
  tips: string[];
  disclaimer: string;
}

export function WorkoutGuidance({ tips, disclaimer }: WorkoutGuidanceProps) {
  return (
    <section
      id="workout-guidance"
      aria-labelledby="guidance-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
    >
      <div className="border-b border-slate-100 pb-4">
        <p className="text-xs font-semibold text-orange-700 tracking-wide">
          Personalized Guidance
        </p>
        <h2 id="guidance-heading" className="text-xl font-semibold text-slate-900 mt-0.5">
          Workout Tips for Your Plan
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tips.slice(0, 3).map((tip, index) => (
          <div key={index} className="space-y-2">
            <p
              className="text-sm font-semibold text-orange-700 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              0{index + 1}.
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{tip}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-slate-600 leading-relaxed">
          {disclaimer ||
            'This application provides general fitness guidance and does not replace qualified personal trainers or healthcare professionals.'}
        </p>
      </div>
    </section>
  );
}
