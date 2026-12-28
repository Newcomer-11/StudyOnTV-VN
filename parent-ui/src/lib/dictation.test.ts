import assert from 'node:assert/strict';
import { parseDictationItems } from './dictation.ts';

assert.deepEqual(parseDictationItems(''), []);
assert.deepEqual(parseDictationItems('   \n  \n'), []);
assert.deepEqual(
  parseDictationItems('apple\nbanana\norange'),
  ['apple', 'banana', 'orange'],
);
assert.deepEqual(
  parseDictationItems('Học ăn, học nói.\nHọc gói, học mở.'),
  ['Học ăn, học nói.', 'Học gói, học mở.'],
);
assert.deepEqual(
  parseDictationItems('táo; chuối; cam'),
  ['táo', 'chuối', 'cam'],
);
assert.deepEqual(
  parseDictationItems('apple, banana, orange'),
  ['apple', 'banana', 'orange'],
);
assert.deepEqual(
  parseDictationItems('Hello, how are you?'),
  ['Hello, how are you?'],
);
assert.deepEqual(
  parseDictationItems('Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.'),
  ['Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.'],
);
assert.equal(
  parseDictationItems(Array.from({ length: 120 }, (_, i) => `word${i}`).join('\n')).length,
  100,
);
console.log('dictation tests passed');
