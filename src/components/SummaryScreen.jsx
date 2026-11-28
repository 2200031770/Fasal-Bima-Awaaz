import { useState } from 'react';
import { ENGLISH } from '../config/languages.js';
import { INDIAN_STATES, PMFBY_RULES } from '../config/rules.js';
import { getCountdown } from '../lib/countdown.js';
import { speak, spokenDigits } from '../lib/speech.js';
import { saveReport } from '../lib/storage.js';
import Banner from './Banner.jsx';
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
  if (eventTimeIso) {
    return new Date(eventTimeIso).toLocaleString();
  }
  return '';
}

function buildReportSummaryData(answers, farmerName, langObj) {
  const missingSet = new Set();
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

  for (const r of rows) {
    if (!r.value) missingSet.add(r.key);
  }

  return {
    rows,
    missingSet,
    farmerName: (farmerName || '').trim(),
  };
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
  if (langObj.code === 'en' || langObj.status === 'beta') {
    return buildEnglishCallScript(answers, farmerName);
  }
  const labels = langObj.ui.summary.fieldLabels;
  const data = buildReportSummaryData(answers, farmerName, langObj);
  const parts = data.rows.map((r) => `${r.label}: ${r.value || '—'}`);
  // TODO: native speaker check for natural spoken call-script phrasing in te/hi
  const prefix =
    langObj.code === 'te'
      ? 'నేను PMFBY కింద పంట నష్టం రిపోర్ట్ చేయాలనుకుంటున్నాను.'
      : 'मैं PMFBY के तहत फसल नुकसान की रिपोर्ट दर्ज कराना चाहता हूँ।';
  const namePart = farmerName ? ` (${farmerName})` : '';
  return `${prefix}${namePart} ${parts.join('. ')}.`;
}

