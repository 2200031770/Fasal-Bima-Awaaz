import { useState } from 'react';
import { ENGLISH } from '../config/languages.js';
import { INDIAN_STATES, PMFBY_RULES } from '../config/rules.js';
import { getCountdown } from '../lib/countdown.js';
import { speak, spokenDigits } from '../lib/speech.js';
import { saveReport } from '../lib/storage.js';
import CountdownCard from './CountdownCard.jsx';

function formatWhen(whenVal, eventTimeIso, langObj) {
  const labels = langObj.ui.summary.whenLabels;
  if (whenVal && typeof whenVal === 'object') {
    const day =
      whenVal.dayOffset === 0
        ? labels.today
        : whenVal.dayOffset === 1
        ? labels.yesterday
        : labels.twoDaysAgo;
    const period =
      whenVal.hour === 8
        ? labels.morning
        : whenVal.hour === 14
        ? labels.afternoon
        : whenVal.hour === 18
        ? labels.evening
        : whenVal.hour === 22
        ? labels.night
        : '';
    return period ? `${day}, ${period}` : day;
  }
  if (eventTimeIso) return new Date(eventTimeIso).toLocaleString();
  return '';
}

function buildReportSummaryData(answers, farmerName, langObj) {
  const labels = langObj.ui.summary.fieldLabels;
  const damageText = answers.damageType
    ? langObj.ui.summary.damageLabels[answers.damageType] || answers.damageType
    : '';
  const whenText = formatWhen(answers.when, answers.eventTime, langObj);

  const rows = [
    { key: 'damageType', label: labels.damageType, value: damageText },
    { key: 'when', label: labels.when, value: whenText },
    { key: 'crop', label: labels.crop, value: answers.crop || '' },
    { key: 'plot', label: labels.plot, value: answers.plot || '', digits: true },
    { key: 'policy', label: labels.policy, value: answers.policy || '', digits: true },
    { key: 'phone', label: labels.phone, value: answers.phone || '', digits: true },
    { key: 'bankName', label: labels.bankName, value: answers.bankName || '' },
    { key: 'bankLast4', label: labels.bankLast4, value: answers.bankLast4 || '', digits: true },
  ];
  const missingSet = new Set(rows.filter((r) => !r.value).map((r) => r.key));
  return { rows, missingSet, farmerName: (farmerName || '').trim() };
}

function buildEnglishCallScript(answers, farmerName) {
  const damage = answers.damageType
    ? ENGLISH.ui.summary.damageLabels[answers.damageType] || answers.damageType
    : 'not provided';
  const dateStr = formatWhen(answers.when, answers.eventTime, ENGLISH) || 'not provided';
  const crop = answers.crop || 'not provided';
  const plot = answers.plot || 'not provided';
  const policy = answers.policy || 'not provided';
  const phone = answers.phone || 'not provided';
  const bankName = answers.bankName || 'not provided';
  const bankLast4 = answers.bankLast4 || 'not provided';
  const namePart = farmerName ? ` My name is ${farmerName}.` : '';
  return (
    `I want to report crop damage under PMFBY.${namePart} ` +
    `Damage: ${damage}. Date: ${dateStr}. Crop: ${crop}. ` +
    `Survey number: ${plot}. Policy number: ${policy}. ` +
    `Mobile: ${phone}. Bank: ${bankName}, last four digits: ${bankLast4}.`
  );
}

function buildLocalizedCallScript(answers, farmerName, langObj) {
  if (langObj.code === 'en') return buildEnglishCallScript(answers, farmerName);
  const labels = langObj.ui.summary.fieldLabels;
  const data = buildReportSummaryData(answers, farmerName, langObj);
  const parts = data.rows.map((r) => `${r.label}: ${r.value || '—'}`);
  const prefix =
    langObj.code === 'te'
      ? 'నేను PMFBY కింద పంట నష్టం రిపోర్ట్ చేయాలనుకుంటున్నాను.'
      : langObj.code === 'hi'
      ? 'मैं PMFBY के तहत फसल नुकसान की रिपोर्ट दर्ज कराना चाहता हूँ।'
      : 'I want to report crop damage under PMFBY.';
  const namePart = farmerName ? ` (${farmerName})` : '';
  return `${prefix}${namePart} ${parts.join('. ')}.`;
}

