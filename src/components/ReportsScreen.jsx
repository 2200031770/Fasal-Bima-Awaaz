import { useState } from 'react';
import { getCountdown, formatLeft } from '../lib/countdown.js';
import { deleteAllReports, deleteReport, listReports } from '../lib/storage.js';

export default function ReportsScreen({ lang, onOpenReport, onBackHome }) {
  const [reports, setReports] = useState(() => listReports());

  const handleDeleteOne = (id) => {
    deleteReport(id);
    setReports(listReports());
  };

  const handleDeleteAll = () => {
    deleteAllReports();
    setReports([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-stone-950">
          {lang.ui.reports.title}
        </h2>
      </div>

      {reports.length === 0 ? (
        <p className="rounded-2xl border-2 border-stone-300 bg-white p-5 text-xl text-stone-800">
          {lang.ui.reports.empty}
        </p>
      ) : (
        <ul className="space-y-4">
          {reports.map((rep) => {
            const countdown = rep.eventTime ? getCountdown(rep.eventTime, new Date()) : null;
            const damageLabel = rep.damageType
              ? lang.ui.summary.damageLabels[rep.damageType] || rep.damageType
              : '—';
            const dateLabel = rep.createdAt
              ? new Date(rep.createdAt).toLocaleDateString()
              : '—';

            return (
              <li
                key={rep.id}
                className="rounded-2xl border-2 border-stone-300 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="space-y-1">
                  <p className="text-xl font-bold text-stone-950">
                    {rep.crop || '—'} — {damageLabel}
                  </p>
                  <p className="text-xl text-stone-700">{dateLabel}</p>
                  {countdown ? (
                    <p
                      className={`text-xl font-bold ${
                        countdown.status === 'expired'
                          ? 'text-red-900'
                          : countdown.status === 'urgent'
                          ? 'text-amber-900'
                          : 'text-emerald-900'
                      }`}
                    >
                      {countdown.status === 'expired'
                        ? lang.ui.reports.windowPassed
                        : `${formatLeft(countdown)} ${lang.ui.countdown.leftSuffix}`}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenReport(rep)}
                    className="min-h-[56px] rounded-xl border-2 border-emerald-950 bg-emerald-800 px-4 py-2 text-xl font-bold text-white hover:bg-emerald-900"
                  >
                    {lang.ui.reports.open}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOne(rep.id)}
                    className="min-h-[56px] rounded-xl border-2 border-red-900 bg-white px-4 py-2 text-xl font-bold text-red-950 hover:bg-red-50"
                  >
                    {lang.ui.reports.deleteOne}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {reports.length > 0 ? (
        <button
          type="button"
          onClick={handleDeleteAll}
          className="min-h-[56px] w-full rounded-xl border-2 border-red-900 bg-red-50 px-4 py-3 text-xl font-bold text-red-950 hover:bg-red-100"
        >
          {lang.ui.reports.deleteAll}
        </button>
      ) : null}

      <button
        type="button"
        onClick={onBackHome}
        className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
      >
        {lang.ui.reports.backHome}
      </button>
    </div>
  );
}