export default function SummaryScreen({
  state,
  lang,
  dispatch,
  onStartNew,
  onOpenReports,
}) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [areaWide, setAreaWide] = useState(false);

  const { answers, farmerName, stateName, missing } = state;
  const summaryData = buildReportSummaryData(answers, farmerName, lang);
  const englishSummaryData = buildReportSummaryData(answers, farmerName, ENGLISH);

  const countdown = answers.eventTime ? getCountdown(answers.eventTime, new Date()) : null;
  const showWindowOrAreaNote = areaWide || (countdown && countdown.status === 'expired');

  const englishScript = buildEnglishCallScript(answers, farmerName);
  const localizedScript = buildLocalizedCallScript(answers, farmerName, lang);

  const handleReadSummary = async () => {
    setVoiceNotice('');
    const parts = summaryData.rows.map((r) => {
      if (!r.value) return `${r.label}: ${lang.ui.summary.missingBadge}`;
      const spokenVal = r.digits ? spokenDigits(r.value) : r.value;
      return `${r.label}: ${spokenVal}`;
    });
    const text = `${lang.ui.summary.title}. ${parts.join('. ')}.`;
    const res = await speak(text, lang.speechCode);
    if (!res.spoken && res.reason === 'no-voice') {
      setVoiceNotice(lang.ui.errors['no-voice']);
    }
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
    if (saved) {
      setSavedNotice(true);
    }
  };

  return (
    <div className="space-y-5">
      {answers.eventTime ? (
        <CountdownCard
          eventDate={answers.eventTime}
          lang={lang}
          onVoiceNotice={(msg) => setVoiceNotice(msg)}
        />
      ) : null}

      {voiceNotice ? (
        <Banner tone="error" live>
          {voiceNotice}
        </Banner>
      ) : null}

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-4">
        <h2 className="text-2xl font-extrabold text-stone-950">
          {lang.ui.summary.title}
        </h2>

        <button
          type="button"
          onClick={handleReadSummary}
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-4 py-3 text-xl font-bold text-white hover:bg-emerald-900"
        >
          {lang.ui.summary.readToMe}
        </button>

        <dl className="divide-y-2 divide-stone-200">
          {summaryData.rows.map((row) => {
            const isMissing = !row.value || missing.includes(row.key);
            return (
              <div key={row.key} className="py-3">
                <dt className="text-xl font-semibold text-stone-700">{row.label}</dt>
                {isMissing ? (
                  <dd className="mt-1 inline-block rounded-lg border border-amber-700 bg-amber-100 px-3 py-1 text-xl font-bold text-amber-950">
                    {lang.ui.summary.missingBadge}
                  </dd>
                ) : (
                  <dd className="mt-1 break-words text-2xl font-bold text-stone-950">
                    {row.value}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
      </section>

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-2xl font-bold text-stone-950">
          {lang.ui.summary.optionalSection}
        </h3>
        <div>
          <label
            htmlFor="farmer-name-input"
            className="block text-xl font-semibold text-stone-800"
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
          <label
            htmlFor="state-select"
            className="block text-xl font-semibold text-stone-800"
          >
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
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xl text-stone-700">{lang.ui.summary.stateNote}</p>
        </div>

        <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 border-stone-300 bg-stone-50 px-4 py-3 text-xl font-medium text-stone-950">
          <input
            type="checkbox"
            checked={areaWide}
            onChange={(e) => setAreaWide(e.target.checked)}
            className="h-6 w-6 accent-emerald-800"
          />
          <span>Damage covers a whole village or area</span>
        </label>
      </section>

      {showWindowOrAreaNote ? (
        <Banner tone="warning" live>
          {lang.ui.summary.expiredOrAreaNote}
        </Banner>
      ) : null}

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-3">
        <h3 className="text-2xl font-bold text-stone-950">
          {lang.ui.summary.callScriptTitle}
        </h3>
        <p className="rounded-xl border border-stone-300 bg-stone-50 p-4 text-xl leading-relaxed text-stone-950">
          {localizedScript}
        </p>
        {lang.code !== 'en' && lang.status === 'full' ? (
          <>
            <h4 className="pt-2 text-xl font-bold text-stone-800">
              {lang.ui.summary.callScriptEnglishTitle}
            </h4>
            <p className="rounded-xl border border-stone-300 bg-stone-50 p-4 text-xl leading-relaxed text-stone-950">
              {englishScript}
            </p>
          </>
        ) : null}
      </section>

      {lang.code !== 'en' ? (
        <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-2xl font-bold text-stone-950">
            {lang.ui.summary.englishCopyTitle}
          </h3>
          <dl className="divide-y divide-stone-200">
            {englishSummaryData.rows.map((row) => (
              <div key={row.key} className="py-2">
                <dt className="text-xl font-semibold text-stone-700">{row.label}</dt>
                <dd className="break-words text-xl font-bold text-stone-950">
                  {row.value || 'Missing'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-2xl font-bold text-stone-950">
          {lang.ui.summary.waysToReportTitle}
        </h3>
        <ul className="space-y-3">
          {PMFBY_RULES.officialChannels.map((ch) => (
            <li
              key={ch.id}
              className="rounded-xl border-2 border-stone-200 bg-stone-50 p-4 space-y-2"
            >
              <p className="text-xl font-bold text-stone-950">{ch.title}</p>
              <p className="text-xl text-stone-800">{ch.detail}</p>
              {ch.phone ? (
                <a
                  href={`tel:${ch.phone}`}
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-xl border-2 border-emerald-950 bg-emerald-800 px-4 py-3 text-xl font-bold text-white hover:bg-emerald-900"
                >
                  Call {ch.phone}
                </a>
              ) : null}
              <p className="text-xl italic text-stone-700">{ch.note}</p>
            </li>
          ))}
        </ul>

        <Banner tone="info">{lang.ui.summary.photoReminder}</Banner>
        <Banner tone="warning">{lang.ui.summary.verifyReminder}</Banner>
      </section>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-900"
        >
          {lang.ui.summary.saveOnPhone}
        </button>

        {savedNotice ? (
          <Banner tone="info" live>
            <div className="flex flex-col gap-2">
              <span>{lang.ui.summary.savedConfirm}</span>
              <button
                type="button"
                onClick={onOpenReports}
                className="min-h-[56px] rounded-xl border-2 border-stone-800 bg-white px-4 py-2 text-xl font-bold text-stone-950"
              >
                {lang.ui.myReportsLink}
              </button>
            </div>
          </Banner>
        ) : null}

        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-5 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
        >
          {lang.ui.summary.startNew}
        </button>
      </div>
    </div>
  );
}
