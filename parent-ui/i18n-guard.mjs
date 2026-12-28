// Four-surface i18n static guard: 100% key alignment, placeholder parity, valid Android XML escaping, zero foreign CJK/Kana/Hangul/Cyrillic/Thai leaks (VI + EN only)
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const parentUiDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(parentUiDir, '..');

export const LOCALES = ['vi', 'en'];

const ANDROID_DIRS = {
  en: 'values',
  vi: 'values-vi',
};

const FOREIGN_SCRIPT_RE = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff\u0e00-\u0e7f]/;
const ALLOW_EMPTY_KEYS = new Set([
  'records.t015', 'records.t078', 'timepoints.t011', 'timepoints.t012', 'grading.t028', 'device.t071',
]);

function extractBraces(str) {
  return [...String(str).matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]).sort();
}

function extractFormatSpecs(str) {
  return [...String(str).matchAll(/%\d+\$[sd]/g)].map((m) => m[0]).sort();
}

function checkJsonSurface(label, dir, failures) {
  const basePath = join(dir, 'en.json');
  if (!existsSync(basePath)) {
    failures.push(`[i18n:${label}] Missing base locale file en.json`);
    return 0;
  }
  const base = JSON.parse(readFileSync(basePath, 'utf8'));
  const baseKeys = Object.keys(base);

  for (const lc of LOCALES) {
    const file = join(dir, `${lc}.json`);
    if (!existsSync(file)) {
      failures.push(`[i18n:${label}] Missing locale file ${lc}.json`);
      continue;
    }
    let dict;
    try {
      dict = JSON.parse(readFileSync(file, 'utf8'));
    } catch (err) {
      failures.push(`[i18n:${label}] Failed to parse ${lc}.json: ${err.message}`);
      continue;
    }
    const keys = Object.keys(dict);
    const keySet = new Set(keys);
    const baseSet = new Set(baseKeys);
    const missing = baseKeys.filter((k) => !keySet.has(k));
    const extra = keys.filter((k) => !baseSet.has(k));
    if (missing.length) failures.push(`[i18n:${label}] ${lc}.json missing ${missing.length} keys (e.g. ${missing.slice(0, 3).join(', ')})`);
    if (extra.length) failures.push(`[i18n:${label}] ${lc}.json has ${extra.length} extra keys (e.g. ${extra.slice(0, 3).join(', ')})`);

    let foreignLeaks = 0;
    for (const k of baseKeys) {
      if (!(k in dict)) continue;
      const val = dict[k];
      if (typeof val !== 'string' || (!val.trim() && !ALLOW_EMPTY_KEYS.has(k))) {
        failures.push(`[i18n:${label}] ${lc}.json:${k} is empty`);
        continue;
      }
      const expectedPh = extractBraces(base[k]).join(',');
      const actualPh = extractBraces(val).join(',');
      if (expectedPh !== actualPh) {
        failures.push(`[i18n:${label}] ${lc}.json:${k} placeholder mismatch (expected [${expectedPh}], got [${actualPh}])`);
      }
      if (FOREIGN_SCRIPT_RE.test(val)) {
        foreignLeaks++;
      }
    }
    if (foreignLeaks > 0) {
      failures.push(`[i18n:${label}] ${lc}.json contains ${foreignLeaks} entries with non-VI/EN script characters`);
    }
  }
  return baseKeys.length;
}

function parseAndroidStrings(xmlText, fileLabel, failures) {
  const map = new Map();
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(xmlText)) {
    failures.push(`[i18n:${fileLabel}] Unescaped '&' found; must use '&amp;'`);
  }
  const re = /<string\s+name="([A-Za-z0-9_]+)"[^>]*>([\s\S]*?)<\/string>/g;
  for (const m of xmlText.matchAll(re)) {
    const [, name, body] = m;
    if (map.has(name)) failures.push(`[i18n:${fileLabel}] Duplicate string name="${name}"`);
    const trimmed = body.trim();
    const quoted = trimmed.startsWith('"') && trimmed.endsWith('"');
    if (!quoted && /(^|[^\\])'/.test(body)) {
      failures.push(`[i18n:${fileLabel}] name="${name}" has unescaped single quote (use \\')`);
    }
    map.set(name, body);
  }
  return map;
}

function checkAndroidSurface(label, resDir, failures) {
  const baseFile = join(resDir, 'values', 'strings.xml');
  if (!existsSync(baseFile)) {
    failures.push(`[i18n:${label}] Missing default values/strings.xml`);
    return 0;
  }
  const baseMap = parseAndroidStrings(readFileSync(baseFile, 'utf8'), `${label}/values/strings.xml`, failures);
  const baseKeys = [...baseMap.keys()];

  for (const lc of LOCALES) {
    const dirName = ANDROID_DIRS[lc];
    const file = join(resDir, dirName, 'strings.xml');
    if (!existsSync(file)) {
      failures.push(`[i18n:${label}] Missing ${dirName}/strings.xml`);
      continue;
    }
    const curMap = parseAndroidStrings(readFileSync(file, 'utf8'), `${label}/${dirName}/strings.xml`, failures);
    const missing = baseKeys.filter((k) => !curMap.has(k));
    const extra = [...curMap.keys()].filter((k) => !baseMap.has(k));
    if (missing.length) failures.push(`[i18n:${label}] ${dirName}/strings.xml missing ${missing.length} entries (e.g. ${missing.slice(0, 3).join(', ')})`);
    if (extra.length) failures.push(`[i18n:${label}] ${dirName}/strings.xml has ${extra.length} extra entries (e.g. ${extra.slice(0, 3).join(', ')})`);

    for (const k of baseKeys) {
      if (!curMap.has(k)) continue;
      const val = curMap.get(k);
      if (!val.trim()) failures.push(`[i18n:${label}] ${dirName}/strings.xml:${k} is empty`);
      if (FOREIGN_SCRIPT_RE.test(val)) {
        failures.push(`[i18n:${label}] ${dirName}/strings.xml:${k} contains non-VI/EN script characters`);
      }
      const exp = extractFormatSpecs(baseMap.get(k)).join(',');
      const act = extractFormatSpecs(val).join(',');
      if (exp !== act) {
        failures.push(`[i18n:${label}] ${dirName}/strings.xml:${k} format specifier mismatch (expected [${exp}], got [${act}])`);
      }
    }
  }
  return baseKeys.length;
}

export function runI18nGuard(failures) {
  return {
    parentUi: checkJsonSurface('parent-ui', join(parentUiDir, 'src/i18n/locales'), failures),
    appWeb: checkJsonSurface('app/web', join(repoRoot, 'app/web/assets/i18n'), failures),
    appNative: checkAndroidSurface(':app', join(repoRoot, 'app/native/app/src/main/res'), failures),
    parentNative: checkAndroidSurface(':parent', join(repoRoot, 'app/native/parent/src/main/res'), failures),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const failures = [];
  const counts = runI18nGuard(failures);
  if (failures.length) {
    console.error('i18n-guard failed:');
    for (const f of failures) console.error('  ✗', f);
    process.exit(1);
  }
  console.log(`PASS i18n-guard (${LOCALES.length} locales: parent-ui ${counts.parentUi}, app/web ${counts.appWeb}, :app ${counts.appNative}, :parent ${counts.parentNative})`);
}