export default function SummaryScreen({ state, lang, dispatch, onStartNew, onOpenReports }) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [areaWide, setAreaWide] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { answers, farmerName, stateName, missing } = state;
  const summaryData = buildReportSummaryData(answers, farmerName, lang);
  const countdown = answers.eventTime ? getCountdown(answers.eventTime, new Date()) : null;
  const showWindowOrAreaNote = areaWide || (countdown && countdown.status === 'expired');

  const englishScript = buildEnglishCallScript(answers, farmerName);
  const localizedScript = buildLocalizedCallScript(answers, farmerName, lang);

  const handleReadSummary = async () => {
    setVoiceNotice('');
    const parts = summaryData.rows.map((r) => {
      if (!r.value) return `${r.label}: ${lang.ui.summary.missingBadge}`;
      return `${r.label}: ${r.digits ? spokenDigits(r.value) : r.value}`;
    });
    const text = `${lang.ui.summary.title}. ${parts.join('. ')}.`;
    const res = await speak(text, lang.speechCode);
    if (!res.spoken && res.reason === 'no-voice') setVoiceNotice(lang.ui.errors['no-voice']);
  };

  const handleSave = () => {
    const computedMissing = Array.from(
      new Set([...(missing || []), ...Array.from(summaryData.missingSet)])
    );
    const saved = saveReport({
      language: lang.code,
      state: stateName || '',
      name: farmerName || '',
      damageType: answers.damageType,
      when: answers.when,
      eventTime: answers.eventTime,
      crop: answers.crop,
      plot: answers.plot,
      policy: answers.policy,
      phone: answers.phone,
      bankName: answers.bankName,
      bankLast4: answers.bankLast4,
      missing: computedMissing,
    });
    if (saved) setSavedNotice(true);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1 ── Countdown — most urgent thing */}
      {answers.eventTime ? (
        <CountdownCard
          eventDate={answers.eventTime}
          lang={lang}
          onVoiceNotice={(msg) => setVoiceNotice(msg)}
        />
      ) : null}

      {voiceNotice ? (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-xl font-semibold text-red-950"
        >
          {voiceNotice}
        </p>
      ) : null}

      {showWindowOrAreaNote ? (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl border-2 border-amber-700 bg-amber-50 px-4 py-3 text-xl font-bold text-amber-950"
        >
          {lang.ui.summary.expiredOrAreaNote}
        </p>
      ) : null}

      {/* 2 ── Call script — most important action */}
      <section className="rounded-2xl border-2 border-emerald-800 bg-emerald-50 p-5 shadow-sm flex flex-col gap-3">
        <h2 className="text-2xl font-extrabold text-emerald-950">
          {lang.ui.summary.callScriptTitle}
        </h2>

        {/* Helpline call button — biggest action */}
        <a
          href="tel:14447"
          className="flex min-h-[72px] items-center justify-center gap-3 rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-2xl font-extrabold text-white hover:bg-emerald-700 active:scale-95 transition-transform"
        >
          📞 Call 14447
        </a>

        <p className="rounded-xl border border-emerald-300 bg-white p-4 text-xl leading-relaxed text-stone-950">
          {localizedScript}
        </p>

        {lang.code !== 'en' ? (
          <details className="rounded-xl border border-emerald-200 bg-white">
            <summary className="cursor-pointer px-4 py-3 text-xl font-semibold text-stone-700">
              {lang.ui.summary.callScriptEnglishTitle}
            </summary>
            <p className="px-4 pb-4 text-xl leading-relaxed text-stone-900">{englishScript}</p>
          </details>
        ) : null}

        <button
          type="button"
          onClick={handleReadSummary}
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-700 bg-white px-4 py-3 text-xl font-bold text-emerald-950 hover:bg-emerald-50"
        >
          {lang.ui.summary.readToMe}
        </button>
      </section>

      {/* 3 ── Other ways to report */}
      <section className="rounded-2xl border-2 border-stone-200 bg-white p-5 shadow-sm flex flex-col gap-3">
        <h3 className="text-2xl font-bold text-stone-950">{lang.ui.summary.waysToReportTitle}</h3>
        {PMFBY_RULES.officialChannels.map((ch) => (
          <div key={ch.id} className="rounded-xl border-2 border-stone-200 bg-stone-50 p-4 flex flex-col gap-2">
            <p className="text-xl font-bold text-stone-950">{ch.title}</p>
            <p className="text-xl text-stone-700">{ch.detail}</p>
            {ch.phone && ch.id !== 'helpline' ? (
              <a
                href={`tel:${ch.phone}`}
                className="inline-flex min-h-[56px] items-center justify-center rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
              >
                📞 {ch.phone}
              </a>
            ) : null}
          </div>
        ))}
        <p className="text-xl text-stone-700 font-semibold mt-1">
          📷 {lang.ui.summary.photoReminder}
        </p>
      </section>

      {/* 4 ── Field summary (collapsible) */}
      <section className="rounded-2xl border-2 border-stone-200 bg-white p-5 shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold text-stone-950">{lang.ui.summary.title}</h3>
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="min-h-[44px] px-4 py-2 text-xl text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
          >
            {detailsOpen ? '▲ Hide' : '▼ Show'}
          </button>
        </div>

        {detailsOpen ? (
          <dl className="divide-y-2 divide-stone-200">
            {summaryData.rows.map((row) => {
              const isMissing = !row.value || missing.includes(row.key);
              return (
                <div key={row.key} className="py-3">
                  <dt className="text-xl font-semibold text-stone-600">{row.label}</dt>
                  {isMissing ? (
                    <dd className="mt-1 inline-block rounded-lg border border-amber-700 bg-amber-100 px-3 py-1 text-xl font-bold text-amber-950">
                      {lang.ui.summary.missingBadge}
                    </dd>
                  ) : (
                    <dd className="mt-1 break-words text-2xl font-bold text-stone-950">{row.value}</dd>
                  )}
                </div>
              );
            })}
          </dl>
        ) : (
          /* Show a compact 1-line preview of filled fields */
          <p className="text-xl text-stone-700">
            {summaryData.rows
              .filter((r) => r.value)
              .map((r) => r.value)
              .join(' · ') || lang.ui.summary.missingBadge}
          </p>
        )}

        {/* Optional fields: farmer name, state, area-wide */}
        {detailsOpen ? (
          <div className="flex flex-col gap-3 pt-2">
            <div>
              <label
                htmlFor="farmer-name-input"
                className="block text-xl font-semibold text-stone-700"
              >
                {lang.ui.summary.yourNameLabel}
              </label>
              <input
                id="farmer-name-input"
                type="text"
                value={farmerName}
                placeholder={lang.ui.summary.yourNamePlaceholder}
                onChange={(e) => dispatch({ type: 'SET_META', farmerName: e.target.value })}
                className="mt-1 min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-2 text-xl text-stone-950"
              />
            </div>
            <div>
              <label htmlFor="state-select" className="block text-xl font-semibold text-stone-700">
                {lang.ui.summary.stateLabel}
              </label>
              <select
                id="state-select"
                value={stateName}
                onChange={(e) => dispatch({ type: 'SET_META', stateName: e.target.value })}
                className="mt-1 min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-2 text-xl text-stone-950"
              >
                <option value="">{lang.ui.summary.statePlaceholder}</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 border-stone-300 bg-stone-50 px-4 py-3 text-xl font-medium text-stone-950">
              <input
                type="checkbox"
                checked={areaWide}
                onChange={(e) => setAreaWide(e.target.checked)}
                className="h-6 w-6 accent-emerald-800"
              />
              <span>{lang.ui.summary.areaWideLabel}</span>
            </label>
          </div>
        ) : null}
      </section>

      {/* 5 ── Save + new report */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[60px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-700"
        >
          {lang.ui.summary.saveOnPhone}
        </button>

        {savedNotice ? (
          <div className="rounded-xl border-2 border-emerald-700 bg-emerald-50 px-4 py-3 flex flex-col gap-2">
            <p className="text-xl font-semibold text-emerald-950">{lang.ui.summary.savedConfirm}</p>
            <button
              type="button"
              onClick={onOpenReports}
              className="min-h-[56px] rounded-xl border-2 border-stone-700 bg-white px-4 py-2 text-xl font-bold text-stone-950"
            >
              {lang.ui.myReportsLink}
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-5 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
        >
          {lang.ui.summary.startNew}
        </button>

        {/* Single honest disclaimer at the very bottom */}
        <p className="text-center text-lg text-stone-500 mt-1">
          {lang.ui.disclaimer}
        </p>
        <p className="text-center text-lg text-stone-500">
          {lang.ui.summary.verifyReminder}
        </p>
      </div>
    </div>
  );
}
