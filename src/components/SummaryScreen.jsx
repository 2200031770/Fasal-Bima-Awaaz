import { useState } from 'react';
import { ENGLISH } from '../config/languages.js';
import { INDIAN_STATES, PMFBY_RULES } from '../config/rules.js';
import { getCountdown } from '../lib/countdown.js';
import { speak, spokenDigits } from '../lib/speech.js';
import { saveReport } from '../lib/storage.js';
import { flowStrings } from '../config/flowStrings.js';
import { fieldText } from '../lib/display.js';
import CountdownCard from './CountdownCard.jsx';
import ProofPack from './ProofPack.jsx';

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
    { key: 'area', label: labels.area || 'Area', value: fieldText('area', answers, langObj) },
    { key: 'plot', label: labels.plot, value: answers.plot || '', digits: true },
    { key: 'village', label: labels.village || 'Village', value: answers.village || '' },
    { key: 'policy', label: labels.policy, value: answers.policy || '', digits: true },
    { key: 'phone', label: labels.phone, value: answers.phone || '', digits: true },
    // Bank details are no longer asked. Older saved reports that have them still show them.
    ...(answers.bankName ? [{ key: 'bankName', label: labels.bankName, value: answers.bankName }] : []),
    ...(answers.bankLast4 ? [{ key: 'bankLast4', label: labels.bankLast4, value: answers.bankLast4, digits: true }] : []),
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
    `${ENGLISH.ui.summary.callScriptPrefix}${namePart} ` +
    `Damage: ${damage}. Date: ${dateStr}. Crop: ${crop}. ` +
    `Survey number: ${plot}. Policy number: ${policy}. ` +
    `Village: ${answers.village || 'not provided'}. Area damaged: ${fieldText('area', answers, ENGLISH) || 'not provided'}. ` +
    `Mobile: ${phone}.`
  );
}

function buildLocalizedCallScript(answers, farmerName, langObj) {
  if (langObj.code === 'en') return buildEnglishCallScript(answers, farmerName);
  const data = buildReportSummaryData(answers, farmerName, langObj);
  const parts = data.rows.map((r) => `${r.label}: ${r.value || '—'}`);
  const prefix = langObj.ui.summary.callScriptPrefix || ENGLISH.ui.summary.callScriptPrefix;
  const namePart = farmerName ? ` (${farmerName})` : '';
  return `${prefix}${namePart} ${parts.join('. ')}.`;
}

