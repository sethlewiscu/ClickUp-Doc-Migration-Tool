import type { MigrationLogEntry } from '../types';

interface Props {
  log: MigrationLogEntry[];
  done: number;
  total: number;
  finished: boolean;
  onReset: () => void;
}

export default function ProgressLog({ log, done, total, finished, onReset }: Props) {
  const successCount = log.filter((e) => e.status === 'success').length;
  const errorCount = log.filter((e) => e.status === 'error').length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>{finished ? 'Migration complete' : 'Migrating...'}</span>
          <span>
            {done}/{total} ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <ul className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 p-3 space-y-1 text-sm">
        {log.map((entry, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className={entry.status === 'success' ? 'text-green-600' : 'text-red-500'}>
              {entry.status === 'success' ? '✓' : '✗'}
            </span>
            <span className="flex-1">
              {entry.pageName}
              {entry.error && (
                <span className="block text-xs text-red-400 mt-0.5">{entry.error}</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {finished && (
        <div className="space-y-3">
          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <span className="text-green-600 font-medium">{successCount} succeeded</span>
            {errorCount > 0 && (
              <span className="text-red-500 font-medium ml-3">{errorCount} failed</span>
            )}
          </div>
          <button
            onClick={onReset}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Start New Migration
          </button>
        </div>
      )}
    </div>
  );
}
