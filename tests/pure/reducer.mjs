import { createInitialState, flowReducer, currentQuestionKey, GUIDED_QUEUE, QUESTION_ORDER } from '../../src/flow/flowReducer.js';
import { extractFromStory } from '../../src/lib/extract.js';
import { getLanguage } from '../../src/config/languages.js';

const en = getLanguage('en');
const run = (s, ...actions) => actions.reduce((st, a) => flowReducer(st, a), s);

test('old behaviour is unchanged: SELECT_LANGUAGE goes to the first question with the 8 old keys', () => {
  const s = run(createInitialState('en'), { type: 'SELECT_LANGUAGE', languageCode: 'te' });
  eq(s.step, 'question');
  eq(currentQuestionKey(s), 'damageType');
  eq(QUESTION_ORDER.length, 8);
});

test('new journey: language -> mode -> guided queue, then field, then summary', () => {
  let s = run(createInitialState('en'), { type: 'SELECT_LANGUAGE', languageCode: 'ta', nextStep: 'mode' });
  eq(s.step, 'mode');
  s = run(s, { type: 'SELECT_MODE', mode: 'guided' });
  eq(s.step, 'question');
  eq(s.queue, GUIDED_QUEUE);
  for (let i = 0; i < GUIDED_QUEUE.length; i += 1) s = run(s, { type: 'SKIP' });
  eq(s.step, 'field');
  s = run(s, { type: 'FIELD_DONE' });
  eq(s.step, 'summary');
  eq(s.skipped.length, GUIDED_QUEUE.length);
});

test('story: heard fields are shown for confirmation, then ONLY the missing ones are asked', () => {
  const story = 'My name is Ramesh. Flood yesterday evening, paddy, 2 acres. Survey number 142 slash 3.';
  const { fields } = extractFromStory(story, en);
  let s = run(createInitialState('en'), { type: 'SELECT_LANGUAGE', languageCode: 'en', nextStep: 'mode' }, { type: 'SELECT_MODE', mode: 'story' });
  eq(s.step, 'story');
  s = run(s, { type: 'STORY_EXTRACTED', fields, transcript: story });
  eq(s.step, 'understood');
  eq(s.farmerName, 'Ramesh');
  eq(s.answers.crop, 'Paddy');
  eq(s.heard.crop.status, 'heard');
  s = run(s, { type: 'STORY_CONTINUE' });
  eq(s.step, 'question');
  eq(s.queue, ['village', 'policy', 'phone']); // damage, when, crop, area, plot were all said: not asked again
});

test('story: a field the farmer says is wrong is forgotten and asked again', () => {
  const { fields } = extractFromStory('flood yesterday, paddy, 2 acres', en);
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'story' }, { type: 'STORY_EXTRACTED', fields, transcript: 'x' });
  s = run(s, { type: 'HEARD_CHANGE', key: 'crop' }, { type: 'STORY_CONTINUE' });
  eq(s.answers.crop, null);
  if (!s.queue.includes('crop')) throw new Error('crop should be asked again');
  if (s.queue.includes('area')) throw new Error('area was heard; it must not be asked again');
});

test('story: "I am not insured" removes the policy question', () => {
  const { fields } = extractFromStory('I do not have insurance. flood today paddy', en);
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'story' }, { type: 'STORY_EXTRACTED', fields, transcript: 'x' }, { type: 'STORY_CONTINUE' });
  eq(s.insured, false);
  if (s.queue.includes('policy')) throw new Error('policy must not be asked');
});

test('story: nothing recognised goes straight to asking everything', () => {
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'story' }, { type: 'STORY_EXTRACTED', fields: {}, transcript: 'blah' });
  eq(s.step, 'question');
  eq(s.queue.length, 8);
});

test('a confirmed field is never overwritten by a later narration', () => {
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'story' }, { type: 'STORY_EXTRACTED', fields: extractFromStory('paddy flood today', en).fields, transcript: 'a' });
  s = run(s, { type: 'HEARD_CONFIRM', key: 'crop' });
  s = run(s, { type: 'STORY_EXTRACTED', fields: extractFromStory('cotton hail today', en).fields, transcript: 'b' });
  eq(s.answers.crop, 'Paddy');
});

test('back from the first question returns to the screen the farmer came from', () => {
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'guided' });
  eq(run(s, { type: 'BACK' }).step, 'mode');
});

test('everything heard: after confirmation there is nothing to ask, so it goes to the field step', () => {
  const { fields } = extractFromStory('flood yesterday, paddy, 2 acres, survey number 5, policy number 77, village Rampur, mobile 9876543210', en);
  let s = run(createInitialState('en'), { type: 'SELECT_MODE', mode: 'story' }, { type: 'STORY_EXTRACTED', fields, transcript: 'x' });
  eq(s.step, 'understood'); // heard values are always shown for confirmation first
  eq(s.answers.phone, '9876543210');
  eq(s.answers.village, 'Rampur');
  s = run(s, { type: 'STORY_CONTINUE' });
  eq(s.step, 'field');
  eq(s.queue, []);
});

test('an unknown crop word in a story is not guessed; it is asked', () => {
  const { fields } = extractFromStory('storm destroyed my dragonfruit today', en);
  eq(fields.crop, undefined);
});
