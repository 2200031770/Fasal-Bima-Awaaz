import { wer, cer, digitsMatch } from '../../scripts/metrics.mjs';
test('WER: perfect, one substitution in four words, empty reference', () => {
  eq(wer('the paddy got flooded', 'the paddy got flooded'), 0);
  eq(wer('the paddy got flooded', 'the paddy got flood'), 0.25);
  eq(wer('', 'x'), 1);
});
test('CER works on Indic scripts by grapheme and ignores punctuation/case', () => {
  eq(cer('வெள்ளம்', 'வெள்ளம்'), 0);
  if (cer('வெள்ளம்', 'வெள்ளாம்') <= 0) throw new Error('should detect the vowel change');
  eq(wer('Flood!', 'flood'), 0);
});
test('digits compare ignores spaces and words around them', () => {
  eq(digitsMatch('9876543210', '9 8 7 6 5 4 3 2 1 0'), true);
  eq(digitsMatch('9876543210', '9876543211'), false);
});