export default function SummaryScreen({ state, lang, dispatch, onStartNew, onOpenReports }) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [areaWide, setAreaWide] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const t = flowStrings(lang.code);

  const { answers, farmerName, stateName, missing } = state;
  const summaryData = buildReportSummaryData(answers, farmerName, lang);
  const countdown = answers.eventTime ? getCountdown(answers.eventTime, new Date()) : null;
  const showWindowOrAreaNote = areaWide || (countdown && countdown.status === 'expired');

  const englishRows = buildReportSummaryData(answers, farmerName, ENGLISH).rows.map((r) => ({
    label: r.label,
    value: r.value,
  }));
  const englishScript = buildEnglishCallScript(answers, farmerName);
  const localizedScript = buildLocalizedCallScript(answers, farmerName, lang);

  const handleReadSummary = async () => {
    setVoiceNotice('');
    const parts = summaryData.rows.map((r) => {
      if (!r.value) return `${r.label}: ${lang.ui.summary.missingBadge}`;
      return `${r.label}: ${r.digits ? spokenDigits(r.value) : r.value}`;
    });
    const namePrefix = farmerName ? `${lang.ui.summary.yourNameLabel}: ${farmerName}. ` : '';
    const text = `${lang.ui.summary.title}. ${namePrefix}${parts.join('. ')}.`;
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
      area: answers.area,
      village: answers.village,
      missing: computedMissing,
      schemaVersion: 2,
      interactionMode: state.mode || 'guided',
      // The story text is kept; audio is not saved in the report. Every value below was said or typed by the farmer.
      story: state.story?.transcript ? { transcript: state.story.transcript, edited: state.story.edited, segments: (state.story.segments || []).map(({ id, status, engine, model, fallbackUsed }) => ({ id, status, engine, model, fallbackUsed })) } : null,
      location: state.field?.location || null,
      photos: (state.field?.photos || []).map(({ id, takenAt, gps, quality, status, farmerConfirmedCrop, visualRelevance }) => ({ id, takenAt, gps, quality, status, farmerConfirmedCrop, visualRelevance })),
      confirmation: { confirmedByFarmer: confirmed, at: confirmed ? new Date().toISOString() : null },
      submissionStatus: 'not-submitted', // never "submitted": this app does not file anything
    });
    if (saved) setSavedNotice(true);
    return saved;
  };

  const readAll = async () => {
    await handleReadSummary();
    await speak(t.allCorrectQ, lang.speechCode);
  };
  const confirmCorrect = () => {
    setConfirmed(true);
    handleSave();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 0. Read-back and explicit confirmation */}
      <section className="flex flex-col gap-3 rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm" data-testid="readback">
        <h2 className="text-2xl font-extrabold text-stone-950">{t.allCorrectQ}</h2>
        <dl className="divide-y divide-stone-200">
          {summaryData.rows.map((r) => (
            <div key={r.key} className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-xl text-stone-700">{r.label}</dt>
              <dd className="break-words text-right text-xl font-bold text-stone-950">{r.value ? (r.digits ? spokenDigits(r.value).replace(/, /g, ' ') : r.value) : <span className="text-amber-900">{t.st_missing}</span>}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={readAll} className="min-h-[56px] w-full rounded-xl border-2 border-emerald-800 bg-white px-4 py-3 text-xl font-bold text-emerald-950">{lang.ui.summary.readToMe}</button>
        {!confirmed ? (
          <div className="grid grid-cols-1 gap-3">
            <button type="button" onClick={confirmCorrect} className="min-h-[64px] rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-4 text-xl font-bold text-white">{t.allCorrectYes}</button>
            <button type="button" onClick={() => dispatch({ type: 'EDIT_ALL' })} className="min-h-[64px] rounded-2xl border-2 border-red-900 bg-white px-4 text-xl font-bold text-red-950">{t.allCorrectNo}</button>
          </div>
        ) : (
          <div role="status" className="rounded-xl border-2 border-emerald-800 bg-emerald-50 p-4">
            <p className="text-xl font-bold text-emerald-950">✓ {t.savedPhone}</p>
            <p className="text-xl font-semibold text-amber-950">{t.notFiled}</p>
          </div>
        )}
      </section>

      {/* 1. Countdown */}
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

      {/* 2. Call helpline & script */}
      <section className="flex flex-col gap-3 rounded-2xl border-2 border-emerald-800 bg-emerald-50 p-5 shadow-sm">
        <h2 className="text-2xl font-extrabold text-emerald-950">
          {lang.ui.summary.callScriptTitle}
        </h2>

        <a
          href="tel:14447"
          className="flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-center text-2xl font-extrabold text-white transition-transform hover:bg-emerald-900 active:scale-95"
        >
          {lang.ui.summary.callHelplineButton}
        </a>

        {/* Name field visible right here if not filled yet, since PMFBY needs farmer name */}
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

        <p className="rounded-xl border border-emerald-300 bg-white p-4 text-xl leading-relaxed text-stone-950">
          {localizedScript}
        </p>

        {lang.code !== 'en' ? (
          <details className="rounded-xl border border-emerald-300 bg-white">
            <summary className="min-h-[56px] cursor-pointer px-4 py-3 text-xl font-semibold text-stone-800">
              {lang.ui.summary.callScriptEnglishTitle}
            </summary>
            <p className="px-4 pb-4 text-xl leading-relaxed text-stone-900">{englishScript}</p>
          </details>
        ) : null}

        <button
          type="button"
          onClick={handleReadSummary}
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-800 bg-white px-4 py-3 text-xl font-bold text-emerald-950 hover:bg-emerald-100"
        >
          {lang.ui.summary.readToMe}
        </button>
      </section>

      {/* 2b. Proof pack: photos, location and a time-stamped message to send */}
      <ProofPack
        lang={lang}
        englishRows={englishRows}
        farmerName={farmerName}
        stateName={stateName}
        eventTime={answers.eventTime}
        initialLocation={state.field?.location || null}
        initialPhotos={state.field?.photos || []}
      />

      {/* 3. Report details (collapsible preview) */}
      <section className="flex flex-col gap-3 rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-2xl font-bold text-stone-950">{lang.ui.summary.title}</h3>
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="min-h-[56px] shrink-0 rounded-xl px-4 py-2 text-xl font-bold text-emerald-900 underline underline-offset-4 hover:bg-stone-100"
          >
            {detailsOpen ? lang.ui.summary.hideDetails : lang.ui.summary.showDetails}
          </button>
        </div>

        {detailsOpen ? (
          <>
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
                      <dd className="mt-1 break-words text-2xl font-bold text-stone-950">{row.value}</dd>
                    )}
                  </div>
                );
              })}
            </dl>

            <div className="flex flex-col gap-3 pt-2">
              <div>
                <label htmlFor="state-select" className="block text-xl font-semibold text-stone-800">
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
                <p className="mt-1 text-xl text-stone-700">{lang.ui.summary.stateNote}</p>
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
          </>
        ) : (
          <p className="text-xl text-stone-800">
            {summaryData.rows
              .filter((r) => r.value)
              .map((r) => r.value)
              .join(' · ') || lang.ui.summary.missingBadge}
          </p>
        )}
      </section>

      {/* 4. Official ways to report */}
      <section className="flex flex-col gap-3 rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm">
        <h3 className="text-2xl font-bold text-stone-950">{lang.ui.summary.waysToReportTitle}</h3>
        {PMFBY_RULES.officialChannels.map((ch) => (
          <div key={ch.id} className="flex flex-col gap-2 rounded-xl border-2 border-stone-200 bg-stone-50 p-4">
            <p className="text-xl font-bold text-stone-950">{ch.title}</p>
            <p className="text-xl text-stone-800">{ch.detail}</p>
            <p className="text-xl italic text-stone-700">{ch.note}</p>
          </div>
        ))}
        <p className="mt-1 text-xl font-semibold text-stone-900">
          {lang.ui.summary.photoReminder}
        </p>
      </section>

      {/* 5. Save & start new */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[60px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-900"
        >
          {lang.ui.summary.saveOnPhone}
        </button>

        {savedNotice ? (
          <div className="flex flex-col gap-2 rounded-xl border-2 border-emerald-800 bg-emerald-50 px-4 py-3">
            <p className="text-xl font-semibold text-emerald-950">{lang.ui.summary.savedConfirm}</p>
            <button
              type="button"
              onClick={onOpenReports}
              className="min-h-[56px] rounded-xl border-2 border-stone-800 bg-white px-4 py-2 text-xl font-bold text-stone-950"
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

        <p className="mt-1 text-center text-xl text-stone-700">
          {lang.ui.disclaimer}
        </p>
        <p className="text-center text-xl text-stone-700">
          {lang.ui.summary.verifyReminder}
        </p>
      </div>
    </div>
  );
}
