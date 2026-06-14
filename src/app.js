'use strict';

function toHiragana(str) {
  return str.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

// Build a ruby HTML string: furigana only over kanji characters
function rubyHtml(surface, reading) {
  if (!reading || reading === surface) return surface;
  const hira = toHiragana(reading);
  // If surface has no kanji, just return surface (furigana not needed)
  if (!/[一-鿿㐀-䶿]/.test(surface)) return surface;

  // Try to isolate the kanji part and wrap it in <ruby>
  // Strategy: strip leading/trailing kana from surface, furigana goes on remaining kanji block
  const leadMatch = surface.match(/^([぀-ヿ]*)/);
  const trailMatch = surface.match(/([぀-ヿ]*)$/);
  const lead = leadMatch ? leadMatch[1] : '';
  const trail = trailMatch ? trailMatch[1] : '';
  const kanjiPart = surface.slice(lead.length, surface.length - trail.length);

  // Strip matching kana from furigana ends
  let furi = hira;
  if (trail) {
    const trailH = toHiragana(trail);
    if (furi.endsWith(trailH)) furi = furi.slice(0, furi.length - trailH.length);
  }
  if (lead) {
    const leadH = toHiragana(lead);
    if (furi.startsWith(leadH)) furi = furi.slice(leadH.length);
  }

  return `${lead}<ruby>${kanjiPart}<rt>${furi}</rt></ruby>${trail}`;
}

// POS labels for French UI
const POS_FR = {
  '名詞': 'Nom', '動詞': 'Verbe', '助詞': 'Particule', '助動詞': 'Aux. verbal',
  '形容詞': 'Adjectif い', '形容動詞': 'Adjectif な', '副詞': 'Adverbe',
  '接続詞': 'Conjonction', '感動詞': 'Interjection', '代名詞': 'Pronom',
  '接頭詞': 'Préfixe', '接尾': 'Suffixe', '記号': 'Symbole',
  '助詞-格助詞': 'Part. cas', '助詞-係助詞': 'Part. thème', '助詞-副助詞': 'Part. adv.'
};

// Traductions FR de tous les attributs grammaticaux/usage renvoyés par l'API Jisho
// (parts_of_speech + tags + info), pour ne pas dépendre d'une API de traduction.
const JISHO_TAGS_FR = {
  // --- Noms ---
  'Noun': 'Nom',
  'Noun - used as a suffix': 'Nom utilisé comme suffixe',
  'Noun - used as a prefix': 'Nom utilisé comme préfixe',
  'Noun, used as a suffix': 'Nom utilisé comme suffixe',
  'Noun, used as a prefix': 'Nom utilisé comme préfixe',
  'Noun (common) (futsuumeishi)': 'Nom commun',
  'Noun (temporal) (jisoumeishi)': 'Nom temporel (durée, date...)',
  'Adverbial noun (fukushitekimeishi)': 'Nom adverbial',
  'Proper noun': 'Nom propre',
  'Pronoun': 'Pronom',
  'Numeric': 'Numéral',
  'Counter': 'Compteur',
  'Noun which may take the genitive case particle \'no\'': 'Nom + の',
  'Noun, used as a suffix - may take genitive case particle \'no\'': 'Nom-suffixe pouvant prendre の (no)',

  // --- Verbes ---
  'Verb': 'Verbe',
  'Transitive verb': 'Verbe transitif',
  'Intransitive verb': 'Verbe intransitif',
  'Ichidan verb': '1-dan',
  'Ichidan verb - zuru verb (alternative form of -jiru verbs)': 'Verbe ichidan en -zuru (variante de -jiru)',
  'Godan verb with \'u\' ending': 'Verbe godan en う (groupe 1)',
  'Godan verb with \'ku\' ending': 'Verbe godan en く (groupe 1)',
  'Godan verb with \'gu\' ending': 'Verbe godan en ぐ (groupe 1)',
  'Godan verb with \'su\' ending': 'Verbe godan en す (groupe 1)',
  'Godan verb with \'tsu\' ending': 'Verbe godan en つ (groupe 1)',
  'Godan verb with \'nu\' ending': 'Verbe godan en ぬ (groupe 1)',
  'Godan verb with \'bu\' ending': 'Verbe godan en ぶ (groupe 1)',
  'Godan verb with \'mu\' ending': 'Verbe godan en む (groupe 1)',
  'Godan verb with \'ru\' ending': 'Verbe godan en る (groupe 1)',
  'Godan verb with \'ru\' ending (irregular verb)': '5-dan る',
  'Godan verb - Iku/Yuku special class': 'Verbe godan spécial 行く/行く',
  'Godan verb with \'u\' ending (special class)': 'Verbe godan en う (classe spéciale)',
  'Kuru verb - special class': 'Verbe irrégulier 来る (kuru)',
  'Suru verb': 'V-する',
  'Suru verb - included': 'Verbe en する (intégré)',
  'Suru verb - special class': 'Verbe en する (classe spéciale)',
  'Suru verb - irregular': 'Verbe en する (irrégulier)',
  'Noun or participle which takes the aux. verb suru': 'Nom/participe pouvant prendre する',
  'Su verb - precursor to the modern suru': 'Verbe en す (ancien する)',
  'Nidan verb (lower class) with \'u\' ending (archaic)': 'Verbe nidan archaïque (う, classe inférieure)',
  'Nidan verb (upper class) with \'u\' ending (archaic)': 'Verbe nidan archaïque (う, classe supérieure)',
  'Yodan verb with \'su\' ending (archaic)': 'Verbe yodan archaïque (す)',
  'Auxiliary verb': 'Verbe auxiliaire',
  'Auxiliary': 'Auxiliaire',
  'Auxiliary adjective': 'Adjectif auxiliaire',

  // --- Adjectifs ---
  'I-adjective (keiyoushi)': 'Adj-い',
  'I-adjective (keiyoushi) - yoi/ii class': 'Adjectif en い (variante yoi/ii)',
  'Na-adjective': 'Adjectif en な (na-adjectif)',
  'Na-adjective (keiyoudoshi)': 'Adjectif en な (na-adjectif)',
  'Adjectival nouns or quasi-adjectives (keiyodoshi)': 'Adjectif en な (na-adjectif)',
  'Pre-noun adjectival (rentaishi)': 'Adjectif prénominal (rentaishi)',
  '\'taru\' adjective': 'Adjectif en たる',
  'Nominal adjective': 'Adjectif nominal',

  // --- Adverbes / connecteurs ---
  'Adverb (fukushi)': 'Adverbe',
  'Adverb taking the \'to\' particle': 'Adverbe suivi de la particule と',
  'Conjunction': 'Conjonction',
  'Particle': 'Particule',
  'Prefix': 'Préfixe',
  'Suffix': 'Suffixe',
  'Interjection (kandoushi)': 'Interjection',
  'Copula': 'Copule (です/だ)',

  // --- Expressions / divers ---
  'Expressions (phrases, clauses, etc.)': 'Expression',
  'Noun or verb acting prenominally': 'Nom/verbe en position d\'épithète',
  'Unclassified': 'Non classé',
  'Wikipedia entry': 'Entrée Wikipédia',
  'Place': 'Lieu',

  // --- Usage / registre ---
  'Usually written using kana alone': 'かな',
  'Word usually written using kana alone': 'かな',
  'word usually written using kana alone': 'かな',
  'Usually written using kanji alone': 'Généralement écrit en 漢字',
  'Word usually written using kanji alone': 'Mot généralement écrit en 漢字',
  'abbreviation': 'Abréviation',
  'Abbreviation': 'Abréviation',
  'archaism': 'Archaïsme',
  'Archaism': 'Archaïsme',
  'rare': 'Rare',
  'Rare': 'Rare',
  'rare term': 'Terme rare',
  'obsolete term': 'Terme obsolète',
  'colloquialism': 'Familier',
  'Colloquialism': 'Familier',
  'vulgar': 'Vulgaire',
  'Vulgar': 'Vulgaire',
  'derogatory': 'Péjoratif',
  'Derogatory': 'Péjoratif',
  'slang': 'Argot',
  'Slang': 'Argot',
  'manga slang': 'Argot de manga',
  'Internet slang': 'Argot Internet',
  'net-speak': 'Langage Internet',
  'sensitive': 'Terme sensible',
  'idiomatic expression': 'Expression idiomatique',
  'yojijukugo': 'Expression à 4 kanji (yojijukugo)',
  'proverb': 'Proverbe',
  'onomatopoeic or mimetic word': 'Onomatopée / mot mimétique',
  'Honorific or respectful (sonkeigo) language': 'Langage honorifique (sonkeigo)',
  'Humble (kenjougo) language': 'Langage humble (kenjougo)',
  'Polite (teineigo) language': 'Langage poli (teineigo)',
  'honorific or respectful (sonkeigo) language': 'Langage honorifique (sonkeigo)',
  'humble (kenjougo) language': 'Langage humble (kenjougo)',
  'polite (teineigo) language': 'Langage poli (teineigo)',
  'male term or language': 'Langage masculin',
  'male slang': 'Argot masculin',
  'female term or language': 'Langage féminin',
  'child language': 'Langage enfantin',
  'familiar language': 'Langage familier',
  'formal or literary term': 'Terme formel / littéraire',
  'literary or formal term': 'Terme formel / littéraire',
  'poetical term': 'Terme poétique',
  'proverb (yamato kotoba)': 'Proverbe',
  'dialect': 'Dialecte',
  'historical term': 'Terme historique',
  'word usually written using kana alone, esp. in compounds': 'かな',

  // --- Domaines (les plus courants) ---
  'computing': 'Informatique', 'Computing': 'Informatique',
  'medicine': 'Médecine', 'Medicine': 'Médecine',
  'biology': 'Biologie', 'Biology': 'Biologie',
  'law': 'Droit', 'Law': 'Droit',
  'linguistics': 'Linguistique', 'Linguistics': 'Linguistique',
  'mathematics': 'Mathématiques', 'Mathematics': 'Mathématiques',
  'military': 'Militaire', 'Military': 'Militaire',
  'music': 'Musique', 'Music': 'Musique',
  'food, cooking': 'Cuisine', 'Food, Cooking': 'Cuisine',
  'sports': 'Sport', 'Sports': 'Sport',
  'business': 'Affaires/Commerce', 'Business': 'Affaires/Commerce',
  'finance': 'Finance', 'Finance': 'Finance',
  'sumo': 'Sumo', 'Sumo': 'Sumo',
  'martial arts': 'Arts martiaux', 'Martial Arts': 'Arts martiaux',
  'baseball': 'Baseball', 'Baseball': 'Baseball',
  'chemistry': 'Chimie', 'Chemistry': 'Chimie',
  'physics': 'Physique', 'Physics': 'Physique',
  'botany': 'Botanique', 'Botany': 'Botanique',
  'zoology': 'Zoologie', 'Zoology': 'Zoologie',
  'astronomy': 'Astronomie', 'Astronomy': 'Astronomie',
  'geology': 'Géologie', 'Geology': 'Géologie',
  'architecture': 'Architecture', 'Architecture': 'Architecture',
  'electronics, elec. eng.': 'Électronique', 'Electronics': 'Électronique',
  'Buddhism': 'Bouddhisme', 'buddhism': 'Bouddhisme',
  'Shinto': 'Shintoïsme', 'shinto': 'Shintoïsme',
  'mahjong': 'Mahjong', 'Mahjong': 'Mahjong',
  'shogi': 'Shogi', 'Shogi': 'Shogi',
  'go (game)': 'Go (jeu)',
  'anatomy': 'Anatomie', 'Anatomy': 'Anatomie',

  // --- Antonymes / liens ---
  'Antonym': 'Antonyme',
  'See also': 'Voir aussi',
  'See': 'Voir',
};

// Traduit un tag/attribut Jisho en français ; retombe sur le texte d'origine si inconnu.
function translateJishoTag(tag) {
  if (!tag) return tag;
  return JISHO_TAGS_FR[tag] || tag;
}

function posLabel(pos, detail) {
  if (detail && POS_FR[pos + '-' + detail]) return POS_FR[pos + '-' + detail];
  return POS_FR[pos] || pos;
}

// ---- Theme toggle ----
const THEMES = ['auto', 'light', 'dark'];
const THEME_ICONS = { auto: '🖥', light: '☀️', dark: '🌙' };
let currentTheme = localStorage.getItem('theme') || 'auto';

function applyTheme(t) {
  currentTheme = t;
  localStorage.setItem('theme', t);
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  document.getElementById('themeBtn').textContent = THEME_ICONS[t];
  document.getElementById('themeBtn').title = t === 'auto' ? 'Thème : Auto' : t === 'light' ? 'Thème : Clair' : 'Thème : Sombre';
}

applyTheme(currentTheme);

document.getElementById('themeBtn').addEventListener('click', () => {
  const next = THEMES[(THEMES.indexOf(currentTheme) + 1) % THEMES.length];
  applyTheme(next);
});

// ---- Color settings ----
const COLOR_DEFAULTS = { accent: '#C0392B', seen: '#c49a2a', defined: '#4a9e6a' };
let colorSettings = JSON.parse(localStorage.getItem('color_settings') || '{}');

function applyColors(s) {
  const a = s.accent || COLOR_DEFAULTS.accent;
  const se = s.seen   || COLOR_DEFAULTS.seen;
  const de = s.defined|| COLOR_DEFAULTS.defined;
  const root = document.documentElement;
  root.style.setProperty('--accent', a);
  root.style.setProperty('--accent-bg', a + '18');
  root.style.setProperty('--color-seen', se);
  root.style.setProperty('--color-seen-bg', se + '18');
  root.style.setProperty('--color-defined', de);
  root.style.setProperty('--color-defined-bg', de + '1a');
}
applyColors(colorSettings);

let currentWord = null;
let currentReading = null;
let currentPhrase = '';
let tokensData = [];
let jishoResults = {};
let readingLines = [];
let readingPages = [];
let currentReadingPage = 0;
let isLongTextMode = false;
// Set of word keys already searched (persisted)
const searchedKeys = new Set(JSON.parse(localStorage.getItem('searched_keys') || '[]'));
function markSearched(key) {
  searchedKeys.add(key);
  try { localStorage.setItem('searched_keys', JSON.stringify([...searchedKeys])); } catch {}
}

// Streak (consecutive active days, counting today or yesterday as the anchor)
function computeStreak(map) {
  let streak = 0;
  const d = new Date();
  const todayKey = d.toISOString().slice(0, 10);
  if (!map[todayKey]) d.setDate(d.getDate() - 1);
  while (true) {
    const key = d.toISOString().slice(0, 10);
    if (map[key]) { streak++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}
function getCurrentStreak() {
  const history = JSON.parse(localStorage.getItem('search_history') || '[]');
  const dayMap = {};
  history.forEach(h => {
    const d = h.date ? h.date.slice(0, 10) : null;
    if (d) dayMap[d] = (dayMap[d] || 0) + 1;
  });
  return computeStreak(dayMap);
}
function getLastActiveDate() {
  const history = JSON.parse(localStorage.getItem('search_history') || '[]');
  const days = history.map(h => h.date ? h.date.slice(0, 10) : null).filter(Boolean);
  if (!days.length) return null;
  return days.sort().pop();
}

// View counts per word surface form
let viewCounts = JSON.parse(localStorage.getItem('view_counts') || '{}');
function incrementViewCount(surface) {
  viewCounts[surface] = (viewCounts[surface] || 0) + 1;
  try { localStorage.setItem('view_counts', JSON.stringify(viewCounts)); } catch {}
  updateTokenBadge(surface);
}
function updateTokenBadge(surface) {
  const el = document.querySelector(`.token[data-surface="${CSS.escape(surface)}"]`);
  if (!el) return;
  const count = viewCounts[surface] || 0;
  let badge = el.querySelector('.token-badge');
  if (count > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'token-badge';
      el.appendChild(badge);
    }
    badge.textContent = count;
  }
}
let activeTab = 'def';
let savedWords = {};

// ---- Search history ----
const HISTORY_KEY = 'search_history';
const CHIP_COLORS = ['#e05a5a','#e07a3a','#c49a2a','#4a9e6a','#3a8fc4','#7a5ac4','#b85abc','#c45a7a'];

function historyColor(phrase) {
  let h = 0;
  for (const c of phrase) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return CHIP_COLORS[Math.abs(h) % CHIP_COLORS.length];
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    // Migrate old format (plain strings) to {phrase, date}
    return raw.map(e => typeof e === 'string' ? { phrase: e, date: null } : e);
  } catch { return []; }
}

function saveHistory(list) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

function addToHistory(phrase) {
  let list = loadHistory().filter(e => e.phrase !== phrase);
  list.unshift({ phrase, date: new Date().toISOString() });
  list = list.slice(0, 100);
  saveHistory(list);
  renderHistory();
  updateStreakWarning();
}

function renderHistory() {
  const list = loadHistory();
  const dd = document.getElementById('historyDropdown');
  if (!list.length) { dd.style.display = 'none'; return; }
  dd.innerHTML = list.slice(0, 20).map(e => `
    <span class="history-chip" data-phrase="${e.phrase.replace(/"/g,'&quot;')}" style="background:${historyColor(e.phrase)}">
      <span class="history-chip-text">${e.phrase}</span><span class="chip-del" data-phrase="${e.phrase.replace(/"/g,'&quot;')}">✕</span>
    </span>
  `).join('');
}

function formatHistoryDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const pad = n => String(n).padStart(2, '0');
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (d.toDateString() === today.toDateString()) return `Aujourd'hui ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `Hier ${time}`;
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${time}`;
}

function renderHistoryPanel() {
  const list = loadHistory();
  const el = document.getElementById('historyList');
  if (!list.length) {
    el.innerHTML = `<div class="saved-empty"><span>Aucune recherche enregistrée</span></div>`;
    return;
  }
  el.innerHTML = list.map(e => `
    <div class="history-item" data-phrase="${e.phrase.replace(/"/g,'&quot;')}">
      <div class="history-item-left">
        <span class="history-item-chip" style="background:${historyColor(e.phrase)}">${e.phrase}</span>
        <span class="history-item-date">${formatHistoryDate(e.date)}</span>
      </div>
      <button class="si-del history-item-del" data-phrase="${e.phrase.replace(/"/g,'&quot;')}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
      </button>
    </div>
  `).join('');
}

// Dropdown show/hide
document.getElementById('searchInput').addEventListener('focus', () => {
  const list = loadHistory();
  if (list.length) document.getElementById('historyDropdown').style.display = 'flex';
});
document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) {
    document.getElementById('historyDropdown').style.display = 'none';
  }
});
document.getElementById('historyDropdown').addEventListener('click', e => {
  const del = e.target.closest('.chip-del');
  if (del) {
    e.stopPropagation();
    const phrase = del.dataset.phrase;
    saveHistory(loadHistory().filter(en => en.phrase !== phrase));
    renderHistory();
    if (!loadHistory().length) document.getElementById('historyDropdown').style.display = 'none';
    return;
  }
  const chip = e.target.closest('.history-chip');
  if (chip) {
    document.getElementById('searchInput').value = chip.dataset.phrase;
    updateClearBtn();
    document.getElementById('historyDropdown').style.display = 'none';
    doSearch();
  }
});

renderHistory();

// ---- Jisho result → FR definition ----
function buildFrDef(jishoData, word) {
  if (!jishoData || !jishoData.length) return 'Aucune définition trouvée dans Jisho.';
  const entry = jishoData[0];
  const senses = entry.senses || [];
  const defs = senses.flatMap(s => s.english_definitions || []).slice(0, 4);
  // We present English defs from Jisho directly (real app would call translation API)
  return defs.join(' / ') || 'Voir les sens ci-dessous.';
}

function buildSenses(jishoData) {
  if (!jishoData || !jishoData.length) return [];
  return (jishoData[0].senses || []).slice(0, 5).map(s => s.english_definitions.join(', '));
}

// Domaines (médecine, informatique, sport...) -> badge de couleur "domain"
const JISHO_DOMAIN_TAGS = new Set([
  'computing', 'Computing', 'medicine', 'Medicine', 'biology', 'Biology',
  'law', 'Law', 'linguistics', 'Linguistics', 'mathematics', 'Mathematics',
  'military', 'Military', 'music', 'Music', 'food, cooking', 'Food, Cooking',
  'sports', 'Sports', 'business', 'Business', 'finance', 'Finance',
  'sumo', 'Sumo', 'martial arts', 'Martial Arts', 'baseball', 'Baseball',
  'chemistry', 'Chemistry', 'physics', 'Physics', 'botany', 'Botany',
  'zoology', 'Zoology', 'astronomy', 'Astronomy', 'geology', 'Geology',
  'architecture', 'Architecture', 'electronics, elec. eng.', 'Electronics',
  'Buddhism', 'buddhism', 'Shinto', 'shinto', 'mahjong', 'Mahjong',
  'shogi', 'Shogi', 'go (game)', 'anatomy', 'Anatomy'
]);

// Usage/registre (familier, vulgaire, argot, archaïsme...) -> badge "usage"
const JISHO_USAGE_TAGS = new Set([
  'Usually written using kana alone', 'Word usually written using kana alone',
  'word usually written using kana alone', 'Usually written using kanji alone',
  'Word usually written using kanji alone', 'abbreviation', 'Abbreviation',
  'archaism', 'Archaism', 'rare', 'Rare', 'rare term', 'obsolete term',
  'colloquialism', 'Colloquialism', 'vulgar', 'Vulgar', 'derogatory', 'Derogatory',
  'slang', 'Slang', 'manga slang', 'Internet slang', 'net-speak', 'sensitive',
  'idiomatic expression', 'yojijukugo', 'proverb', 'onomatopoeic or mimetic word',
  'Honorific or respectful (sonkeigo) language', 'Humble (kenjougo) language',
  'Polite (teineigo) language', 'honorific or respectful (sonkeigo) language',
  'humble (kenjougo) language', 'polite (teineigo) language',
  'male term or language', 'male slang', 'female term or language',
  'child language', 'familiar language', 'formal or literary term',
  'literary or formal term', 'poetical term', 'dialect', 'historical term',
  'word usually written using kana alone, esp. in compounds'
]);

function jishoTagClass(originalTag) {
  if (JISHO_DOMAIN_TAGS.has(originalTag)) return 'domain';
  if (JISHO_USAGE_TAGS.has(originalTag)) return 'usage';
  return 'other';
}

// Comme buildSenses, mais conserve pour chaque sens ses propres attributs
// (parts_of_speech + tags/info), traduits en français et catégorisés par
// couleur — un même mot peut avoir des sens avec des natures grammaticales
// et des registres différents.
// Classe une nature grammaticale Jisho (en anglais) dans une catégorie
// utilisée pour la coloration des badges (nom, verbe, adjectif, etc.)
function posCategory(tag) {
  const t = (tag || '').toLowerCase();
  if (t.includes('verb')) return 'verb';
  if (t.includes('adject')) return 'adjective';
  if (t.includes('adverb')) return 'adverb';
  if (t.includes('expression') || t.includes('idiomatic') || t.includes('yojijukugo') || t.includes('proverb')) return 'expression';
  if (t.includes('noun') || t.includes('pronoun') || t.includes('numeric') || t.includes('counter')) return 'noun';
  return 'other';
}

function buildSensesDetailed(jishoData) {
  if (!jishoData || !jishoData.length) return [];
  return (jishoData[0].senses || []).slice(0, 8).map(s => {
    const pos = [...new Set(s.parts_of_speech || [])]
      .filter(p => p && p !== 'Wikipedia entry')
      .map(p => ({ label: translateJishoTag(p), cls: 'pos-' + posCategory(p) }));
    const extra = [...new Set([...(s.tags || []), ...(s.info || []), ...(s.restrictions || [])])]
      .map(t => ({ label: translateJishoTag(t), cls: jishoTagClass(t) }));
    return {
      def: (s.english_definitions || []).join(', '),
      pos,
      tags: extra
    };
  });
}

// Récupère les mots associés (collocations / dérivés) à partir des autres
// résultats Jisho renvoyés pour la même recherche, ex: 閲覧 -> 閲覧室, 閲覧者...
function buildCollocations(jishoData, word) {
  if (!jishoData || jishoData.length < 2 || !word) return [];
  return jishoData.slice(1)
    .filter(e => e.japanese?.[0]?.word && e.japanese[0].word !== word)
    .map(e => ({
      word: e.japanese[0].word,
      reading: e.japanese[0].reading || '',
      gloss: (e.senses?.[0]?.english_definitions || []).slice(0, 2).join(', '),
      entry: e
    }))
    .slice(0, 8);
}

// Ouvre une collocation directement dans l'onglet Définition, sans relancer
// une recherche/tokenisation sur la barre de recherche.
function openCollocation(entry) {
  const word = entry.japanese[0].word;
  const reading = entry.japanese[0].reading || '';
  jishoResults[word] = [entry];
  if (!tokensData.find(t => t.surface === word)) {
    tokensData = [...tokensData, { surface: word, reading, pos: '名詞', pos_detail: '', base: word }];
  }
  switchTab('def');
  selectWord(word);
}

const weblioCache = {};
let translationCache = {};
window.jisho.cacheLoad().then(saved => { translationCache = saved || {}; });

async function getWeblioFr(word) {
  if (translationCache[word]) return translationCache[word];

  let data = weblioCache[word];
  if (data === undefined) {
    data = await window.jisho.weblioDef(word);
    weblioCache[word] = data;
  }
  if (!data) return null;

  let html = '';

  if (data.reading) {
    html += `<div class="wb-reading">${data.reading}</div>`;
  }

  if (data.senses && data.senses.length) {
    const translated = await window.jisho.translateTexts(data.senses.map(s => s.text));
    const rateLimited = translated.some(t => t === '__RATE_LIMITED__');
    if (rateLimited) {
      // Don't cache rate-limit errors — let the user retry later
      return '__RATE_LIMITED__';
    }
    html += '<ol class="wb-senses">';
    data.senses.forEach((s, i) => {
      html += `<li>${translated[i] || s.text}`;
      if (s.examples) html += `<span class="wb-examples">${s.examples}</span>`;
      html += `</li>`;
    });
    html += '</ol>';
  } else if (data.plain) {
    const translated = await window.jisho.translateTexts([data.plain]);
    if (translated[0] === '__RATE_LIMITED__') {
      return '__RATE_LIMITED__';
    }
    html += `<div class="wb-plain">${translated[0] || data.plain}</div>`;
  }

  translationCache[word] = html || '__NOT_FOUND__';
  window.jisho.cacheSave(translationCache);
  return html || null;
}

// ---- Search ----
async function detectCompoundsByJisho(tokens) {
  const isNoun = t => t && t.pos === '名詞' && !t.isGrammar;
  const candidates = new Map();

  for (let i = 0; i < tokens.length - 1; i++) {
    if (!isNoun(tokens[i])) continue;
    // Essayer d'abord les triples (3 noms consécutifs)
    if (i + 2 < tokens.length && isNoun(tokens[i+1]) && isNoun(tokens[i+2])) {
      const s = tokens[i].surface + tokens[i+1].surface + tokens[i+2].surface;
      if (!candidates.has(s)) candidates.set(s, { i, length: 3 });
    }
    // Puis les paires
    if (isNoun(tokens[i+1])) {
      const s = tokens[i].surface + tokens[i+1].surface;
      if (!candidates.has(s)) candidates.set(s, { i, length: 2 });
    }
  }

  if (!candidates.size) return tokens;

  // Lookups Jisho en parallèle
  const lookups = await Promise.all(
    [...candidates.entries()].map(([surface, info]) =>
      window.jisho.search(surface).then(data => ({ surface, info, data }))
    )
  );

  // Construire la map de fusion : position → infos
  const mergeAt = new Map();
  for (const { surface, info, data } of lookups) {
    if (!data?.length) continue;
    const top = data[0];
    const topWord = top.japanese?.[0]?.word;
    if (topWord === surface || top.slug === surface) {
      const existing = mergeAt.get(info.i);
      if (!existing || info.length > existing.length)
        mergeAt.set(info.i, { length: info.length, surface, data });
    }
  }

  if (!mergeAt.size) return tokens;

  // Fusionner
  const result = [];
  const skip = new Set();
  for (let i = 0; i < tokens.length; i++) {
    if (skip.has(i)) continue;
    const merge = mergeAt.get(i);
    if (merge) {
      const slice = tokens.slice(i, i + merge.length);
      result.push({
        surface: merge.surface,
        reading: slice.map(t => t.reading).join(''),
        pos: '名詞',
        pos_detail: tokens[i].pos_detail,
        base: merge.surface,
      });
      jishoResults[merge.surface] = merge.data;
      for (let j = i + 1; j < i + merge.length; j++) skip.add(j);
    } else {
      result.push(tokens[i]);
    }
  }
  return result;
}

const LONG_TEXT_THRESHOLD_CHARS = 200;
const LONG_TEXT_THRESHOLD_TOKENS = 40;
const READING_MAX_LINES = 3;

function isSignificantToken(t) {
  return t.surface.length > 0 && t.pos !== '記号' &&
    !/^\n+$/.test(t.surface) &&
    !/^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(t.surface);
}

// Découpe les tokens en pages en mesurant le layout DOM réel.
// Rend tous les tokens invisiblement dans le conteneur, lit le offsetTop
// de chaque span pour détecter les sauts de ligne, puis regroupe en pages
// de maxLines lignes — s'adapte automatiquement à la largeur de la fenêtre.
function buildReadingPagesFromDOM(tokens, maxLines = READING_MAX_LINES) {
  const display = document.getElementById('readingTokensView');

  // Tokens sans les pseudo-tokens de saut de ligne
  const visibleTokens = tokens.filter(t => !/^\n/.test(t.surface));

  // Rendre tous les tokens invisiblement pour mesurer le layout
  display.style.display = '';
  display.style.visibility = 'hidden';
  display.innerHTML = visibleTokens.map(tok => {
    const isPunct = tok.pos === '記号' || /^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(tok.surface);
    if (isPunct) return `<span class="reading-punct">${tok.surface.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`;
    const ruby = rubyHtml(tok.surface, tok.reading && tok.reading !== tok.surface ? tok.reading : '');
    return `<span class="reading-token">${ruby}</span>`;
  }).join('');

  // Forcer le reflow pour avoir des mesures exactes
  void display.offsetHeight;

  // Grouper les éléments par ligne via offsetTop (tolérance 4px)
  const children = [...display.children];
  const lineGroups = [];
  let lastTop = -9999;
  children.forEach((el, i) => {
    const top = el.offsetTop;
    if (top - lastTop > 4) {
      lineGroups.push([i]);
      lastTop = top;
    } else {
      lineGroups[lineGroups.length - 1].push(i);
    }
  });

  // Restaurer l'état
  display.style.visibility = '';
  display.style.display = 'none';
  display.innerHTML = '';

  // Regrouper les lignes en pages de maxLines
  const pages = [];
  for (let i = 0; i < lineGroups.length; i += maxLines) {
    const indices = lineGroups.slice(i, i + maxLines).flat();
    const pageToks = indices.map(idx => visibleTokens[idx]).filter(Boolean);
    if (pageToks.length) pages.push(pageToks);
  }
  return pages.length ? pages : [visibleTokens];
}

// Rend un token en HTML (sans couleur, juste pour mesure).
function _tokToMeasureHtml(tok, flatIdx) {
  if (/^\n/.test(tok.surface)) return `<br>`;
  const isPunct = tok.pos === '記号' || /^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(tok.surface);
  if (isPunct) return `<span class="reading-punct" data-i="${flatIdx}">${tok.surface.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`;
  const ruby = rubyHtml(tok.surface, tok.reading && tok.reading !== tok.surface ? tok.reading : '');
  return `<span class="reading-token" data-i="${flatIdx}">${ruby}</span>`;
}

// Pagination par paragraphes avec mesure DOM unifiée.
// Rend TOUS les paragraphes en une seule passe pour avoir les offsetTop globaux,
// puis attribue chaque paragraphe à une page en accumulant les lignes visuelles.
function buildReadingPagesByParagraphs(lines, maxLines = READING_MAX_LINES) {
  const nonEmpty = lines.filter(l => l.length > 0);
  if (!nonEmpty.length) return [[]];

  // Aplatir tous les paragraphes avec des \n entre eux, en mémorisant où
  // commence chaque paragraphe dans la liste plate.
  const flatTokens = [];
  const paraStarts = [];
  nonEmpty.forEach((line, i) => {
    paraStarts.push(flatTokens.length);
    if (i > 0) flatTokens.push({ surface: '\n', pos: '記号', reading: '', base: '\n' });
    flatTokens.push(...line);
  });

  // Mesure en une seule passe
  const display = document.getElementById('readingTokensView');
  display.style.display = '';
  display.style.visibility = 'hidden';
  display.innerHTML = flatTokens.map((tok, i) => _tokToMeasureHtml(tok, i)).join('');
  void display.offsetHeight;

  // Construire la map offsetTop → numéro de ligne globale
  const spans = [...display.querySelectorAll('span[data-i]')];
  const seenTops = new Set();
  const sortedTops = [];
  spans.forEach(el => {
    const t = el.offsetTop;
    if (!seenTops.has(t)) { seenTops.add(t); sortedTops.push(t); }
  });
  sortedTops.sort((a, b) => a - b);
  const topToLine = new Map(sortedTops.map((t, i) => [t, i]));
  const tokIdxToLine = new Map();
  spans.forEach(el => tokIdxToLine.set(parseInt(el.dataset.i), topToLine.get(el.offsetTop) ?? 0));

  display.style.visibility = '';
  display.style.display = 'none';
  display.innerHTML = '';

  // Plage de lignes visuelles de chaque paragraphe (min/max dans le rendu global)
  const paraRanges = nonEmpty.map((line, i) => {
    const start = paraStarts[i] + (i > 0 ? 1 : 0); // sauter le \n
    let min = Infinity, max = -Infinity;
    for (let j = start; j < start + line.length; j++) {
      const ln = tokIdxToLine.get(j);
      if (ln !== undefined) { min = Math.min(min, ln); max = Math.max(max, ln); }
    }
    return { min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max };
  });

  // Remplissage glouton : ajouter des paragraphes tant que la page courante
  // ne dépasse pas maxLines lignes visuelles.
  const pages = [];
  let pageToks = [];
  let pageMinLine = paraRanges[0]?.min ?? 0;

  nonEmpty.forEach((line, i) => {
    const { min, max } = paraRanges[i];
    const linesUsed = max - pageMinLine + 1;
    if (pageToks.length > 0 && linesUsed > maxLines) {
      pages.push(pageToks);
      pageToks = [];
      pageMinLine = min;
    }
    if (pageToks.length > 0) pageToks.push({ surface: '\n', pos: '記号', reading: '', base: '\n' });
    pageToks.push(...line);
  });
  if (pageToks.length) pages.push(pageToks);

  return pages.length ? pages : [nonEmpty.flat()];
}

// Recalcule la pagination au redimensionnement (debounced)
let _readingResizeTimer;
window.addEventListener('resize', () => {
  if (!isLongTextMode || !tokensData.length) return;
  clearTimeout(_readingResizeTimer);
  _readingResizeTimer = setTimeout(() => {
    const prevPage = currentReadingPage;
    readingPages = readingLines.length > 1
      ? buildReadingPagesByParagraphs(readingLines)
      : buildReadingPagesFromDOM(tokensData);
    currentReadingPage = Math.min(prevPage, readingPages.length - 1);
    renderReadingPage(currentReadingPage);
    updateReadingPager();
  }, 250);
});

// Affiche les tokens d'une page précise dans la vue lecture.
function renderReadingPage(idx) {
  const display = document.getElementById('readingTokensView');
  const pageToks = readingPages[idx] || [];
  display.innerHTML = pageToks.map(tok => {
    if (/^\n/.test(tok.surface)) return '<br class="reading-para-sep">';
    const isPunct = tok.pos === '記号' || /^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(tok.surface);
    if (isPunct) return `<span class="reading-punct">${tok.surface.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`;
    const ruby = rubyHtml(tok.surface, tok.reading && tok.reading !== tok.surface ? tok.reading : '');
    const key = tok.base && tok.base !== '*' ? tok.base : tok.surface;
    const cached = translationCache[tok.surface];
    const colorClass = tok.isGrammar ? 'token-grammar'
      : cached && cached !== '__NOT_FOUND__' && cached !== '__RATE_LIMITED__' ? 'token-defined'
      : (searchedKeys.has(key) && (viewCounts[tok.surface] || 0) > 1 ? 'token-seen' : '');
    return `<span class="reading-token ${colorClass}" data-surface="${tok.surface.replace(/"/g,'&quot;')}">${ruby}</span>`;
  }).join('');
  display.onclick = (e) => {
    const el = e.target.closest('.reading-token');
    if (!el) return;
    const surface = el.dataset.surface;
    display.querySelectorAll('.reading-token.active').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    switchTab('def');
    selectWord(surface);
  };
}

function updateReadingPager() {
  const pager = document.getElementById('readingPager');
  if (!pager) return;
  const show = isLongTextMode && readingPages.length > 1;
  pager.style.display = show ? 'flex' : 'none';
  if (!show) return;
  document.getElementById('readingPagerPrev').disabled = currentReadingPage === 0;
  document.getElementById('readingPagerNext').disabled = currentReadingPage === readingPages.length - 1;
  document.getElementById('readingPagerInfo').textContent = `${currentReadingPage + 1} / ${readingPages.length}`;
}

async function loadPageDefinitions(tokens) {
  const significant = tokens.filter(isSignificantToken);
  for (const tok of significant) {
    const key = tok.base !== '*' ? tok.base : tok.surface;
    if (jishoResults[tok.surface]) {
      renderWordCard(tok, jishoResults[tok.surface], false);
    } else {
      renderWordCard(tok, null, true);
      let data = [];
      try { data = await window.jisho.search(key); } catch (e) {
        console.warn('[Jisho] Erreur pour', key, e);
      }
      jishoResults[tok.surface] = data || [];
      markSearched(key);
      renderWordCard(tok, jishoResults[tok.surface], false);
    }
    updateTokenColor(tok.surface);
  }
}

async function goToReadingPage(idx) {
  if (idx < 0 || idx >= readingPages.length) return;
  currentReadingPage = idx;
  renderReadingPage(idx);
  updateReadingPager();
  document.getElementById('wordList').innerHTML = '';
  await loadPageDefinitions(readingPages[idx] || []);
}

async function doSearch() {
  const phrase = document.getElementById('searchInput').value.trim();
  if (!phrase) return;
  currentPhrase = phrase;
  addToHistory(phrase);
  checkStreakUpdate();
  currentWord = null;
  jishoResults = {};
  tokensData = [];
  readingPages = [];
  currentReadingPage = 0;
  isLongTextMode = false;

  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('resultsContent').style.display = '';
  document.getElementById('detailContent').style.display = 'none';
  document.getElementById('detailEmpty').style.display = '';
  document.getElementById('tokensRow').innerHTML = '<span style="color:var(--text3);font-size:13px">Analyse en cours…</span>';
  document.getElementById('wordList').innerHTML = '';
  document.getElementById('grammarDetected').style.display = 'none';
  document.getElementById('grammarDetected').innerHTML = '';

  const rawTokens = await window.jisho.tokenize(phrase);

  // Détecter si texte long AVANT la détection des composés (coûteuse)
  const significantRaw = rawTokens.filter(isSignificantToken);
  isLongTextMode = phrase.replace(/\s/g, '').length > LONG_TEXT_THRESHOLD_CHARS ||
    significantRaw.length > LONG_TEXT_THRESHOLD_TOKENS;

  // Pour les textes longs, on saute la détection de composés (trop coûteuse)
  const tokens = isLongTextMode ? rawTokens : await detectCompoundsByJisho(rawTokens);
  tokensData = tokens;

  readingLines = [[]];
  for (const tok of tokens) {
    if (/^\n/.test(tok.surface)) {
      if (readingLines[readingLines.length - 1].length > 0) readingLines.push([]);
    } else {
      readingLines[readingLines.length - 1].push(tok);
    }
  }
  readingLines = readingLines.filter(l => l.length > 0);

  tokens.forEach(tok => {
    if (isSignificantToken(tok)) incrementViewCount(tok.surface);
  });

  renderTokens(tokens);

  if (isLongTextMode) {
    // Mode long texte : pagination + chargement lazy par page
    // Si le texte a des sauts de ligne explicites → pagination par paragraphes
    // Sinon → mesure DOM (1 long paragraphe)
    readingPages = readingLines.length > 1
      ? buildReadingPagesByParagraphs(readingLines)
      : buildReadingPagesFromDOM(tokens);
    setTokenDisplayMode('reading');
    renderReadingPage(0);
    updateReadingPager();
    await loadPageDefinitions(readingPages[0] || []);
  } else {
    // Mode court : comportement normal
    renderReadingTokens();
    const rowCount = measureChipRows();
    setTokenDisplayMode((readingLines.length > 3 || rowCount > 3) ? 'reading' : 'chips');
    const significant = tokens.filter(isSignificantToken);
    for (const tok of significant) {
      const key = tok.base !== '*' ? tok.base : tok.surface;
      if (!jishoResults[tok.surface]) {
        renderWordCard(tok, null, true);
        let data = [];
        try { data = await window.jisho.search(key); } catch (e) {
          console.warn('[Jisho] Erreur de recherche pour', key, e);
        }
        jishoResults[tok.surface] = data || [];
        markSearched(key);
        renderWordCard(tok, jishoResults[tok.surface], false);
      }
      updateTokenColor(tok.surface);
    }
  }
  detectGrammarInPhrase(phrase, tokens);
}

async function detectGrammarInPhrase(phrase, tokens) {
  let cards;
  try { cards = await window.jisho.grammarList(); } catch { return; }
  if (!cards.length) return;

  // Surface complète des tokens pour la détection
  const surfaces = tokens.map(t => t.surface).join('');
  const bases = tokens.map(t => t.base && t.base !== '*' ? t.base : t.surface).join('');

  const matches = [];
  for (const card of cards) {
    // Nettoyer le titre : enlever 〜 ～ et espaces, puis chercher dans la phrase
    const raw = card.title.replace(/[〜～]/g, '').trim();
    if (!raw) continue;
    if (phrase.includes(raw) || surfaces.includes(raw) || bases.includes(raw)) {
      matches.push(card);
    }
  }
  if (!matches.length) return;

  const el = document.getElementById('grammarDetected');
  el.innerHTML = `
    <div class="grammar-detected-label">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      Point${matches.length > 1 ? 's' : ''} de grammaire détecté${matches.length > 1 ? 's' : ''}
    </div>
    <div class="grammar-detected-chips">
      ${matches.map(c => `<button class="grammar-detected-chip" data-id="${c.id}">${c.title}${c.jlpt ? ` <span class="gdc-jlpt jlpt-badge ${c.jlpt}">${c.jlpt.replace('jlpt-','').toUpperCase()}</span>` : ''}</button>`).join('')}
    </div>`;
  el.style.display = '';

  el.querySelectorAll('.grammar-detected-chip').forEach(btn => {
    btn.addEventListener('click', async () => {
      const card = (await window.jisho.grammarList()).find(c => c.id === btn.dataset.id);
      if (!card) return;
      openGrammarModal();
      openGrammarViewer(card);
    });
  });
}

function updateTokenColor(surface) {
  const tok = tokensData.find(t => t.surface === surface)
    || readingLines.flat().find(t => t.surface === surface);
  const key = tok && tok.base !== '*' ? tok.base : surface;
  const cached = translationCache[surface];
  const colorClass = cached && cached !== '__NOT_FOUND__' && cached !== '__RATE_LIMITED__'
    ? 'token-defined'
    : (searchedKeys.has(key) && (viewCounts[surface] || 0) > 1 ? 'token-seen' : '');

  const el = document.querySelector(`.token[data-surface="${CSS.escape(surface)}"]`);
  if (el) {
    el.classList.remove('token-seen', 'token-defined');
    if (colorClass) el.classList.add(colorClass);
  }
  document.querySelectorAll(`.reading-token[data-surface="${CSS.escape(surface)}"]`).forEach(rel => {
    rel.classList.remove('token-seen', 'token-defined');
    if (colorClass) rel.classList.add(colorClass);
  });
}

function renderTokens(tokens) {
  const row = document.getElementById('tokensRow');
  row.innerHTML = '';
  tokens.forEach(tok => {
    if (/^\n+$/.test(tok.surface)) {
      const br = document.createElement('div');
      br.style.flexBasis = '100%';
      br.style.height = '0';
      row.appendChild(br);
      return;
    }
    const isPunct = tok.pos === '記号' || /^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(tok.surface);
    if (isPunct) {
      const span = document.createElement('span');
      span.className = 'token-punct';
      span.textContent = tok.surface;
      row.appendChild(span);
      return;
    }
    const key = tok.base !== '*' ? tok.base : tok.surface;
    const div = document.createElement('div');
    const cached = translationCache[tok.surface];
    const tokenCls = tok.isGrammar ? ' token-grammar'
      : (cached && cached !== '__NOT_FOUND__') ? ' token-defined'
      : (searchedKeys.has(key) && (viewCounts[tok.surface] || 0) > 1) ? ' token-seen' : '';
    div.className = 'token' + tokenCls;
    div.dataset.surface = tok.surface;
    const reading = tok.reading && tok.reading !== tok.surface ? tok.reading : '';
    const pos = posLabel(tok.pos, tok.pos_detail);
    const count = viewCounts[tok.surface] || 0;
    div.innerHTML = `
      <span class="ja">${rubyHtml(tok.surface, reading)}</span>
      <span class="pos-badge">${pos}</span>
      ${count > 0 ? `<span class="token-badge">${count}</span>` : ''}
    `;
    div.addEventListener('click', () => selectWord(tok.surface));
    row.appendChild(div);
  });
}

function renderWordCard(tok, data, loading) {
  const list = document.getElementById('wordList');
  const id = 'card-' + tok.surface.replace(/[^\w]/g, '_') + Math.random().toString(36).slice(2,5);

  // Remove loading placeholder if exists
  const existing = list.querySelector(`[data-surface="${CSS.escape(tok.surface)}"]`);
  if (existing) existing.remove();

  const div = document.createElement('div');
  div.dataset.surface = tok.surface;

  if (loading) {
    div.className = 'loading-card';
    div.innerHTML = `<span style="opacity:.5">◌</span> ${tok.surface} — recherche…`;
    list.appendChild(div);
    return;
  }

  div.className = 'word-card';
  const sensesDetailed = buildSensesDetailed(data);
  const reading = tok.reading && tok.reading !== tok.surface ? tok.reading : '';

  const isCommon = data?.[0]?.is_common;
  const jlptLevels = data?.[0]?.jlpt || [];
  const jlptBadge = jlptLevels.length
    ? `<span class="jlpt-badge jlpt-${jlptLevels[0].replace('jlpt-','').toLowerCase()}">${jlptLevels[0].replace('jlpt-','').toUpperCase()}</span>`
    : '';
  const commonBadge = isCommon ? `<span class="tag common">Commun</span>` : '';
  const topBadges = (jlptBadge || commonBadge) ? `<div class="tags">${commonBadge}${jlptBadge}</div>` : '';

  const renderSense = (s, i, extraClass) => {
    const badges = [...s.pos, ...s.tags];
    return `<li class="sense${extraClass ? ' ' + extraClass : ''}"${extraClass ? ' style="display:none"' : ''}>
      <span class="sn">${i+1}.</span> ${s.def}
      ${badges.length ? `<div class="sense-tags">${badges.map(t => `<span class="sense-tag sense-tag-${t.cls}">${t.label}</span>`).join('')}</div>` : ''}
    </li>`;
  };

  let sensesHtml;
  if (!sensesDetailed.length) {
    sensesHtml = `<li class="sense"><span class="sn">—</span> Aucun résultat trouvé sur Jisho.</li>`;
  } else {
    const visible = sensesDetailed.slice(0, 3).map((s, i) => renderSense(s, i)).join('');
    const hiddenCount = sensesDetailed.length - 3;
    if (hiddenCount > 0) {
      const hidden = sensesDetailed.slice(3).map((s, i) => renderSense(s, i + 3, 'senses-hidden')).join('');
      sensesHtml = `${visible}${hidden}
        <li class="sense-more"><button class="senses-more-btn" type="button">Voir plus (${hiddenCount})</button></li>`;
    } else {
      sensesHtml = visible;
    }
  }

  // Mots associés / collocations (autres résultats Jisho liés au même mot)
  const key = tok.base !== '*' ? tok.base : tok.surface;
  const colloc = buildCollocations(data, key);
  const collocHtml = colloc.length ? `
    <div class="colloc-list">
      ${colloc.map((c, idx) => `
        <button class="colloc-chip" data-idx="${idx}">
          <span class="colloc-word">${rubyHtml(c.word, c.reading)}</span>
          ${c.gloss ? `<span class="colloc-gloss">${c.gloss}</span>` : ''}
        </button>
      `).join('')}
    </div>
  ` : '';

  div.innerHTML = `
    <div class="wch">
      <span class="wja">${rubyHtml(tok.surface, reading)}</span>
      ${reading ? `<span class="wkana">${toHiragana(reading)}</span>` : ''}
      <button class="grammar-add-btn" title="Créer une fiche grammaire pour ce mot">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="13" height="13"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
      </button>
    </div>
    ${topBadges}
    <ul class="senses">${sensesHtml}</ul>
    ${collocHtml}
  `;
  div.addEventListener('click', () => selectWord(tok.surface));
  const moreBtn = div.querySelector('.senses-more-btn');
  if (moreBtn) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      div.querySelectorAll('.senses-hidden').forEach(li => { li.style.display = ''; li.classList.remove('senses-hidden'); });
      moreBtn.closest('.sense-more').remove();
    });
  }
  if (colloc.length) {
    div.querySelectorAll('.colloc-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openCollocation(colloc[parseInt(btn.dataset.idx, 10)].entry);
      });
    });
  }
  div.querySelector('.grammar-add-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    openGrammarForWord(tok);
  });
  list.appendChild(div);
}

// Ouvre la fiche grammaire en pré-remplissant le titre avec le mot et
// l'exemple avec la phrase recherchée (la traduction se fait via le
// bouton "Traduire (DeepL)" dans l'éditeur).
function openGrammarForWord(tok) {
  const jp = currentPhrase || tok.surface;
  openGrammarModal();
  openGrammarEditor(null, { title: tok.surface, examples: [{ jp, fr: '' }] });
}

// ---- Select word ----
async function selectWord(surface) {
  currentWord = surface;

  document.querySelectorAll('.token').forEach(t => t.classList.toggle('active', t.dataset.surface === surface));
  document.querySelectorAll('.word-card').forEach(c => c.classList.toggle('active', c.dataset.surface === surface));

  document.getElementById('detailEmpty').style.display = 'none';
  document.getElementById('detailContent').style.display = '';

  const tok = tokensData.find(t => t.surface === surface) || { surface, reading: surface, pos: '', pos_detail: '', base: surface };
  const lookupKey = tok.base && tok.base !== '*' && tok.base !== surface ? tok.base : surface;
  const data = jishoResults[surface] || [];

  // Store reading for TTS (prefer Jisho reading, fallback to kuromoji)
  const jishoReading = data[0]?.japanese?.[0]?.reading;
  currentReading = jishoReading || (tok.reading && tok.reading !== surface ? toHiragana(tok.reading) : surface);

  // Show surface form + base form if conjugated
  const wordEl = document.getElementById('dWord');
  wordEl.textContent = surface;
  if (lookupKey !== surface) {
    wordEl.innerHTML = `${surface} <span style="font-size:18px;color:var(--text3);font-weight:400">(${lookupKey})</span>`;
  }
  const reading = tok.reading && tok.reading !== surface ? toHiragana(tok.reading) : '';
  document.getElementById('dKana').textContent = reading ? `${reading} • ${posLabel(tok.pos, tok.pos_detail)}` : posLabel(tok.pos, tok.pos_detail);

  // JLPT level
  const jlptEl = document.getElementById('dJlpt');
  const jlptLevels = data[0]?.jlpt || [];
  if (jlptLevels.length) {
    const lvl = jlptLevels[0].replace('jlpt-', '').toUpperCase();
    jlptEl.style.display = '';
    jlptEl.innerHTML = `<span class="jlpt-badge jlpt-${lvl.toLowerCase()}">${lvl}</span>`;
  } else {
    jlptEl.style.display = 'none';
  }

  const senses = buildSenses(data);
  document.getElementById('dSenses').innerHTML = senses.map((s, i) => `<li class="sense"><span class="sn">${i+1}.</span> ${s}</li>`).join('') || '<li class="sense"><span class="sn">—</span> Aucun résultat</li>';

  const frEl = document.getElementById('frDef');
  const cachedFr = translationCache[surface] || translationCache[lookupKey];
  if (cachedFr === '__NOT_FOUND__') {
    frEl.textContent = 'Aucune définition Weblio trouvée.';
  } else if (cachedFr) {
    frEl.innerHTML = cachedFr;
  } else {
    frEl.textContent = 'Chargement Weblio…';
    const frHtml = await getWeblioFr(lookupKey);
    // Propager le résultat sur la forme de surface aussi pour updateTokenColor
    if (frHtml && frHtml !== '__RATE_LIMITED__' && lookupKey !== surface) {
      translationCache[surface] = frHtml;
      window.jisho.cacheSave(translationCache);
    }
    if (frHtml === '__RATE_LIMITED__') {
      frEl.innerHTML = `<div class="wb-error">⚠️ Google Translate est temporairement bloqué. Réessaie dans quelques heures ou active DeepL.</div>`;
    } else if (frHtml) {
      frEl.innerHTML = frHtml;
      updateTokenColor(surface);
    } else {
      frEl.textContent = 'Aucune définition Weblio trouvée.';
      updateTokenColor(surface);
    }
  }

  // Highlight in context
  const escaped = surface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ctx = currentPhrase.replace(new RegExp(escaped, 'g'), `<span class="hl">${surface}</span>`);
  document.getElementById('dCtx').innerHTML = ctx;

  // Check if saved (check both surface and base form)
  const isSaved = await window.jisho.vocabHas(lookupKey) || await window.jisho.vocabHas(surface);
  updateAddBtn(isSaved);
  if (isSaved) savedWords[lookupKey] = true;
  else { delete savedWords[lookupKey]; delete savedWords[surface]; }
}

function gramNote(tok) {
  const notes = {
    '助詞': `Particule grammaticale — ${tok.surface} est un marqueur fonctionnel qui indique le rôle syntaxique du mot précédent dans la phrase.`,
    '動詞': `Verbe — forme : ${tok.base !== '*' ? tok.base : tok.surface}. Les verbes japonais se placent en fin de proposition.`,
    '形容詞': `Adjectif en い — se conjugue directement et peut précéder un nom ou conclure une phrase comme prédicat.`,
    '形容動詞': `Adjectif en な — suit le nom avec な en position attributive, prend la terminaison だ/です en position prédicative.`,
    '名詞': `Nom — peut être suivi d'une particule pour indiquer son rôle grammatical (が sujet, を objet, に cible…)`,
    '代名詞': `Pronom — remplace un nom dans la phrase. Les pronoms personnels japonais indiquent souvent le registre de langue.`,
  };
  return notes[tok.pos] || '';
}

// ---- Add/Remove vocab ----
async function toggleSave() {
  if (!currentWord) return;
  const tok = tokensData.find(t => t.surface === currentWord) || {};
  const saveWord = tok.base && tok.base !== '*' && tok.base !== currentWord ? tok.base : currentWord;
  const isSaved = await window.jisho.vocabHas(saveWord) || await window.jisho.vocabHas(currentWord);
  if (isSaved) {
    await window.jisho.vocabRemove(saveWord);
    await window.jisho.vocabRemove(currentWord);
    delete savedWords[saveWord];
    delete savedWords[currentWord];
    updateAddBtn(false);
    showToast(`${saveWord} retiré du vocabulaire`);
  } else {
    const data = jishoResults[currentWord] || jishoResults[saveWord] || [];
    const frDef = buildFrDef(data, saveWord);

    // Build phrase HTML with furigana + word highlighted
    const phraseHtml = tokensData.map(t => {
      const html = rubyHtml(t.surface, t.reading && t.reading !== t.surface ? t.reading : '');
      return t.surface === currentWord
        ? `<b style="color:#C0392B">${html}</b>`
        : html;
    }).join('');

    // Get Weblio definition (strip HTML for plain text fallback)
    const weblioHtml = translationCache[currentWord] && translationCache[currentWord] !== '__NOT_FOUND__'
      ? translationCache[currentWord] : '';

    const jishoSenses = buildSenses(data).slice(0, 4);

    await window.jisho.vocabAdd({
      word: saveWord,
      reading: tok.reading ? toHiragana(tok.reading) : '',
      meaning_fr: frDef,
      source_phrase: currentPhrase,
      phrase_html: phraseHtml,
      weblio_html: weblioHtml,
      jisho_senses: jishoSenses,
      jlpt: data[0]?.jlpt?.[0] || null
    });
    savedWords[saveWord] = true;
    updateAddBtn(true);
    showToast(`${saveWord} ajouté au vocabulaire`);
  }
  document.getElementById('savedCount').textContent = Object.keys(savedWords).length;
  // Refresh count from DB
  const list = await window.jisho.vocabList();
  document.getElementById('savedCount').textContent = list.length;
}

function updateAddBtn(saved) {
  const btn = document.getElementById('addBtn');
  if (saved) {
    btn.className = 'add-btn saved';
    btn.title = 'Enregistré dans le vocabulaire';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" width="14" height="14"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
  } else {
    btn.className = 'add-btn';
    btn.title = 'Ajouter au vocabulaire';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
  }
}

// ---- Tabs ----
function switchTab(t) {
  activeTab = t;
  document.getElementById('tabDef').classList.toggle('active', t === 'def');
  document.getElementById('tabSaved').classList.toggle('active', t === 'saved');
  document.getElementById('tabHistory').classList.toggle('active', t === 'history');
  document.getElementById('tabYoutube').classList.toggle('active', t === 'youtube');
  document.getElementById('viewDef').style.display = t === 'def' ? '' : 'none';
  document.getElementById('viewSaved').style.display = t === 'saved' ? '' : 'none';
  document.getElementById('viewHistory').style.display = t === 'history' ? '' : 'none';
  document.getElementById('viewYoutube').style.display = t === 'youtube' ? '' : 'none';
  if (t === 'saved') renderSaved();
  if (t === 'history') renderHistoryPanel();
}
window.switchTab = switchTab;
window.toggleSave = toggleSave;

async function renderSaved() {
  const list = await window.jisho.vocabList();
  document.getElementById('savedCount').textContent = list.length;
  const el = document.getElementById('savedList');

  const unimported = list.filter(r => !r.anki_imported);
  const ankiBtn = document.getElementById('ankiImportBtn');
  ankiBtn.style.display = unimported.length ? 'flex' : 'none';
  document.getElementById('ankiCount').textContent = unimported.length;

  if (!list.length) {
    el.innerHTML = `<div class="saved-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="28" height="28"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg><span>Aucun mot enregistré</span><span style="font-size:11px">Recherchez une phrase et ajoutez des mots</span></div>`;
    return;
  }
  el.innerHTML = list.map(row => `
    <div class="saved-item">
      <div class="si-main" data-word="${row.word.replace(/"/g,'&quot;')}" style="cursor:pointer;flex:1;min-width:0">
        <span class="si-word">${row.word}</span>
        <span class="si-kana">${toHiragana(row.reading || '')}</span>
        <span class="anki-dot ${row.anki_imported ? 'anki-dot-done' : 'anki-dot-pending'}" title="${row.anki_imported ? 'Importé dans Anki' : 'Non importé'}"></span>
        <div class="si-ctx">${row.source_phrase || ''}</div>
      </div>
      <button class="si-del" data-word="${row.word.replace(/"/g,'&quot;')}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
      </button>
    </div>
  `).join('');
}
window.removeSaved = async function(word) {
  await window.jisho.vocabRemove(word);
  showToast(`${word} supprimé`);
  renderSaved();
};

// ---- Stats ----
async function renderStats() {
  const el = document.getElementById('viewStats');
  const vocab = await window.jisho.vocabList();
  const history = JSON.parse(localStorage.getItem('search_history') || '[]');
  const searchedKeys = new Set(JSON.parse(localStorage.getItem('searched_keys') || '[]'));
  const viewCounts = JSON.parse(localStorage.getItem('view_counts') || '{}');

  // Vocab metrics
  const total = vocab.length;
  const imported = vocab.filter(w => w.anki_imported).length;
  const pending = total - imported;
  const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const recentCount = vocab.filter(w => w.added_at && new Date(w.added_at).getTime() >= sevenDaysAgo).length;

  const JLPT_LEVELS = ['jlpt-n1', 'jlpt-n2', 'jlpt-n3', 'jlpt-n4', 'jlpt-n5'];
  const JLPT_LABELS = { 'jlpt-n1': 'N1', 'jlpt-n2': 'N2', 'jlpt-n3': 'N3', 'jlpt-n4': 'N4', 'jlpt-n5': 'N5' };
  const jlptCounts = {};
  JLPT_LEVELS.forEach(l => { jlptCounts[l] = 0; });
  jlptCounts['unknown'] = 0;
  vocab.forEach(w => {
    const lvl = w.jlpt && JLPT_LEVELS.includes(w.jlpt) ? w.jlpt : 'unknown';
    jlptCounts[lvl]++;
  });

  // History metrics
  const totalSearches = history.length;
  const uniqueWords = searchedKeys.size;
  const dayMap = {};
  history.forEach(h => {
    const d = h.date ? h.date.slice(0, 10) : null;
    if (d) dayMap[d] = (dayMap[d] || 0) + 1;
  });
  const topDays = Object.entries(dayMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // View counts (exclude particles and the verb する/its conjugations)
  const PARTICLES = new Set(['は','が','を','に','で','と','も','の','へ','や','から','まで','より','など','ね','よ','わ','か','し','ば','ので','のに','たり','れる','られる','せる','させる']);
  const SURU_FORMS = new Set(['する','します','した','して','した','します','しません','しなかった','しない','していた','している','していて','すれば','すると','しよう','せよ','しろ','され','される','されます','された','されている','されて']);
  const topViewed = Object.entries(viewCounts)
    .filter(([word]) => !PARTICLES.has(word) && !SURU_FORMS.has(word))
    .sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Kanji metrics
  const isKanji = c => c >= '一' && c <= '鿿' || c >= '㐀' && c <= '䶿';
  const kanjiSeen = new Set();
  history.forEach(h => { if (h.phrase) [...h.phrase].filter(isKanji).forEach(k => kanjiSeen.add(k)); });
  const kanjiInList = new Set();
  vocab.forEach(w => { if (w.word) [...w.word].filter(isKanji).forEach(k => kanjiInList.add(k)); });

  // Streak (consecutive active days, counting today or yesterday as the anchor)
  const streak = computeStreak(dayMap);

  // Heatmap annuelle navigable (style GitHub/Anki)
  let _heatmapYearOffset = 0;

  function buildHeatmap(map, yearOffset) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const year = today.getFullYear() + yearOffset;
    const isCurrentYear = yearOffset === 0;

    // Début : lundi de la semaine contenant le 1er janvier
    const jan1 = new Date(year, 0, 1);
    const startDow = (jan1.getDay() + 6) % 7; // lundi=0
    const start = new Date(jan1); start.setDate(jan1.getDate() - startDow);

    // Fin : dimanche de la semaine contenant le 31 décembre
    const dec31 = new Date(year, 11, 31);
    const endDow = (dec31.getDay() + 6) % 7;
    const end = new Date(dec31); end.setDate(dec31.getDate() + (6 - endDow));

    const totalDays = Math.round((end - start) / 86400000) + 1;
    const weeks = totalDays / 7;

    const vals = Object.entries(map)
      .filter(([k]) => k.startsWith(`${year}-`))
      .map(([, v]) => v);
    const maxVal = Math.max(1, ...vals);
    const yearTotal = vals.reduce((s, v) => s + v, 0);

    function level(v) {
      if (!v) return 0;
      const r = v / maxVal;
      if (r > 0.75) return 4; if (r > 0.5) return 3;
      if (r > 0.25) return 2; return 1;
    }

    // Labels des mois (positionnés sur la colonne de semaine)
    const monthStarts = [];
    let cols = '';
    for (let w = 0; w < weeks; w++) {
      const weekStart = new Date(start); weekStart.setDate(start.getDate() + w * 7);
      // Détecter début de mois dans cette colonne
      for (let d = 0; d < 7; d++) {
        const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
        if (day.getDate() === 1 && day.getFullYear() === year) {
          monthStarts.push({ w, label: day.toLocaleDateString('fr-FR', { month: 'short' }) });
          break;
        }
      }

      let col = '';
      for (let d = 0; d < 7; d++) {
        const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
        const key = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
        const outOfYear = day.getFullYear() !== year;
        const future = day > today;
        const v = map[key] || 0;
        const lvl = (outOfYear || future) ? -1 : level(v);
        const label = day.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
        const tip = (!outOfYear && !future) ? `title="${label} — ${v} recherche${v !== 1 ? 's' : ''}"` : '';
        col += `<div class="heatmap-cell${outOfYear ? ' heatmap-cell--other' : ''}${future ? ' heatmap-cell--future' : ''}" data-level="${lvl}" ${tip}></div>`;
      }
      cols += `<div class="heatmap-col">${col}</div>`;
    }

    const CELL = 11; // cell width + gap
    const monthLabels = monthStarts.map(m =>
      `<span class="heatmap-month" style="left:${m.w * CELL}px">${m.label}</span>`
    ).join('');

    const DOW = ['L','M','M','J','V','S','D'];
    const dowLabels = DOW.map((l, i) =>
      i % 2 === 0 ? `<span class="heatmap-dow">${l}</span>` : '<span class="heatmap-dow"></span>'
    ).join('');

    return `
      <div class="heatmap-nav">
        <button class="heatmap-nav-btn" id="heatmapPrev" title="Année précédente">‹</button>
        <button class="heatmap-nav-btn heatmap-nav-today" id="heatmapToday" title="Aujourd'hui"${isCurrentYear ? ' disabled' : ''}>T</button>
        <button class="heatmap-nav-btn" id="heatmapNext" title="Année suivante"${isCurrentYear ? ' disabled' : ''}>›</button>
        <span class="heatmap-nav-label">
          <span class="heatmap-nav-year">${year}</span>
          <span class="heatmap-nav-count">${yearTotal} recherche${yearTotal !== 1 ? 's' : ''}</span>
        </span>
      </div>
      <div class="heatmap-wrap">
        <div class="heatmap-dow-col">${dowLabels}</div>
        <div class="heatmap-right">
          <div class="heatmap-months" style="position:relative;height:14px">${monthLabels}</div>
          <div class="heatmap-grid">${cols}</div>
        </div>
      </div>
      <div class="heatmap-legend">
        <span>Moins</span>
        <div class="heatmap-cell" data-level="0"></div>
        <div class="heatmap-cell" data-level="1"></div>
        <div class="heatmap-cell" data-level="2"></div>
        <div class="heatmap-cell" data-level="3"></div>
        <div class="heatmap-cell" data-level="4"></div>
        <span>Plus</span>
      </div>`;
  }

  function refreshHeatmap() {
    const wrap = document.getElementById('statsHeatmapWrap');
    if (!wrap) return;
    wrap.innerHTML = buildHeatmap(dayMap, _heatmapYearOffset);
    wrap.querySelector('#heatmapPrev').addEventListener('click', () => { _heatmapYearOffset--; refreshHeatmap(); });
    wrap.querySelector('#heatmapNext')?.addEventListener('click', () => { _heatmapYearOffset++; refreshHeatmap(); });
    wrap.querySelector('#heatmapToday')?.addEventListener('click', () => { _heatmapYearOffset = 0; refreshHeatmap(); });
  }

  function statBar(value, max, cssClass) {
    const pct = max > 0 ? Math.round((value / max) * 100) : 0;
    return `<div class="stat-bar-track"><div class="stat-bar-fill ${cssClass || ''}" style="width:${pct}%"></div></div>`;
  }

  function jlptBars() {
    return JLPT_LEVELS.map(lvl => {
      const count = jlptCounts[lvl];
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return `
        <div class="stat-bar-row">
          <span class="jlpt-badge ${lvl}">${JLPT_LABELS[lvl]}</span>
          <div class="stat-bar-track stat-bar-track--flex">
            <div class="stat-bar-fill stat-bar-fill--jlpt ${lvl}" style="width:${pct}%"></div>
          </div>
          <span class="stat-bar-val">${count}</span>
        </div>`;
    }).join('') + (jlptCounts['unknown'] > 0 ? `
        <div class="stat-bar-row">
          <span class="jlpt-badge jlpt-unknown">?</span>
          <div class="stat-bar-track stat-bar-track--flex">
            <div class="stat-bar-fill" style="width:${total > 0 ? Math.round(jlptCounts['unknown']/total*100) : 0}%;background:var(--border2)"></div>
          </div>
          <span class="stat-bar-val">${jlptCounts['unknown']}</span>
        </div>` : '');
  }

  el.innerHTML = `
    <div class="stats-section">
      <div class="streak-row">
        <div class="streak-flame ${streak > 0 ? 'streak-flame--active' : ''}">
          <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28"><path d="M12 2c1 3-3 4-3 8a3 3 0 0 0 6 0c0-1-.5-2-1-2.5 2 0 4 2 4 5.5a6 6 0 0 1-12 0C6 8 9 6 12 2z"/></svg>
        </div>
        <div>
          <div class="streak-num">${streak} jour${streak === 1 ? '' : 's'}</div>
          <div class="streak-label">${streak > 0 ? 'de série en cours' : 'Pas de série — cherchez un mot aujourd\'hui !'}</div>
        </div>
      </div>
      <div class="stat-subsection-title">Activité quotidienne</div>
      <div id="statsHeatmapWrap"></div>
    </div>

    <div class="stats-section">
      <div class="stats-section-title">Vocabulaire</div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-num">${total}</div>
          <div class="stat-card-label">mots enregistrés</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${recentCount}</div>
          <div class="stat-card-label">ajoutés cette semaine</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${imported}</div>
          <div class="stat-card-label">exportés Anki</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${pending}</div>
          <div class="stat-card-label">en attente Anki</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${kanjiInList.size}</div>
          <div class="stat-card-label">kanji différents dans ma liste</div>
        </div>
      </div>
      ${total > 0 ? `
      <div class="stat-subsection-title">Distribution JLPT</div>
      <div class="stat-jlpt-bars">${jlptBars()}</div>
      ` : ''}
    </div>

    <div class="stats-section">
      <div class="stats-section-title">Recherche</div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-num">${totalSearches}</div>
          <div class="stat-card-label">phrases recherchées</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${uniqueWords}</div>
          <div class="stat-card-label">mots uniques vus</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-num">${kanjiSeen.size}</div>
          <div class="stat-card-label">kanji différents rencontrés</div>
        </div>
      </div>
      ${topDays.length > 0 ? `
      <div class="stat-subsection-title">Jours les plus actifs</div>
      <div class="stat-list">
        ${topDays.map(([d, n]) => {
          const dateObj = new Date(d);
          const label = dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
          return `<div class="stat-list-row">
            <span class="stat-list-label">${label}</span>
            ${statBar(n, topDays[0][1], 'stat-bar-fill--accent')}
            <span class="stat-bar-val">${n}</span>
          </div>`;
        }).join('')}
      </div>
      ` : ''}
    </div>

    ${topViewed.length > 0 ? `
    <div class="stats-section">
      <div class="stats-section-title">Mots les plus consultés</div>
      <div class="stat-list">
        ${topViewed.map(([word, count]) => `
          <div class="stat-list-row">
            <span class="stat-list-label stat-list-label--word">${word}</span>
            ${statBar(count, topViewed[0][1], 'stat-bar-fill--accent')}
            <span class="stat-bar-val">${count}×</span>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    ${total === 0 && totalSearches === 0 ? `
    <div class="saved-empty" style="height:200px">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="28" height="28"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>
      <span>Pas encore de données</span>
      <span style="font-size:11px">Faites des recherches et enregistrez des mots</span>
    </div>
    ` : ''}
  `;
  _heatmapYearOffset = 0;
  refreshHeatmap();
}

// ---- Audio pronunciation ----
const audioBtnEl = document.getElementById('audioBtn');
async function speakWord(text, reading) {
  if (!text) return;
  audioBtnEl.disabled = true;
  try {
    const dataUrl = await window.jisho.ttsFetchAudio(text, reading || text);
    if (dataUrl) {
      const audio = new Audio(dataUrl);
      await audio.play();
    } else {
      console.warn('[TTS] Pas d\'audio pour:', text, reading);
    }
  } catch(e) {
    console.error('[TTS] Erreur:', e);
  } finally {
    audioBtnEl.disabled = false;
  }
}

document.getElementById('audioBtn').addEventListener('click', () => {
  if (!currentWord) return;
  speakWord(currentWord, currentReading);
});

const phraseAudioBtnEl = document.getElementById('phraseAudioBtn');
let _phraseAudio = null;

phraseAudioBtnEl.addEventListener('click', async () => {
  // Si un audio est en cours → stop
  if (_phraseAudio && !_phraseAudio.paused) {
    _phraseAudio.pause();
    _phraseAudio.currentTime = 0;
    _phraseAudio = null;
    phraseAudioBtnEl.classList.remove('playing');
    return;
  }
  if (!currentPhrase) return;
  phraseAudioBtnEl.disabled = true;
  try {
    const dataUrl = await window.jisho.ttsFetchPhrase(currentPhrase);
    if (dataUrl) {
      _phraseAudio = new Audio(dataUrl);
      phraseAudioBtnEl.disabled = false;
      phraseAudioBtnEl.classList.add('playing');
      _phraseAudio.addEventListener('ended', () => {
        _phraseAudio = null;
        phraseAudioBtnEl.classList.remove('playing');
      });
      await _phraseAudio.play();
    } else {
      console.warn('[TTS] Pas d\'audio pour la phrase');
    }
  } catch(e) {
    console.error('[TTS] Erreur phrase:', e);
  } finally {
    phraseAudioBtnEl.disabled = false;
  }
});

// ---- Grammar cards ----
let grammarEditingId = null;

async function renderGrammarList() {
  const cards = await window.jisho.grammarList();
  const query = (document.getElementById('grammarSearch')?.value || '').toLowerCase();
  const filtered = query
    ? cards.filter(c => c.title.toLowerCase().includes(query) || (c.explanation || '').toLowerCase().includes(query))
    : cards;

  const container = document.getElementById('grammarCards');
  if (!filtered.length) {
    container.innerHTML = `<div class="saved-empty" style="height:140px">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="26" height="26"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
      <span>${query ? 'Aucun résultat' : 'Aucune fiche créée'}</span>
    </div>`;
    return;
  }
  container.innerHTML = filtered.map(c => `
    <div class="grammar-card-item" data-id="${c.id}">
      <div class="gci-main">
        <span class="gci-title">${c.title}</span>
        ${c.jlpt ? `<span class="jlpt-badge ${c.jlpt}">${c.jlpt.replace('jlpt-','').toUpperCase()}</span>` : ''}
      </div>
      ${c.explanation ? `<div class="gci-expl">${c.explanation.slice(0, 80)}${c.explanation.length > 80 ? '…' : ''}</div>` : ''}
    </div>
  `).join('');

  container.querySelectorAll('.grammar-card-item').forEach(el => {
    el.addEventListener('click', async () => {
      const id = el.dataset.id;
      const card = (await window.jisho.grammarList()).find(c => c.id === id);
      if (card) openGrammarViewer(card);
    });
  });
}

let grammarViewingCard = null;

function openGrammarViewer(card) {
  grammarViewingCard = card;
  document.getElementById('grammarList').style.display = 'none';
  document.getElementById('grammarEditor').style.display = 'none';
  document.getElementById('grammarViewer').style.display = '';

  const jlptColors = { 'jlpt-n1':'#b91c1c','jlpt-n2':'#92400e','jlpt-n3':'#075985','jlpt-n4':'#166534','jlpt-n5':'#6b21a8' };
  const jlptLabel = card.jlpt ? card.jlpt.replace('jlpt-','N').toUpperCase() : null;

  let html = `<div class="gv-title">${card.title}</div>`;
  html += `<div class="gv-meta">`;
  if (jlptLabel) html += `<span class="jlpt-badge ${card.jlpt}">${jlptLabel}</span>`;
  html += `</div>`;

  if (card.structure) {
    html += `<div><div class="gv-section-label">Structure</div><div class="gv-structure">${card.structure}</div></div>`;
  }
  if (card.explanation) {
    html += `<div><div class="gv-section-label">Explication</div><div class="gv-richtext">${card.explanation}</div></div>`;
  }
  if (card.examples?.length) {
    const exHtml = card.examples.filter(e => e.jp || e.fr).map(e =>
      `<div class="gv-example"><span class="gv-example-jp">${e.jp}</span><span class="gv-example-fr">${e.fr}</span></div>`
    ).join('');
    if (exHtml) html += `<div><div class="gv-section-label">Exemples</div><div class="gv-examples">${exHtml}</div></div>`;
  }
  if (card.notes) {
    html += `<div><div class="gv-section-label">Notes</div><div class="gv-richtext">${card.notes}</div></div>`;
  }

  document.getElementById('gvContent').innerHTML = html;
}

function openGrammarEditor(card, prefill) {
  grammarEditingId = card ? card.id : null;
  document.getElementById('grammarList').style.display = 'none';
  document.getElementById('grammarViewer').style.display = 'none';
  document.getElementById('grammarEditor').style.display = '';
  document.getElementById('grammarEditorTitle').textContent = card ? 'Modifier la fiche' : 'Nouvelle fiche';
  document.getElementById('grammarDeleteBtn').style.display = card ? '' : 'none';

  document.getElementById('gfTitle').value = card?.title || prefill?.title || '';
  document.getElementById('gfJlpt').value = card?.jlpt || '';
  document.getElementById('gfStructure').value = card?.structure || '';
  document.getElementById('gfExplanation').innerHTML = card?.explanation || '';
  document.getElementById('gfNotes').innerHTML = card?.notes || '';

  const examples = card?.examples || prefill?.examples || [{ jp: '', fr: '' }];
  renderExampleFields(examples);
}

function renderExampleFields(examples) {
  const container = document.getElementById('gfExamples');
  container.innerHTML = examples.map((ex, i) => `
    <div class="grammar-example-row" data-idx="${i}">
      <input class="grammar-input ex-jp" type="text" placeholder="日本語の例文" value="${ex.jp.replace(/"/g, '&quot;')}" spellcheck="false">
      <input class="grammar-input ex-fr" type="text" placeholder="Traduction française" value="${ex.fr.replace(/"/g, '&quot;')}">
      <button class="btn grammar-ex-translate" data-idx="${i}" title="Traduire avec DeepL">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      </button>
      <button class="btn grammar-ex-del" data-idx="${i}" title="Supprimer">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
  `).join('');
  container.querySelectorAll('.grammar-ex-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const rows = getExampleValues();
      rows.splice(parseInt(btn.dataset.idx), 1);
      if (rows.length === 0) rows.push({ jp: '', fr: '' });
      renderExampleFields(rows);
    });
  });
  container.querySelectorAll('.grammar-ex-translate').forEach(btn => {
    btn.addEventListener('click', async () => {
      const idx = parseInt(btn.dataset.idx);
      const rows = getExampleValues();
      const jp = rows[idx]?.jp?.trim();
      if (!jp) return;
      btn.disabled = true;
      try {
        const res = await window.jisho.translateDeepl([jp]);
        const rows2 = getExampleValues();
        if (!res.ok) {
          showToast(res.error === 'no-key' ? 'Aucune clé DeepL configurée' : 'Traduction DeepL indisponible');
        } else {
          rows2[idx].fr = res.results[0] || '';
          renderExampleFields(rows2);
        }
      } catch {
        showToast('Traduction DeepL indisponible');
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function getExampleValues() {
  return [...document.querySelectorAll('#gfExamples .grammar-example-row')].map(row => ({
    jp: row.querySelector('.ex-jp').value.trim(),
    fr: row.querySelector('.ex-fr').value.trim()
  }));
}

function openGrammarModal() {
  document.getElementById('grammarModal').style.display = 'flex';
  document.getElementById('grammarEditor').style.display = 'none';
  document.getElementById('grammarList').style.display = '';
  renderGrammarList();
}

function closeGrammarModal() {
  document.getElementById('grammarModal').style.display = 'none';
}

function closeGrammarEditor() {
  grammarEditingId = null;
  document.getElementById('grammarEditor').style.display = 'none';
  document.getElementById('grammarViewer').style.display = 'none';
  document.getElementById('grammarList').style.display = '';
  renderGrammarList();
}

// RTE toolbar
document.querySelectorAll('.rte-toolbar').forEach(toolbar => {
  toolbar.querySelectorAll('.rte-btn').forEach(btn => {
    btn.addEventListener('mousedown', e => {
      e.preventDefault(); // empêche la perte du focus
      const cmd = btn.dataset.cmd;
      const val = btn.dataset.val || null;
      document.execCommand(cmd, false, val);
    });
  });
});

// Viewer actions
document.getElementById('grammarViewerBack').addEventListener('click', closeGrammarEditor);
document.getElementById('grammarViewerClose').addEventListener('click', closeGrammarModal);
document.getElementById('grammarViewerEdit').addEventListener('click', () => {
  if (grammarViewingCard) openGrammarEditor(grammarViewingCard);
});

document.getElementById('grammarModalBtn').addEventListener('click', openGrammarModal);
document.getElementById('grammarModalClose').addEventListener('click', closeGrammarModal);
document.getElementById('grammarEditorClose').addEventListener('click', closeGrammarModal);
document.getElementById('grammarModal').addEventListener('click', e => {
  if (e.target === document.getElementById('grammarModal')) closeGrammarModal();
});
document.getElementById('grammarNewBtn').addEventListener('click', () => openGrammarEditor(null));
document.getElementById('grammarBackBtn').addEventListener('click', closeGrammarEditor);

document.getElementById('gfAddExample').addEventListener('click', () => {
  const rows = getExampleValues();
  rows.push({ jp: '', fr: '' });
  renderExampleFields(rows);
});

document.getElementById('grammarSearch').addEventListener('input', () => renderGrammarList());

document.getElementById('grammarSaveBtn').addEventListener('click', async () => {
  const title = document.getElementById('gfTitle').value.trim();
  if (!title) { showToast('Le titre est obligatoire'); return; }

  const card = {
    id: grammarEditingId || Date.now().toString(),
    title,
    jlpt: document.getElementById('gfJlpt').value || null,
    structure: document.getElementById('gfStructure').value.trim(),
    explanation: document.getElementById('gfExplanation').innerHTML.trim(),
    examples: getExampleValues().filter(e => e.jp || e.fr),
    notes: document.getElementById('gfNotes').innerHTML.trim(),
    updated_at: new Date().toISOString(),
    ...(grammarEditingId ? {} : { created_at: new Date().toISOString() })
  };

  if (grammarEditingId) {
    const existing = (await window.jisho.grammarList()).find(c => c.id === grammarEditingId);
    if (existing) card.created_at = existing.created_at;
    await window.jisho.grammarUpdate(card);
    showToast('Fiche mise à jour');
  } else {
    card.created_at = card.updated_at;
    await window.jisho.grammarAdd(card);
    showToast('Fiche créée');
  }
  closeGrammarEditor();
});

document.getElementById('grammarDeleteBtn').addEventListener('click', async () => {
  if (!grammarEditingId) return;
  await window.jisho.grammarDelete(grammarEditingId);
  showToast('Fiche supprimée');
  closeGrammarEditor();
});

// ---- Affichage des tokens : "Mots" (chips) vs "Lecture" (texte continu) ----
let tokenDisplayMode = 'chips';

function renderReadingTokens() {
  const display = document.getElementById('readingTokensView');
  display.innerHTML = readingLines.map(lineToks => {
    return lineToks.map(tok => {
      const isPunct = tok.pos === '記号' || /^[、。！？「」『』・…〜，．!?()（）\s]+$/.test(tok.surface);
      if (isPunct) {
        return `<span class="reading-punct">${tok.surface.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`;
      }
      const ruby = rubyHtml(tok.surface, tok.reading && tok.reading !== tok.surface ? tok.reading : '');
      const key = tok.base && tok.base !== '*' ? tok.base : tok.surface;
      const cached = translationCache[tok.surface];
      const colorClass = tok.isGrammar ? 'token-grammar'
        : cached && cached !== '__NOT_FOUND__' && cached !== '__RATE_LIMITED__' ? 'token-defined'
        : (searchedKeys.has(key) && (viewCounts[tok.surface] || 0) > 1 ? 'token-seen' : '');
      return `<span class="reading-token ${colorClass}" data-surface="${tok.surface.replace(/"/g,'&quot;')}">${ruby}</span>`;
    }).join('');
  }).join('<br>');

  display.onclick = (e) => {
    const el = e.target.closest('.reading-token');
    if (!el) return;
    const surface = el.dataset.surface;

    display.querySelectorAll('.reading-token.active').forEach(t => t.classList.remove('active'));
    el.classList.add('active');

    switchTab('def');
    selectWord(surface);
  };
}

// Compte le nombre de lignes visuelles (rangées) occupées par les chips,
// pour détecter automatiquement les phrases longues.
function measureChipRows() {
  const row = document.getElementById('tokensRow');
  const tops = new Set();
  row.querySelectorAll('.token, .token-punct').forEach(el => tops.add(el.offsetTop));
  return tops.size;
}

function setTokenDisplayMode(mode) {
  tokenDisplayMode = mode;
  document.getElementById('tokensRow').style.display = mode === 'chips' ? '' : 'none';
  document.getElementById('readingTokensView').style.display = mode === 'reading' ? '' : 'none';
  document.querySelectorAll('.display-toggle-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  // Re-render la page courante si on revient en mode lecture paginated
  if (mode === 'reading' && isLongTextMode && readingPages.length > 0) {
    renderReadingPage(currentReadingPage);
  }
  updateReadingPager();
}

document.querySelectorAll('.display-toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => setTokenDisplayMode(btn.dataset.mode));
});

document.getElementById('readingPagerPrev').addEventListener('click', () => goToReadingPage(currentReadingPage - 1));
document.getElementById('readingPagerNext').addEventListener('click', () => goToReadingPage(currentReadingPage + 1));

document.addEventListener('keydown', e => {
  if (!isLongTextMode || tokenDisplayMode !== 'reading') return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
  if (e.key === 'ArrowLeft')  { e.preventDefault(); goToReadingPage(currentReadingPage - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); goToReadingPage(currentReadingPage + 1); }
});

// ---- Import d'un fichier texte (analyse de longs textes) ----
document.getElementById('importFileInput').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const text = (ev.target.result || '').toString();
    if (!text.trim()) return;
    document.getElementById('searchInput').value = text;
    updateClearBtn();
    doSearch();
  };
  reader.readAsText(file, 'UTF-8');
  e.target.value = '';
});

// ---- Toast ----
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

// ---- Streak badge & startup popup ----
const MOTIVATIONAL_QUOTES = [
  "千里の道も一歩から — Un voyage de mille lieues commence par un pas.",
  "La régularité est plus forte que l'intensité. Continue comme ça !",
  "Chaque mot appris est une porte qui s'ouvre un peu plus sur le japonais.",
  "七転び八起き — Tombe sept fois, relève-toi huit.",
  "Ta constance d'aujourd'hui est ton niveau de demain.",
  "Petit à petit, l'oiseau fait son nid — continue ta série !",
  "頑張って！Ta série montre que tu progresses vraiment.",
  "Le japonais d'aujourd'hui est un cadeau pour le toi de demain.",
  "Une minute par jour vaut mieux que zéro minute. Bravo pour ta régularité !",
  "習うより慣れろ — On apprend mieux par la pratique que par la théorie.",
  "塵も積もれば山となる — Même la poussière, en s'accumulant, forme une montagne.",
  "Chaque jour de série est une brique posée sur ton futur niveau.",
  "初心忘るべからず — N'oublie jamais l'esprit du débutant, garde cette curiosité.",
  "Tu n'as pas besoin d'être parfait, juste présent. Et tu l'es !",
  "石の上にも三年 — Même assis sur une pierre, trois ans portent leurs fruits. Patience.",
  "Ton futur toi te remerciera pour cette série que tu construis.",
  "やればできる — Si tu le fais, tu peux le faire. Continue !",
  "Apprendre une langue, c'est ouvrir une nouvelle façon de penser. Bravo pour ta régularité.",
  "明日は明日の風が吹く — Demain, le vent de demain soufflera. Profite de l'instant, mais reviens demain !",
  "Les petites habitudes quotidiennes créent les grandes réussites.",
  "猿も木から落ちる — Même les singes tombent des arbres. L'important, c'est de continuer.",
  "Ta série n'est pas qu'un chiffre, c'est une preuve de ta discipline.",
  "案ずるより産むが易し — Agir est plus facile qu'on ne le craint. Tu l'as encore prouvé aujourd'hui !",
  "Chaque session compte, même les plus courtes. Bien joué !",
  "雨降って地固まる — Après la pluie, le sol durcit. Les efforts répétés solidifient tes bases.",
  "Tu construis quelque chose de durable, un jour à la fois.",
  "急がば回れ — Qui veut aller vite doit prendre le chemin détourné. La régularité bat la précipitation.",
  "Le japonais n'est pas un sprint, c'est un marathon — et tu avances bien.",
  "三日坊主にならず — Tu n'es pas resté un « moine de trois jours », tu tiens bon !",
  "Chaque kanji appris aujourd'hui ne s'effacera plus jamais complètement.",
  "為せば成る — Si on s'y met, ça se réalise. Ta série en est la preuve.",
  "Continue, ton cerveau construit des automatismes que tu ne vois pas encore.",
  "下手の横好き — Même sans talent, l'amour de la chose fait progresser. Continue à aimer ça !",
  "Aujourd'hui encore, tu as choisi de progresser. Respect.",
  "光陰矢の如し — Le temps passe comme une flèche ; autant en profiter pour apprendre.",
  "Ta série est la preuve que tu tiens tes engagements envers toi-même.",
  "千里の道も一歩から, et tu viens d'en faire un de plus aujourd'hui."
];

function isStreakUpdatedToday() {
  const today = new Date().toISOString().slice(0, 10);
  const history = JSON.parse(localStorage.getItem('search_history') || '[]');
  return history.some(h => h.date && h.date.slice(0, 10) === today);
}

function updateStreakWarning() {
  const badge = document.getElementById('headerStreakBadge');
  if (!badge || badge.style.display === 'none') return;
  let warn = document.getElementById('streakWarningDot');
  if (isStreakUpdatedToday()) {
    if (warn) warn.remove();
  } else {
    if (!warn) {
      warn = document.createElement('span');
      warn.id = 'streakWarningDot';
      warn.title = 'Série non encore actualisée aujourd\'hui';
      badge.parentNode.insertBefore(warn, badge.nextSibling);
    }
  }
}

function displayStreak(streak) {
  const badge = document.getElementById('headerStreakBadge');
  const num = document.getElementById('headerStreakNum');
  if (streak > 0) {
    num.textContent = streak;
    badge.style.display = '';
  } else {
    badge.style.display = 'none';
  }
  updateStreakWarning();
}

const STREAK_CONFETTI_EMOJIS = ['🎉', '✨', '🔥', '⭐', '🎊', '💪', '👏', '🚀'];
const STREAK_BROKEN_EMOJIS = ['💔', '😢', '😞', '☔', '😭', '💧'];

// ---- Milestone celebrations ----
// Chaque jour de série, une animation est tirée au sort (voir le moteur de
// tirage ci-dessous) parmi un pool d'animations classées par rareté.

// ---- Moteur de tirage quotidien des animations de série ----
// Chaque jour de série, une animation est tirée au sort dans un pool selon
// sa rareté. Certains paliers (et certaines dates calendaires) garantissent
// une rareté minimale : si le tirage donne mieux, on garde le tirage.

const RARITY_RANK = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4, secret: 5 };

// Probabilités de tirage quotidien (%) : on tire d'abord le PALIER selon ces
// poids, puis une animation au hasard parmi celles encore disponibles
// (non débloquées) dans ce palier — et si toutes sont déjà débloquées, parmi
// toutes celles du palier.
//   commune   : 50% / 9 anims ≈  5,56% par animation
//   rare      : 25% / 3 anims ≈  8,33% par animation
//   épique    : 15% / 3 anims ≈  5,0%  par animation
//   légendaire:  7% / 5 anims ≈  1,4%  par animation
//   mythique  :  3% / 8 anims ≈  0,375% par animation
const STREAK_RARITY_WEIGHTS = [
  ['common', 50], ['rare', 25], ['epic', 15], ['legendary', 7], ['mythic', 3]
];

// Rareté minimale garantie pour certains paliers de série précis. Si le
// tirage aléatoire du jour donne une rareté supérieure, elle est conservée.
// (La rareté "secret" n'est plus tirable au sort : elle est réservée aux
// affichages liés à un jour/moment spécial — ces paliers garantissent donc
// désormais "mythic" en remplacement.)
const STREAK_GUARANTEED_RARITY = {
  3: 'rare', 7: 'rare', 10: 'rare', 15: 'epic', 21: 'rare', 30: 'mythic', 45: 'epic',
  60: 'legendary', 75: 'epic', 90: 'legendary', 100: 'mythic', 120: 'epic', 150: 'mythic',
  180: 'legendary', 200: 'mythic', 210: 'legendary', 240: 'epic', 250: 'legendary',
  300: 'mythic', 365: 'mythic', 400: 'mythic', 450: 'mythic', 500: 'mythic', 600: 'legendary',
  666: 'mythic', 700: 'legendary', 730: 'mythic', 777: 'mythic', 800: 'legendary',
  900: 'legendary', 1000: 'mythic',
  111: 'mythic', 222: 'mythic', 333: 'mythic', 444: 'mythic', 555: 'mythic', 888: 'mythic', 999: 'mythic'
};

// Pool d'animations par rareté. Réutilise au maximum les effets/thèmes/sons
// déjà définis pour les anciens paliers fixes, plus quelques nouvelles
// animations légères et 2 animations secrètes.
const STREAK_ANIMATION_POOL = {
  common: [
    { id: 'c-leaves', title: 'Petit jour tranquille', emoji: '🍃', effect: 'rain', rainEmojis: ['🍃', '🌸', '✨'], theme: null, sound: 'spark',
      text: "小さな一日。Chaque jour compte, même les plus calmes." },
    { id: 'c-sparks', title: 'Une étincelle de plus', emoji: '✨', effect: 'rain', rainEmojis: ['✨', '⭐'], theme: null, sound: 'spark',
      text: "継続は力。Encore un jour de gagné !" },
    { id: 'c-bubbles', title: 'Petite bulle de motivation', emoji: '🫧', effect: 'rain', rainEmojis: ['🫧', '💧', '✨'], theme: null, sound: 'spark',
      text: "一日一歩。Un jour, un pas de plus." },
    // 5 nouvelles communes : même format que les précédentes (pluie d'emojis
    // banals + son de base "spark"), pour varier le pool commun.
    { id: 'c-tea', title: 'Petite pause thé', emoji: '🍵', effect: 'rain', rainEmojis: ['🍵', '🍃', '✨'], theme: null, sound: 'spark',
      text: "お茶の時間。Une petite pause bien méritée avant de continuer." },
    { id: 'c-stars', title: 'Ciel étoilé', emoji: '⭐', effect: 'rain', rainEmojis: ['⭐', '🌟', '✨'], theme: null, sound: 'spark',
      text: "星空。Chaque jour ajoute une étoile à ton ciel." },
    { id: 'c-cherry', title: 'Pétales de cerisier', emoji: '🌸', effect: 'rain', rainEmojis: ['🌸', '🌸', '✨'], theme: null, sound: 'spark',
      text: "桜が舞う。Une touche de douceur pour ta journée." },
    { id: 'c-notebook', title: 'Nouvelle page', emoji: '📖', effect: 'rain', rainEmojis: ['📖', '✏️', '✨'], theme: null, sound: 'spark',
      text: "今日のページ。Une nouvelle page s'ajoute à ton carnet." },
    { id: 'c-cat', title: 'Chat porte-bonheur', emoji: '🐱', effect: 'rain', rainEmojis: ['🐱', '🐾', '✨'], theme: null, sound: 'spark',
      text: "招き猫。Un petit chat porte-bonheur passe te saluer." },
    // c-wave retirée : sera retravaillée plus tard en version mythique.
    // c-firstday et c-brain déplacées dans "secret" : ce sont des animations
    // spéciales déclenchées par un palier précis (jour 1 / jour 21), pas des
    // animations tirables au hasard.
    // Animation par défaut : débloquée automatiquement (toujours visible dans
    // la galerie), affiche une phrase de motivation aléatoire avec une pluie
    // de flammes.
    { id: 'c-default', title: 'Défaut', emoji: '🔥', effect: 'rain', rainEmojis: ['🔥', '🔥', '🔥', '✨'], theme: 'fire', sound: 'spark', isDefault: true, randomQuote: true,
      text: "" }
  ],
  rare: [
    { id: 'r-fire', title: 'Flamme grandissante !', emoji: '🔥', effect: 'bounce', rainEmojis: ['🔥', '✨'], theme: 'fire', sound: 'spark',
      text: "炎が広がる！Ta motivation prend feu." },
    { id: 'r-fireworks-gold', title: "Feu d'artifice doré !", emoji: '🎉', effect: 'fireworks', theme: 'gold', sound: 'fanfare-small',
      text: "黄金の花火！Une belle récompense pour ta constance." },
    { id: 'r-comet', title: 'Comète filante !', emoji: '☄️', effect: 'medal', theme: 'comet', sound: 'spark',
      text: "彗星！Un éclat rare traverse le ciel pour toi." }
  ],
  epic: [
    { id: 'e-trex', title: 'RAWRRRR', emoji: '🦖', effect: 'runner', runner: '🦖', extra: ['🌿'], theme: 'jurassic', sound: 'roar',
      text: "RAWWWR ! Un T-Rex débarque pour célébrer ta série !" },
    { id: 'e-otter', title: 'Visite surprise !', emoji: '🦦', effect: 'runner', runner: '🦦', extra: ['🫧'], theme: 'ocean', sound: 'otter-cry',
      text: "Une loutre nage jusqu'ici juste pour te féliciter. Trop mignon." },
    // Anciennement commune ("Petit accident..."), retravaillée pour le palier
    // épique : un personnage qui traverse l'écran + une pluie de particules,
    // contour spécial (via la classe rarity-epic) et son dédié.
    { id: 'e-poop', title: 'Accident épique !', emoji: '💩', effect: 'runner-rain', runner: '💩', extra: ['🧻'], rainEmojis: ['🧻', '✨', '💩'], theme: 'toilet', sound: 'poop',
      text: "まさかの大事件！Un accident totalement épique traverse l'écran... mais ta série, elle, ne craque jamais !" }
  ],
  legendary: [
    { id: 'l-medal', title: 'MÉDAILLE D\'OR ! 🏅', emoji: '🏅', effect: 'medal', theme: 'gold', sound: 'fanfare-medal',
      text: "Tu es officiellement une légende vivante du japonais." },
    { id: 'l-disco', title: 'Nuit de disco !', emoji: '🪩', effect: 'disco', theme: 'disco', sound: 'disco-bass',
      text: "C'est l'heure de la disco du japonais ! On danse !" },
    { id: 'l-trophy', title: 'Champion absolu ! 🏆', emoji: '🏆', effect: 'bounce', theme: 'trophy', sound: 'trophy-fanfare',
      text: "Une constance absolue. Chapeau bas, champion." },
    { id: 'l-explosion', title: 'BOOM ! 💥', emoji: '🏆', effect: 'explosion', rainEmojis: ['💥', '🔥', '⭐', '✨'], theme: 'fire', sound: 'boom', shake: true, comicText: 'BOOM!',
      text: "Une explosion de fierté ! Ta série fait trembler l'écran." },
    { id: 'l-plane', title: 'Mayday ! ✈️', emoji: '✈️', effect: 'plane', rainEmojis: ['💥', '🔥', '⭐'], theme: 'plane', sound: 'plane-crash', comicText: 'CRASH!',
      text: "Un avion tourne en rond... et finit en beauté. Ta série, elle, ne crash jamais !" }
  ],
  mythic: [
    { id: 'm-century', title: 'PERFECTIOOON 💯', emoji: '💯', effect: 'megafireworks', theme: 'rainbow', sound: 'mega-fanfare',
      text: "Tu es entré dans la légende." },
    { id: 'm-dragon', title: 'Le dragon survole ta série !', emoji: '🐉', effect: 'runner', runner: '🐉', extra: ['🔥'], theme: 'dragon', sound: 'roar-big', spin: true,
      text: "Un dragon survole ta série, impressionné par tant de discipline." },
    { id: 'm-rocket', title: 'Direction les étoiles !', emoji: '🚀', effect: 'launch', theme: 'space', sound: 'launch',
      text: "C'est carrément cosmique." },
    { id: 'm-eclipse', title: 'Événement astronomique !', emoji: '🌗', effect: 'eclipse', theme: 'eclipse', sound: 'eclipse-gong',
      text: "天体ショー！Un événement astronomique a lieu juste pour toi." },
    { id: 'm-money', title: 'ストリーク成功！🕶️', emoji: '🕶️', effect: 'money', theme: 'money', sound: 'funky', shake: true,
      text: "やった！すごい！よくできました！がんばったね！ストリーク成功！継続は力なり！ Les billets volent dans tous les sens !" },
    { id: 'm-shark', title: '巨大鮫現る！⚔️🦈', emoji: '🦈', effect: 'shark', theme: 'shark', sound: 'shark-boss', shake: true,
      text: "深海から伝説の鮫が現れた...！Un requin samouraï légendaire surgit pour escorter ta série." },
    // Anciennement "secrètes" : ce sont en fait des animations qui peuvent
    // simplement être tirées au sort comme les autres mythiques.
    { id: 's-parade', title: 'PARADE TOTALE 🎆', emoji: '🎆', effect: 'parade', theme: 'ultimate', sound: 'parade-fanfare',
      text: "Tout le monde sort célébrer ta série avec toi. ÉNORME." },
    { id: 's-glitch', title: '?????', emoji: '❓', effect: 'glitch', theme: 'glitch', sound: 'glitch',
      text: "エラー...いや、これは特別な何か。Tu as trouvé quelque chose qui ne devrait pas exister." }
  ],
  // Palier "secret" : réservé aux animations déclenchées par un jour/moment
  // précis (date calendaire, créneau horaire, palier forcé, check-in
  // iPhone). Aucune de ces animations n'est tirable au hasard.
  secret: [
    // Animations forcées sur un palier de série précis (indépendamment de la
    // date calendaire) : anciennement communes, déplacées ici car elles ne
    // doivent jamais être tirées au hasard.
    { id: 'c-firstday', title: 'Premier jour !', emoji: '🌱', effect: 'rain', rainEmojis: ['🌱', '✨'], theme: null, sound: 'spark', forcedStreak: 1,
      text: "一歩目！Le premier pas est fait. Reviens demain pour continuer la série !" },
    { id: 'c-brain', title: 'Nouvelle habitude !', emoji: '🧠', effect: 'zoom', theme: 'brain', sound: 'brain-ding', forcedStreak: 21,
      text: "La science le dit : 21 jours, c'est officiellement une habitude. GG !" },
    // Anciennement épique, forcée au jour 30 (un mois entier).
    { id: 'e-moon', title: 'Papapapaaaaa', emoji: '🌕', effect: 'fireworks', theme: 'moon', sound: 'fanfare-small', forcedStreak: 30,
      text: "一ヶ月！Un mois entier sans craquer. Respect total." },
    // Animations liées à des dates calendaires précises (thème garanti ce jour-là).
    { id: 'sp-valentine', title: 'Saint-Valentin 💘', emoji: '💘', effect: 'love', theme: 'love', sound: 'romance', specialDate: '02-14',
      text: "バレンタインデー！Que cette journée soit douce." },
    { id: 'sp-love', title: 'Jour de l\'amour 💞', emoji: '💞', effect: 'love', theme: 'love', sound: 'romance', specialDate: '03-09',
      text: "愛の日。Un jour pour célébrer ce qu'on aime." },
    { id: 'sp-user-bday', title: 'Joyeux anniversaire ! 🎂', emoji: '🎂', effect: 'birthday', theme: 'birthday', sound: 'birthday', specialDate: '10-15',
      text: "お誕生日おめでとう！Bon anniversaire !" },
    // Animation forcée au jour 365 de série (indépendamment de la date calendaire).
    { id: 'sp-app-bday', title: '1 an avec Jisho ! 🎉', emoji: '🎉', effect: 'birthday', theme: 'birthday', sound: 'birthday', forcedStreak: 365,
      text: "一周年！Un an de série complète. Incroyable." },
    // Animations liées à un créneau horaire (thème garanti si l'app est ouverte à ce moment-là).
    { id: 'sp-dawn', title: 'Lever du soleil 🌅', emoji: '🌅', effect: 'dawn', theme: 'dawn', sound: 'dawn-chime', timeRange: [300, 510], // 05h00 - 08h30
      text: "夜明け。Le jour se lève en même temps que ta série." },
    { id: 'sp-dusk', title: 'Crépuscule 🌆', emoji: '🌆', effect: 'dusk', theme: 'dusk', sound: 'dusk-chime', timeRange: [1200, 1380], // 20h00 - 23h00
      text: "夕暮れ。La journée se termine sur une bonne nouvelle." },
    { id: 'sp-midnight', title: 'Heure sorcière 🌙', emoji: '🌙', effect: 'midnight', theme: 'midnight', sound: 'midnight-chime', timeRange: [1, 30], // 00h01 - 00h30
      text: "真夜中。Tu es debout très tard... ou très tôt ?" },
    // Animation déclenchée par un check-in depuis l'iPhone (variable "iphone-check" du Gist).
    { id: 'sp-iphone', title: 'Sync iPhone ! 📱', emoji: '📱', effect: 'iphone', theme: 'iphone', sound: 'robot', iphoneSpecial: true,
      text: "同期完了。Check-in reçu depuis ton iPhone !" }
  ]
};

function rollDailyRarity() {
  const r = Math.random() * 100;
  let acc = 0;
  for (const [rarity, weight] of STREAK_RARITY_WEIGHTS) {
    acc += weight;
    if (r < acc) return rarity;
  }
  return 'common';
}

// IDs des animations déjà obtenues (présentes dans l'historique des tirages),
// + les animations "isDefault" qui sont débloquées d'office.
function getDiscoveredAnimationIds() {
  const ids = new Set();
  Object.values(getDailyRolls()).forEach(entry => ids.add(entry.id));
  Object.values(STREAK_ANIMATION_POOL).forEach(list => list.forEach(a => {
    if (a.isDefault) ids.add(a.id);
  }));
  return ids;
}

// Une fois le palier de rareté tiré, on choisit une animation au hasard
// PARMI CELLES ENCORE NON DÉCOUVERTES de ce palier (pour favoriser la
// découverte de nouvelles animations). Si toutes celles du palier sont déjà
// débloquées, on retombe sur l'ensemble du palier.
function pickPoolAnimation(rarity) {
  const pool = STREAK_ANIMATION_POOL[rarity] && STREAK_ANIMATION_POOL[rarity].filter(a => !a.specialDate && !a.forcedStreak && !a.timeRange && !a.iphoneSpecial);
  const fallback = STREAK_ANIMATION_POOL.common;
  const list = (pool && pool.length) ? pool : fallback;
  const discovered = getDiscoveredAnimationIds();
  const undiscovered = list.filter(a => !discovered.has(a.id));
  const candidates = undiscovered.length ? undiscovered : list;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function findPoolAnimation(id) {
  for (const rarity of Object.keys(STREAK_ANIMATION_POOL)) {
    const found = STREAK_ANIMATION_POOL[rarity].find(a => a.id === id);
    if (found) return found;
  }
  return null;
}

function getDailyRolls() {
  try { return JSON.parse(localStorage.getItem('streak_daily_animations') || '{}'); } catch { return {}; }
}
function saveDailyRolls(rolls) {
  try { localStorage.setItem('streak_daily_animations', JSON.stringify(rolls)); } catch {}
}

// Animation choisie par l'utilisateur pour le lancement de l'app (parmi les
// animations déjà débloquées). "c-default" est sélectionnée par défaut.
function getDefaultAnimationId() {
  try { return localStorage.getItem('streak_default_animation') || 'c-default'; } catch { return 'c-default'; }
}
function setDefaultAnimationId(id) {
  try { localStorage.setItem('streak_default_animation', id); } catch {}
}

// ---- Animation(s) de lancement (à chaque ouverture de l'app) ----
// Affichée(s) à CHAQUE lancement pour rappeler le nombre de jours de série.
// Par défaut : "Défaut" (flammes + phrase aléatoire), ou l'animation choisie
// par l'utilisateur dans la galerie de trophées. Les jours/créneaux spéciaux
// (Saint-Valentin, anniversaires, palier forcé, premier jour, aube/crépuscule/
// minuit, check-in iPhone, etc.) remplacent exceptionnellement ce choix.
//
// Plusieurs spéciaux peuvent s'appliquer le même jour (ex : palier 30 jours
// ET check-in iPhone ET ouverture pendant le créneau "aube"). Dans ce cas on
// renvoie une FILE (tableau) ordonnée selon la priorité demandée :
//   1. Animations "de jour" (date calendaire précise ou palier de série forcé)
//   2. Check-in iPhone détecté
//   3. Créneaux horaires (aube / crépuscule / heure sorcière)
// showStreakPopup() met déjà en file les popups successifs (avec un petit
// délai entre chacun) : on appelle donc showStreakPopup() une fois par
// élément de cette file, dans l'ordre.
function getLaunchAnimations(streak, opts = {}) {
  if (streak < 1) return [];
  const todayKey = new Date().toISOString().slice(0, 10);
  const mmdd = todayKey.slice(5);

  // Quelle que soit l'animation de lancement retenue, la citation affichée
  // est toujours une phrase de motivation aléatoire (cf. showStreakPopup).
  const QUOTE = { quoteOverride: true };
  const queue = [];

  // 1. Animations "de jour" : date calendaire précise...
  for (const rarity of Object.keys(STREAK_ANIMATION_POOL)) {
    const special = STREAK_ANIMATION_POOL[rarity].find(a => a.specialDate === mmdd);
    if (special) queue.push({ ...special, rarity, date: todayKey, streak, ...QUOTE });
  }
  // ... ou palier de série forcé (ex : premier jour, 21 jours, 30 jours, 1 an).
  for (const rarity of Object.keys(STREAK_ANIMATION_POOL)) {
    const forced = STREAK_ANIMATION_POOL[rarity].find(a => a.forcedStreak === streak);
    if (forced) queue.push({ ...forced, rarity, date: todayKey, streak, ...QUOTE });
  }

  // 2. Check-in iPhone détecté au lancement.
  if (opts.iphoneCheckin) {
    const iphoneAnim = findPoolAnimation('sp-iphone');
    if (iphoneAnim) queue.push({ ...iphoneAnim, rarity: 'secret', date: todayKey, streak, ...QUOTE });
  }

  // 3. Créneaux horaires spéciaux (aube, crépuscule, heure sorcière).
  const minutesOfDay = new Date().getHours() * 60 + new Date().getMinutes();
  for (const rarity of Object.keys(STREAK_ANIMATION_POOL)) {
    const tr = STREAK_ANIMATION_POOL[rarity].find(a => a.timeRange && minutesOfDay >= a.timeRange[0] && minutesOfDay <= a.timeRange[1]);
    if (tr) queue.push({ ...tr, rarity, date: todayKey, streak, ...QUOTE });
  }

  // Rien de spécial aujourd'hui : animation de lancement par défaut
  // ("Défaut") ou choisie par l'utilisateur dans la galerie.
  if (queue.length === 0) {
    const chosen = findPoolAnimation(getDefaultAnimationId()) || findPoolAnimation('c-default');
    const rarity = Object.keys(STREAK_ANIMATION_POOL).find(r => STREAK_ANIMATION_POOL[r].includes(chosen)) || 'common';
    queue.push({ ...chosen, rarity, date: todayKey, streak, ...QUOTE });
  }

  return queue;
}

// ---- Animation d'actualisation de streak (pendant l'usage de l'app) ----
// Quand la série progresse d'un jour (détecté pendant l'utilisation, par ex.
// lors d'une recherche), une animation est tirée au sort selon sa rareté
// (commune → mythique, jamais secrète). Le tirage n'est effectué qu'une
// seule fois par jour ; les jours suivants renvoient le même résultat (utile
// pour la galerie et l'historique).
function getTodaysAnimation(streak) {
  if (streak < 1) return null;
  const todayKey = new Date().toISOString().slice(0, 10);
  const rolls = getDailyRolls();
  let entry = rolls[todayKey];
  if (!entry) {
    const rolled = rollDailyRarity();
    const guaranteed = STREAK_GUARANTEED_RARITY[streak];
    const rarity = (guaranteed && RARITY_RANK[guaranteed] > RARITY_RANK[rolled]) ? guaranteed : rolled;
    const anim = pickPoolAnimation(rarity);
    entry = { date: todayKey, streak, rarity, id: anim.id };
    rolls[todayKey] = entry;
    saveDailyRolls(rolls);
  }
  const anim = findPoolAnimation(entry.id);
  if (!anim) return null;
  return { ...anim, rarity: entry.rarity, date: entry.date, streak: entry.streak };
}

// ---- Galerie des trophées de série ----

const STREAK_RARITY_LABELS = {
  common: 'Commune',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
  mythic: 'Mythique',
  secret: 'Secrète'
};

// Ordre d'affichage des sections de la galerie : les animations déjà vues
// (triées par date, la plus récente d'abord), puis toutes les animations
// non encore découvertes ("???"), regroupées par rareté.
const STREAK_RARITY_ORDER = ['common', 'rare', 'epic', 'legendary', 'mythic', 'secret'];

function renderTrophyGallery() {
  const grid = document.getElementById('trophyGrid');
  if (!grid) return;

  // Tire (si besoin) et mémorise l'animation du jour, puis récupère tout
  // l'historique des tirages pour reconstituer la collection. On ne force
  // PAS de nouveau tirage ici : ça ne doit se produire qu'au moment réel de
  // l'actualisation de streak (checkStreakUpdate), sinon le tirage du jour
  // est "consommé" avant que la streak n'ait été actualisée.
  const rolls = getDailyRolls();

  // Première date à laquelle chaque animation (par id) a été obtenue.
  const discovered = {};
  Object.values(rolls).forEach(entry => {
    if (!discovered[entry.id] || discovered[entry.id].date > entry.date) {
      discovered[entry.id] = { date: entry.date, rarity: entry.rarity };
    }
  });

  const unlockedCards = [];
  const lockedCards = [];
  STREAK_RARITY_ORDER.forEach(rarity => {
    STREAK_ANIMATION_POOL[rarity].forEach(anim => {
      const d = discovered[anim.id];
      if (d) {
        unlockedCards.push({ anim, rarity, date: d.date });
      } else if (anim.isDefault) {
        // Débloquée automatiquement, même si elle n'a jamais été tirée.
        unlockedCards.push({ anim, rarity, date: null });
      } else {
        lockedCards.push({ rarity });
      }
    });
  });
  unlockedCards.sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return -1; // L'animation par défaut reste en tête.
    if (!b.date) return 1;
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });

  const defaultId = getDefaultAnimationId();
  const unlockedHtml = unlockedCards.map(({ anim, rarity, date }) => {
    const isDefault = anim.id === defaultId;
    const bgPath = rarity === 'secret' ? `assets/${anim.id}.jpg` : null;
    const bgStyle = bgPath ? ` style="--trophy-bg:url('${bgPath}')"` : '';
    return `<div class="trophy-card unlocked rarity-${rarity}${isDefault ? ' is-default' : ''}${bgPath ? ' has-bg' : ''}"${bgStyle}>
        <div class="trophy-rarity">${STREAK_RARITY_LABELS[rarity]}</div>
        <div class="trophy-emoji">${anim.emoji}</div>
        <div class="trophy-title">${anim.title}</div>
        <div class="trophy-date">${date ? `Débloqué le ${date}` : 'Toujours débloquée'}</div>
        ${isDefault ? '<div class="trophy-default-badge">★ Animation de lancement</div>' : ''}
        <button class="trophy-replay-btn" type="button" data-id="${anim.id}">Revoir l'animation</button>
        ${isDefault ? '' : `<button class="trophy-default-btn" type="button" data-id="${anim.id}">Définir comme animation de lancement</button>`}
      </div>`;
  }).join('');

  const lockedHtml = lockedCards.map(({ rarity }) => {
    return `<div class="trophy-card locked rarity-${rarity}">
      <div class="trophy-rarity">${STREAK_RARITY_LABELS[rarity]}</div>
      <div class="trophy-emoji">🔒</div>
      <div class="trophy-title">???</div>
    </div>`;
  }).join('');

  const total = unlockedCards.length + lockedCards.length;
  let html = '';
  if (unlockedCards.length) {
    html += `<div class="trophy-section-title">Animations débloquées (${unlockedCards.length}/${total})</div>`;
    html += `<div class="trophy-grid-section">${unlockedHtml}</div>`;
  }
  if (lockedCards.length) {
    html += `<div class="trophy-section-title">À découvrir</div>`;
    html += `<div class="trophy-grid-section">${lockedHtml}</div>`;
  }
  grid.innerHTML = html;

  grid.querySelectorAll('.trophy-replay-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const anim = findPoolAnimation(id);
      closeTrophyModal();
      const rarity = (discovered[id] && discovered[id].rarity)
        || STREAK_RARITY_ORDER.find(r => STREAK_ANIMATION_POOL[r].some(a => a.id === id));
      if (anim) setTimeout(() => showStreakPopup(getCurrentStreak(), { ...anim, rarity }), 250);
    });
  });

  grid.querySelectorAll('.trophy-default-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDefaultAnimationId(btn.dataset.id);
      renderTrophyGallery();
    });
  });
}

function openTrophyModal() {
  renderTrophyGallery();
  document.getElementById('trophyModal').classList.add('show');
}
function closeTrophyModal() {
  document.getElementById('trophyModal').classList.remove('show');
}
document.getElementById('headerStreakBadge').addEventListener('click', openTrophyModal);
document.getElementById('trophyModalClose').addEventListener('click', closeTrophyModal);
document.getElementById('trophyModal').addEventListener('click', (e) => {
  if (e.target.id === 'trophyModal') closeTrophyModal();
});

// ---- Mini synthétiseur (Web Audio) pour les jingles de célébration ----
// Pas de fichiers audio externes : tout est généré à la volée.
let _milestoneAudioCtx = null;
function getMilestoneAudioCtx() {
  if (!_milestoneAudioCtx) {
    try { _milestoneAudioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (_milestoneAudioCtx.state === 'suspended') _milestoneAudioCtx.resume();
  return _milestoneAudioCtx;
}

function beep(freq, duration, { type = 'sine', delay = 0, vol = 0.22, slideTo } = {}) {
  const ctx = getMilestoneAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  const t0 = ctx.currentTime + delay;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function playMelody(notes, type = 'triangle') {
  notes.forEach(([freq, dur, delay, vol]) => beep(freq, dur, { type, delay, vol: vol || 0.2 }));
}

function playNoiseBurst(duration, delay = 0, vol = 0.18) {
  const ctx = getMilestoneAudioCtx();
  if (!ctx) return;
  const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
  src.connect(gain).connect(ctx.destination);
  src.start(ctx.currentTime + delay);
}

function playMilestoneJingle(name) {
  switch (name) {
    case 'spark': // 3 jours — petite étincelle
      playMelody([[660, 0.12, 0, 0.2], [880, 0.12, 0.1, 0.22], [1320, 0.2, 0.2, 0.22]]);
      break;
    case 'fanfare-small': // 7 / 30 jours
      playMelody([[523, 0.15, 0, 0.22], [659, 0.15, 0.13, 0.22], [784, 0.15, 0.26, 0.22], [1047, 0.35, 0.39, 0.26]], 'square');
      playNoiseBurst(0.4, 0.39, 0.15);
      break;
    case 'roar': // 10 jours — T-Rex
      beep(180, 0.6, { type: 'sawtooth', vol: 0.28, slideTo: 60 });
      playNoiseBurst(0.5, 0.05, 0.18);
      break;
    case 'roar-big': // 120 jours — Dragon
      beep(140, 1.0, { type: 'sawtooth', vol: 0.3, slideTo: 40 });
      beep(90, 0.6, { type: 'sawtooth', delay: 0.3, vol: 0.25, slideTo: 30 });
      playNoiseBurst(0.9, 0.05, 0.22);
      break;
    case 'splash': // 15 jours — Loutre
      playNoiseBurst(0.25, 0, 0.25);
      playMelody([[300, 0.1, 0.12, 0.18], [400, 0.1, 0.24, 0.18], [520, 0.14, 0.36, 0.2]]);
      break;
    case 'brain-ding': // 21 jours
      playMelody([[523, 0.12, 0, 0.2], [659, 0.12, 0.12, 0.2], [784, 0.12, 0.24, 0.2], [1047, 0.25, 0.36, 0.25], [1318, 0.4, 0.5, 0.22]]);
      break;
    case 'fanfare-medal': // 50 jours
      playMelody([[523, 0.18, 0, 0.24], [523, 0.12, 0.2, 0.2], [659, 0.18, 0.34, 0.24], [784, 0.18, 0.54, 0.24], [1047, 0.45, 0.74, 0.28]], 'square');
      playNoiseBurst(0.5, 0.74, 0.15);
      break;
    case 'boing': // 60 jours — Singe
      beep(200, 0.25, { type: 'sine', vol: 0.25, slideTo: 500 });
      beep(500, 0.22, { type: 'sine', delay: 0.25, vol: 0.2, slideTo: 200 });
      break;
    case 'disco-bass': // 75 jours
      playMelody([[110, 0.15, 0, 0.25], [146, 0.15, 0.2, 0.25], [110, 0.15, 0.4, 0.25], [164, 0.2, 0.6, 0.25]], 'square');
      playMelody([[880, 0.06, 0, 0.12], [880, 0.06, 0.2, 0.12], [880, 0.06, 0.4, 0.12], [880, 0.06, 0.6, 0.12]]);
      break;
    case 'trophy-fanfare': // 90 jours
      playMelody([[392, 0.15, 0, 0.22], [523, 0.15, 0.15, 0.22], [659, 0.15, 0.3, 0.22], [784, 0.45, 0.45, 0.28]], 'sawtooth');
      playNoiseBurst(0.4, 0.45, 0.15);
      break;
    case 'mega-fanfare': // 100 jours
      playMelody([[523, 0.15, 0, 0.24], [659, 0.15, 0.15, 0.24], [784, 0.15, 0.3, 0.24], [1047, 0.15, 0.45, 0.26], [1318, 0.55, 0.6, 0.3]], 'square');
      playNoiseBurst(0.5, 0.6, 0.2);
      playNoiseBurst(0.5, 0.9, 0.18);
      playNoiseBurst(0.5, 1.2, 0.16);
      break;
    case 'launch': // 150 jours — Fusée
      beep(80, 1.2, { type: 'sawtooth', vol: 0.28, slideTo: 900 });
      playNoiseBurst(1.2, 0, 0.15);
      break;
    case 'eclipse-gong': // 180 jours
      beep(110, 1.8, { type: 'sine', vol: 0.3 });
      beep(220, 1.8, { type: 'sine', vol: 0.15 });
      break;
    case 'parade-fanfare': // 210 jours
      playMelody([[523, 0.15, 0, 0.24], [659, 0.15, 0.15, 0.24], [784, 0.15, 0.3, 0.24], [1047, 0.15, 0.45, 0.26], [784, 0.15, 0.6, 0.24], [1047, 0.15, 0.75, 0.26], [1318, 0.65, 0.9, 0.3]], 'square');
      playNoiseBurst(0.5, 0.9, 0.2);
      playNoiseBurst(0.5, 1.3, 0.18);
      break;
    case 'glitch': // animation secrète — petit bug "intentionnel"
      beep(1200, 0.05, { type: 'square', vol: 0.18, slideTo: 80 });
      beep(80, 0.05, { type: 'square', delay: 0.08, vol: 0.18, slideTo: 1400 });
      beep(900, 0.06, { type: 'square', delay: 0.16, vol: 0.16, slideTo: 110 });
      playNoiseBurst(0.15, 0.24, 0.2);
      beep(1760, 0.18, { type: 'square', delay: 0.3, vol: 0.2 });
      break;
    case 'romance': // thèmes amour / Saint-Valentin
      playMelody([[523, 0.2, 0, 0.2], [659, 0.2, 0.2, 0.2], [784, 0.3, 0.4, 0.22], [659, 0.2, 0.7, 0.2], [880, 0.45, 0.9, 0.24]]);
      break;
    case 'birthday': // anniversaires (app ou utilisateur)
      playMelody([[523, 0.18, 0, 0.22], [523, 0.18, 0.2, 0.22], [587, 0.2, 0.4, 0.22], [523, 0.18, 0.62, 0.22], [698, 0.2, 0.82, 0.24], [659, 0.45, 1.04, 0.26]], 'square');
      playNoiseBurst(0.4, 1.04, 0.15);
      break;
    case 'boom': // explosion
      beep(70, 0.5, { type: 'sawtooth', vol: 0.32, slideTo: 30 });
      playNoiseBurst(0.6, 0, 0.3);
      beep(1400, 0.08, { type: 'square', delay: 0.02, vol: 0.15 });
      break;
    case 'dawn-chime': // 05h-08h30 — lever du soleil
      playMelody([[392, 0.3, 0, 0.3], [494, 0.3, 0.3, 0.3], [587, 0.3, 0.6, 0.3], [784, 0.6, 0.9, 0.35]]);
      break;
    case 'dusk-chime': // 20h-23h — crépuscule
      playMelody([[587, 0.35, 0, 0.3], [494, 0.35, 0.35, 0.3], [392, 0.35, 0.7, 0.3], [330, 0.6, 1.05, 0.32]]);
      break;
    case 'midnight-chime': // 00h01-00h30 — heure sorcière
      beep(220, 1.2, { type: 'sine', vol: 0.22 });
      beep(330, 1.2, { type: 'sine', delay: 0.4, vol: 0.14 });
      playNoiseBurst(0.3, 0.8, 0.08);
      break;
    case 'robot': // sync iPhone — petits bips robotiques
      for (let i = 0; i < 6; i++) {
        beep(440 + i * 110, 0.08, { type: 'square', delay: i * 0.12, vol: 0.18 });
      }
      beep(880, 0.2, { type: 'square', delay: 0.78, vol: 0.2, slideTo: 1760 });
      playNoiseBurst(0.06, 0.78, 0.06);
      break;
    case 'poop': { // animation "poop" — petit son comique pendant ~10s
      const squelches = 8;
      for (let i = 0; i < squelches; i++) {
        const t = i * 1.2;
        beep(180, 0.18, { type: 'sawtooth', delay: t, vol: 0.18, slideTo: 70 });
        playNoiseBurst(0.12, t + 0.05, 0.12);
      }
      beep(120, 0.4, { type: 'square', delay: squelches * 1.2, vol: 0.15, slideTo: 40 });
      break;
    }
    case 'funky': { // animation "money" — extrait perso de l'utilisateur (15s)
      try {
        const audio = new Audio('sounds/money-song.mp3');
        audio.volume = 0.6;
        audio.play().catch(() => {});
        setTimeout(() => { audio.pause(); }, 15000);
      } catch (e) { /* lecture impossible, on ignore silencieusement */ }
      break;
    }
    case 'shark-boss': { // animation "shark" — boss event mythique (~3,6s)
      // Grondement sous-marin grave.
      beep(50, 0.8, { type: 'sawtooth', vol: 0.3, slideTo: 35 });
      // Bulles + montée de tension.
      playNoiseBurst(0.15, 0.6, 0.1);
      playNoiseBurst(0.15, 0.9, 0.1);
      playNoiseBurst(0.15, 1.2, 0.12);
      beep(150, 1.0, { type: 'sawtooth', delay: 1.2, vol: 0.22, slideTo: 500 });
      // Silence très court avant l'impact (2.0s - 2.4s).
      // Impact aquatique massif.
      beep(60, 0.4, { type: 'sawtooth', delay: 2.4, vol: 0.35, slideTo: 25 });
      playNoiseBurst(0.5, 2.4, 0.3);
      // Cri victorieux très court.
      beep(1000, 0.1, { type: 'square', delay: 2.6, vol: 0.2, slideTo: 1600 });
      beep(1600, 0.15, { type: 'square', delay: 2.7, vol: 0.18, slideTo: 2200 });
      break;
    }
    case 'plane-crash': { // animation "plane" — extrait perso de l'utilisateur
      try {
        const audio = new Audio('sounds/plane-crash.mp3');
        audio.volume = 0.6;
        audio.play().catch(() => {});
        setTimeout(() => { audio.pause(); }, 8000);
      } catch (e) { /* lecture impossible, on ignore silencieusement */ }
      break;
    }
    case 'otter-cry': { // animation "e-otter" — cri de loutre perso de l'utilisateur
      try {
        const audio = new Audio('sounds/otter-cry.mp3');
        audio.volume = 0.6;
        // Les 5 premières secondes sont du bruit blanc : on les saute.
        audio.addEventListener('loadedmetadata', () => { audio.currentTime = 5; });
        audio.play().catch(() => {});
        setTimeout(() => { audio.pause(); }, 3000);
      } catch (e) { /* lecture impossible, on ignore silencieusement */ }
      break;
    }
    default:
      break;
  }
}

function spawnEmojiRain(emojis, count = 30, duration = 2.5) {
  const layer = document.createElement('div');
  layer.className = 'milestone-rain';
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'milestone-rain-piece';
    piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    piece.style.left = (Math.random() * 100) + 'vw';
    piece.style.fontSize = (18 + Math.random() * 26) + 'px';
    piece.style.animationDuration = (duration + Math.random() * 1.5) + 's';
    piece.style.animationDelay = (Math.random() * 0.8) + 's';
    layer.appendChild(piece);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), (duration + 2.5) * 1000);
}

function spawnFireworks(count = 8) {
  const layer = document.createElement('div');
  layer.className = 'milestone-fireworks';
  for (let i = 0; i < count; i++) {
    const burst = document.createElement('div');
    burst.className = 'milestone-firework';
    burst.style.left = (8 + Math.random() * 84) + 'vw';
    burst.style.top = (8 + Math.random() * 55) + 'vh';
    burst.style.animationDelay = (Math.random() * 1.4) + 's';
    const hue = Math.floor(Math.random() * 360);
    for (let j = 0; j < 12; j++) {
      const p = document.createElement('span');
      p.className = 'milestone-firework-particle';
      const angle = (j / 12) * Math.PI * 2;
      const dist = 50 + Math.random() * 40;
      p.style.setProperty('--fx', Math.cos(angle) * dist + 'px');
      p.style.setProperty('--fy', Math.sin(angle) * dist + 'px');
      p.style.background = `hsl(${hue}, 90%, 60%)`;
      burst.appendChild(p);
    }
    layer.appendChild(burst);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3800);
}

function spawnRunner(emoji, trail, topVh) {
  const top = topVh != null ? topVh : (30 + Math.random() * 40);
  const el = document.createElement('div');
  el.className = 'milestone-runner';
  el.textContent = emoji;
  el.style.top = top + 'vh';
  document.body.appendChild(el);
  if (trail) {
    const t = document.createElement('div');
    t.className = 'milestone-runner-trail';
    t.textContent = trail;
    t.style.top = (top + 2) + 'vh';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }
  setTimeout(() => el.remove(), 3000);
}

function spawnVerticalRunner(emoji) {
  const el = document.createElement('div');
  el.className = 'milestone-runner vertical';
  el.textContent = emoji;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function spawnZoomEmoji(emoji, extraClass = '') {
  const el = document.createElement('div');
  el.className = 'milestone-zoom ' + extraClass;
  el.textContent = emoji;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function spawnEclipse() {
  const sun = document.createElement('div');
  sun.className = 'milestone-eclipse milestone-eclipse-sun';
  sun.textContent = '☀️';
  const moon = document.createElement('div');
  moon.className = 'milestone-eclipse milestone-eclipse-moon';
  moon.textContent = '🌑';
  document.body.appendChild(sun);
  document.body.appendChild(moon);
  setTimeout(() => { sun.remove(); moon.remove(); }, 2800);
}

function spawnParade() {
  const animals = ['🦖', '🦦', '🐒', '🐉', '🦄', '🐼', '🐧', '🦋', '🐶', '🐱'];
  animals.forEach((a, i) => setTimeout(() => spawnRunner(a, null, 15 + (i % 5) * 14), i * 220));
}

// ===================== Moteur "premium" (mythique / secret) =====================
// Mini-timeline façon GSAP : enchaîne des callbacks à des instants précis (en s).
function fxTimeline() {
  const calls = [];
  return {
    at(seconds, fn) { calls.push([seconds, fn]); return this; },
    play() { calls.forEach(([s, fn]) => setTimeout(fn, s * 1000)); return this; }
  };
}

// Canvas plein écran pour les particules premium (bulles, splash, glow, kanji).
let fxCanvas = null, fxCtx = null, fxParticles = [], fxRafId = null;
function getFxCanvas() {
  if (fxCanvas) return fxCanvas;
  fxCanvas = document.createElement('canvas');
  fxCanvas.id = 'fxCanvas';
  fxCanvas.style.position = 'fixed';
  fxCanvas.style.inset = '0';
  fxCanvas.style.zIndex = '10009';
  fxCanvas.style.pointerEvents = 'none';
  document.body.appendChild(fxCanvas);
  fxCtx = fxCanvas.getContext('2d');
  const resize = () => { fxCanvas.width = innerWidth; fxCanvas.height = innerHeight; };
  resize();
  window.addEventListener('resize', resize);
  return fxCanvas;
}

function fxAddParticles(list) {
  getFxCanvas();
  fxParticles.push(...list);
  if (!fxRafId) fxLoop();
}

function fxLoop() {
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  fxParticles.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.gravity) p.vy += p.gravity;
    p.life--;
    const t = Math.max(p.life / p.maxLife, 0);
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(Math.max(t, 0), 1);
    if (p.glow) {
      fxCtx.shadowColor = p.color;
      fxCtx.shadowBlur = p.glowSize || 16;
    }
    if (p.type === 'text') {
      fxCtx.font = `${p.size}px sans-serif`;
      fxCtx.fillStyle = p.color;
      fxCtx.fillText(p.char, p.x, p.y);
    } else {
      fxCtx.beginPath();
      fxCtx.fillStyle = p.color;
      fxCtx.arc(p.x, p.y, Math.max(p.size * t, 0.1), 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.restore();
  });
  fxParticles = fxParticles.filter(p => p.life > 0);
  if (fxParticles.length) {
    fxRafId = requestAnimationFrame(fxLoop);
  } else {
    fxRafId = null;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  }
}

// Bulles montant lentement (ambiance sous-marine).
function fxSpawnBubbles(count, durationFrames) {
  getFxCanvas();
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * fxCanvas.width,
      y: fxCanvas.height + Math.random() * 100,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.6 + Math.random() * 1.4),
      size: 2 + Math.random() * 6,
      color: 'rgba(150,220,255,0.55)',
      life: durationFrames + Math.random() * 60,
      maxLife: durationFrames,
      glow: true, glowSize: 6
    });
  }
  fxAddParticles(list);
}

// Splash : explosion radiale de particules cyan/blanches.
function fxSpawnSplash(cx, cy, count = 60) {
  getFxCanvas();
  const list = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 9;
    list.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 5,
      color: Math.random() > 0.5 ? '#00e5ff' : '#ffffff',
      life: 40 + Math.random() * 30,
      maxLife: 60,
      gravity: 0.15,
      glow: true, glowSize: 12
    });
  }
  fxAddParticles(list);
}

// Pluie de kanji lumineux (palier mythique / secret).
function fxSpawnKanjiRain(count = 25) {
  getFxCanvas();
  const kanji = ['水', '力', '龍', '光', '波', '神'];
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      type: 'text',
      char: kanji[Math.floor(Math.random() * kanji.length)],
      x: Math.random() * fxCanvas.width,
      y: -Math.random() * 200,
      vx: 0,
      vy: 2 + Math.random() * 3,
      size: 24 + Math.random() * 24,
      color: '#00e5ff',
      life: 150 + Math.random() * 60,
      maxLife: 150,
      glow: true, glowSize: 10
    });
  }
  fxAddParticles(list);
}

// Aura/glow pulsant — "révélation" du badge mythique.
function fxPulseAura(target) {
  if (!target || !target.animate) return;
  target.animate([
    { boxShadow: '0 0 0px rgba(0,229,255,0)' },
    { boxShadow: '0 0 60px rgba(0,229,255,0.9), 0 0 120px rgba(0,144,255,0.5)' },
    { boxShadow: '0 0 20px rgba(0,229,255,0.4)' }
  ], { duration: 1400, easing: 'ease-out', fill: 'forwards' });
}

// Requin vectoriel (SVG) façon "boss" — silhouette + œil lumineux cyan.
// shadowMode = vraie silhouette plate sombre, sans contour ni œil (étape 3).
function createSharkSVG(size = 220, shadowMode = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-30 -30 330 180');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size * 0.55);
  svg.style.position = 'fixed';
  svg.style.zIndex = shadowMode ? '10002' : '10008';
  svg.style.pointerEvents = 'none';
  svg.style.filter = shadowMode
    ? 'brightness(0) opacity(0.32) blur(6px)'
    : 'drop-shadow(0 0 25px #00e5ff) drop-shadow(0 0 50px #0090ff)';

  const body = document.createElementNS(ns, 'path');
  body.setAttribute('d',
    'M10,80 C40,30 110,15 170,25 C230,33 270,55 290,75 ' +
    'C270,95 230,117 170,125 C110,135 40,120 10,80 ' +
    'L-15,55 L-15,105 Z'
  );
  body.setAttribute('fill', shadowMode ? '#000' : '#0a1830');
  if (!shadowMode) { body.setAttribute('stroke', '#00e5ff'); body.setAttribute('stroke-width', '2'); }
  svg.appendChild(body);

  // Aileron dorsal façon "lame de katana".
  const fin = document.createElementNS(ns, 'path');
  fin.setAttribute('d', 'M120,28 L150,-25 L185,30 Z');
  fin.setAttribute('fill', shadowMode ? '#000' : '#0a1830');
  if (!shadowMode) { fin.setAttribute('stroke', '#00e5ff'); fin.setAttribute('stroke-width', '2'); }
  svg.appendChild(fin);

  if (!shadowMode) {
    const eye = document.createElementNS(ns, 'circle');
    eye.setAttribute('cx', '245');
    eye.setAttribute('cy', '65');
    eye.setAttribute('r', '6');
    eye.setAttribute('fill', '#00e5ff');
    svg.appendChild(eye);
  }
  return svg;
}

// Effet "shark" — "boss event" requin mythique : assombrissement, ombre qui
// passe, surgissement diagonal façon déchirure d'écran, pluie de kanji, demi-tour
// du requin autour du badge, puis disparition dans une vague géante.
// Construit avec le moteur premium (timeline + particules canvas + SVG vectoriel).
function spawnSharkBoss() {
  // 1. L'écran s'assombrit brièvement, comme si tout passait sous l'eau.
  const dark = document.createElement('div');
  dark.className = 'milestone-shark-dark';
  document.body.appendChild(dark);
  setTimeout(() => dark.remove(), 700);

  const tl = fxTimeline();

  // 2-3. Bulles + énorme ombre de requin qui traverse lentement l'écran.
  tl.at(0.5, () => {
    const shadow = createSharkSVG(700, true);
    shadow.style.top = '25vh';
    shadow.style.left = '-60vw';
    document.body.appendChild(shadow);
    shadow.animate([
      { left: '-60vw', transform: 'rotate(-4deg)' },
      { left: '120vw', transform: 'rotate(2deg)' }
    ], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(() => shadow.remove(), 2000);
    fxSpawnBubbles(40, 120);
  });

  // 5-7. Le requin surgit en diagonale, déchire l'écran et révèle le badge.
  tl.at(2.4, () => {
    document.body.classList.add('milestone-screen-tear');
    const shark = createSharkSVG(420);
    shark.style.top = '-30vh';
    shark.style.left = '-30vw';
    document.body.appendChild(shark);
    const anim = shark.animate([
      { top: '-30vh', left: '-30vw', transform: 'rotate(-25deg) scale(0.6)', opacity: 0 },
      { top: '30vh', left: '30vw', transform: 'rotate(35deg) scale(1.3)', opacity: 1, offset: 0.5 },
      { top: '110vh', left: '110vw', transform: 'rotate(40deg) scale(1)', opacity: 0 }
    ], { duration: 1100, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    fxSpawnSplash(window.innerWidth * 0.5, window.innerHeight * 0.5, 70);
    spawnHardShake();
    anim.onfinish = () => {
      shark.remove();
      document.body.classList.remove('milestone-screen-tear');
    };
  });

  // 8. Pluie de kanji lumineuse + aura qui révèle le badge mythique.
  tl.at(3.0, () => {
    fxSpawnKanjiRain(28);
    fxPulseAura(document.querySelector('#streakPopup .streak-popup-card'));
  });

  // 9. Le requin fait un demi-tour stylé autour du badge, comme s'il le protégeait.
  tl.at(3.7, () => {
    const shark = createSharkSVG(180);
    shark.style.top = '50vh';
    shark.style.left = '50vw';
    shark.style.transformOrigin = 'center';
    document.body.appendChild(shark);
    const steps = [];
    const cx = 50, cy = 50, r = 22;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      steps.push({
        top: (cy + Math.sin(a) * r) + 'vh',
        left: (cx + Math.cos(a) * r) + 'vw',
        transform: `rotate(${(a * 180 / Math.PI) + 90}deg)`,
        offset: i / 24
      });
    }
    const anim = shark.animate(steps, { duration: 2200, easing: 'ease-in-out', fill: 'forwards' });
    anim.onfinish = () => shark.remove();
  });

  // 10. Disparition dans une vague géante.
  tl.at(5.7, () => {
    spawnWave();
    fxSpawnSplash(window.innerWidth * 0.5, window.innerHeight * 0.9, 50);
  });

  tl.play();
}

// Effet "plane" — un avion tourne en rond plusieurs fois puis s'écrase au sol.
function spawnPlane(explosionEmojis, comicText) {
  const plane = document.createElement('div');
  plane.className = 'milestone-plane';
  plane.textContent = '✈️';
  document.body.appendChild(plane);
  // Au moment du crash : explosion + tremblement, comme l'effet "explosion".
  setTimeout(() => {
    plane.classList.add('crash');
  }, 3000);
  setTimeout(() => {
    plane.remove();
    spawnExplosion(explosionEmojis || ['💥', '🔥', '⭐'], 20, comicText);
    spawnHardShake();
  }, 3900);
}

// Effet "wave" — un gros raz-de-marée style estampe japonaise qui balaie l'écran.
function spawnWave() {
  const wave = document.createElement('div');
  wave.className = 'milestone-wave';
  wave.textContent = '🌊';
  document.body.appendChild(wave);
  setTimeout(() => wave.remove(), 2600);
}

function playMilestoneEffects(m) {
  if (m.sound) playMilestoneJingle(m.sound);
  switch (m.effect) {
    case 'rain':
      spawnEmojiRain(m.rainEmojis || [m.emoji], 35);
      break;
    case 'fireworks':
      spawnFireworks(8);
      spawnEmojiRain([m.emoji], 12, 3);
      break;
    case 'megafireworks':
      spawnFireworks(18);
      spawnEmojiRain(['💯', '🎉', '✨', '🔥', '🏆', '🌈'], 35, 3.5);
      break;
    case 'runner':
      spawnRunner(m.runner, m.extra && m.extra[0]);
      break;
    case 'runner-rain':
      spawnRunner(m.runner, m.extra && m.extra[0]);
      spawnEmojiRain(m.rainEmojis || [m.emoji], 24);
      break;
    case 'zoom':
      spawnZoomEmoji(m.emoji);
      break;
    case 'medal':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['✨', '⭐', '🏅'], 22);
      break;
    case 'bounce':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnFireworks(6);
      break;
    case 'disco':
      spawnZoomEmoji(m.emoji, 'disco');
      spawnEmojiRain(['🎶', '✨', '🪩', '🎵'], 26);
      break;
    case 'launch':
      spawnVerticalRunner('🚀');
      spawnFireworks(10);
      break;
    case 'eclipse':
      spawnEclipse();
      spawnEmojiRain(['⭐', '✨'], 18);
      break;
    case 'parade':
      spawnParade();
      spawnFireworks(14);
      spawnEmojiRain(['🎆', '🎉', '🎊', '✨', '🌈'], 35, 4);
      break;
    case 'glitch':
      spawnGlitch();
      break;
    case 'love':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['💖', '💕', '🌸', '✨'], 28);
      break;
    case 'birthday':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnFireworks(10);
      spawnEmojiRain(['🎂', '🎉', '🎈', '🎁', '✨'], 30, 3.5);
      break;
    case 'explosion':
      spawnExplosion(m.rainEmojis || ['💥', '✨', '🔥', '⭐'], 24, m.comicText);
      spawnZoomEmoji(m.emoji, 'bounce');
      break;
    case 'money':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['💰', '💵', '💸', '🤑', '💎'], 45, 4.5);
      spawnExplosion(['💵', '💰', '✨'], 14, m.comicText || 'CASH!');
      break;
    case 'wave':
      spawnWave();
      spawnEmojiRain(m.rainEmojis || ['🌊', '💦'], 30, 3);
      break;
    case 'dawn':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['🌅', '☀️', '🐓', '✨'], 22, 3);
      break;
    case 'dusk':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['🌆', '🌇', '⭐', '✨'], 22, 3);
      break;
    case 'midnight':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['🌙', '⭐', '🦉', '✨'], 22, 3);
      break;
    case 'iphone':
      spawnZoomEmoji(m.emoji, 'bounce');
      spawnEmojiRain(['📱', '🍎', '🤖', '📲', '✨'], 30, 3.5);
      break;
    case 'plane':
      spawnPlane(m.rainEmojis, m.comicText);
      break;
    case 'shark':
      spawnSharkBoss();
      break;
    default:
      break;
  }
  // Effets additionnels combinables, indépendants de l'effet principal.
  if (m.shake) spawnHardShake();
  if (m.spin) spawnScreenSpin();
}

// Effet "glitch" — petit bug d'écran volontaire pour les animations secrètes.
function spawnGlitch() {
  document.body.classList.add('milestone-glitch-active');
  const glitchEmojis = ['❓', '⚠️', '◼', '◻', '01', '???'];
  for (let i = 0; i < 16; i++) {
    setTimeout(() => spawnZoomEmoji(glitchEmojis[Math.floor(Math.random() * glitchEmojis.length)], 'glitch-piece'), i * 90);
  }
  setTimeout(() => document.body.classList.remove('milestone-glitch-active'), 1700);
}

// Explosion de particules au centre de l'écran + flash blanc, avec en
// option un effet "comic" (burst façon BD + texte genre "BOOM!").
function spawnExplosion(emojis = ['💥', '✨', '🔥', '⭐'], count = 24, comicText = null) {
  const flash = document.createElement('div');
  flash.className = 'milestone-explosion-flash';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 500);

  if (comicText) {
    const burst = document.createElement('div');
    burst.className = 'milestone-comic-burst';
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 750);

    const text = document.createElement('div');
    text.className = 'milestone-comic-text';
    text.textContent = comicText;
    document.body.appendChild(text);
    setTimeout(() => text.remove(), 1050);
  }

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'milestone-explosion-piece';
    piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    const angle = Math.random() * Math.PI * 2;
    const dist = 180 + Math.random() * 320;
    piece.style.setProperty('--ex', `${Math.cos(angle) * dist}px`);
    piece.style.setProperty('--ey', `${Math.sin(angle) * dist}px`);
    piece.style.setProperty('--er', `${(Math.random() - 0.5) * 720}deg`);
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 950);
  }
}

// Fait tourner l'écran entier brièvement (effet "transformation"/impact).
function spawnScreenSpin() {
  const root = document.body;
  root.classList.add('milestone-screen-spin');
  setTimeout(() => root.classList.remove('milestone-screen-spin'), 1150);
}

// Tremblement renforcé de l'écran (impact fort).
function spawnHardShake() {
  const root = document.body;
  root.classList.add('milestone-shake-hard');
  setTimeout(() => root.classList.remove('milestone-shake-hard'), 650);
}

function clearMilestoneTheme(popup) {
  popup.className = popup.className
    .split(/\s+/)
    .filter(c => !/^theme-/.test(c) && !/^rarity-/.test(c) && c !== 'milestone-disco')
    .join(' ');
}

function applyAnimationTheme(m) {
  const popup = document.getElementById('streakPopup');
  clearMilestoneTheme(popup);
  if (!m) return null;
  if (m.theme) popup.classList.add('theme-' + m.theme);
  if (m.rarity) popup.classList.add('rarity-' + m.rarity);
  if (m.effect === 'disco') popup.classList.add('milestone-disco');
  return m;
}

function spawnStreakConfetti(emojis = STREAK_CONFETTI_EMOJIS) {
  const card = document.querySelector('#streakPopup .streak-popup-card');
  if (!card) return;
  const old = card.querySelector('.streak-confetti');
  if (old) old.remove();
  const layer = document.createElement('div');
  layer.className = 'streak-confetti';
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('span');
    piece.className = 'streak-confetti-piece';
    piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    const angle = Math.random() * Math.PI * 2;
    const dist = 120 + Math.random() * 220;
    piece.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    piece.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    piece.style.setProperty('--r', `${(Math.random() - 0.5) * 540}deg`);
    piece.style.animationDelay = `${Math.random() * 0.2}s`;
    layer.appendChild(piece);
  }
  card.appendChild(layer);
  setTimeout(() => layer.remove(), 2200);
}

// Si deux animations veulent s'afficher à peu près au même moment (ex :
// l'animation de lancement à 600ms et l'animation d'actualisation lancée
// par une recherche très rapide), elles se marchaient dessus sur le même
// popup (contenu écrasé en plein milieu, fermeture prématurée). On les met
// en file et on les affiche l'une après l'autre.
let _streakPopupQueue = [];
let _streakPopupBusy = false;

function showStreakPopup(streak, animOverride) {
  if (_streakPopupBusy) {
    _streakPopupQueue.push([streak, animOverride]);
    return;
  }
  _streakPopupBusy = true;

  const popup = document.getElementById('streakPopup');
  const title = document.getElementById('streakPopupTitle');
  const day = document.getElementById('streakPopupDay');
  const quote = document.getElementById('streakPopupQuote');
  const icon = document.getElementById('streakPopupIcon');
  popup.classList.remove('broken');

  const milestone = applyAnimationTheme(animOverride || getTodaysAnimation(streak));

  // Enregistrer l'animation dans l'historique pour qu'elle apparaisse dans la galerie
  if (milestone && milestone.id) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const rolls = getDailyRolls();
    // On peut avoir plusieurs animations le même jour (crépuscule + palier, etc.)
    // On les stocke sous des clés composées pour ne pas écraser la précédente.
    const baseKey = todayKey;
    let key = baseKey;
    let n = 1;
    while (rolls[key] && rolls[key].id !== milestone.id) { key = `${baseKey}_${n++}`; }
    if (!rolls[key]) {
      rolls[key] = { id: milestone.id, rarity: milestone.rarity || 'common', date: todayKey };
      saveDailyRolls(rolls);
    }
  }

  const displayStreakNum = (milestone && milestone.streak) || streak;
  if (day) {
    day.textContent = displayStreakNum >= 1
      ? `${displayStreakNum} jour${displayStreakNum === 1 ? '' : 's'} de série`
      : '';
  }
  if (milestone) {
    // L'animation de lancement (titre "Défaut") ne doit pas donner
    // l'impression que la streak vient d'être actualisée : on garde un
    // titre neutre, le nombre de jours reste affiché en sous-titre.
    title.textContent = milestone.randomQuote
      ? 'Bon retour ! 🔥'
      : milestone.title;
    quote.textContent = (milestone.randomQuote || milestone.quoteOverride)
      ? MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]
      : milestone.text;
    icon.innerHTML = `<span class="streak-popup-milestone-emoji">${milestone.emoji}</span>`;
  } else {
    title.textContent = streak >= 1
      ? `Waow, ${streak}${streak === 1 ? 'er' : 'ème'} jour de série !`
      : `Bienvenue !`;
    quote.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    icon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40"><path d="M12 2c1 3-3 4-3 8a3 3 0 0 0 6 0c0-1-.5-2-1-2.5 2 0 4 2 4 5.5a6 6 0 0 1-12 0C6 8 9 6 12 2z"/></svg>';
  }

  popup.classList.add('show');
  spawnStreakConfetti();
  if (milestone) setTimeout(() => playMilestoneEffects(milestone), 150);

  const close = () => {
    popup.classList.remove('show');
    _streakPopupBusy = false;
    if (_streakPopupQueue.length) {
      const [nextStreak, nextAnim] = _streakPopupQueue.shift();
      // Petit délai entre deux popups pour laisser le temps de lire/fermer
      // le précédent avant que le suivant n'apparaisse.
      setTimeout(() => showStreakPopup(nextStreak, nextAnim), 1500);
    }
  };
  setTimeout(close, milestone ? 5500 : 3500);
  popup.addEventListener('click', close, { once: true });
}

function showStreakBrokenPopup(lostStreak) {
  const popup = document.getElementById('streakPopup');
  const title = document.getElementById('streakPopupTitle');
  const quote = document.getElementById('streakPopupQuote');
  const icon = document.getElementById('streakPopupIcon');
  const flash = document.getElementById('streakFlash');
  const day = document.getElementById('streakPopupDay');
  if (day) day.textContent = '';
  clearMilestoneTheme(popup);
  popup.classList.add('broken');
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40"><path d="M17.5 6.5l-2 2-2.1-2.1 2-2a3 3 0 1 1 4.2 4.2l-2 2-1.4-1.4 2-2a1 1 0 0 0-1.4-1.4zM6.5 17.5l2-2 2.1 2.1-2 2A3 3 0 1 1 4.4 15.4l2-2 1.4 1.4-2 2a1 1 0 0 0 1.4 1.4zM9.5 13l-1.4-1.4 1.4-1.4 1.4 1.4L9.5 13zm5.4-1.4L13.5 13l-1.4-1.4 1.4-1.4 1.4 1.4zm-2.8 5.7l-1.4-1.4 1.4-1.4 1.4 1.4-1.4 1.4zm1.4-8.6l-1.4-1.4L13.5 6l1.4 1.4-1.4 1.3z"/></svg>';
  title.textContent = `Chaîne cassée !`;
  const n = lostStreak || 0;
  quote.innerHTML = (n > 0
    ? `Tu perds ta série de <span class="streak-lost-num">${n}</span> jour${n === 1 ? '' : 's'} — elle repart de zéro.<br>Allez, on relance ça aujourd'hui !`
    : `Tu as manqué un jour — la série repart de zéro. Allez, on relance ça aujourd'hui !`);
  popup.classList.add('show');
  popup.classList.add('shake');
  spawnStreakConfetti(STREAK_BROKEN_EMOJIS);
  // Flash rouge pour l'impact
  flash.classList.remove('flash');
  // force reflow so the animation can replay
  void flash.offsetWidth;
  flash.classList.add('flash');
  // Reste affichée jusqu'à ce que l'utilisateur clique pour la fermer.
  const close = () => {
    popup.classList.remove('show');
    popup.classList.remove('broken');
    popup.classList.remove('shake');
    icon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40"><path d="M12 2c1 3-3 4-3 8a3 3 0 0 0 6 0c0-1-.5-2-1-2.5 2 0 4 2 4 5.5a6 6 0 0 1-12 0C6 8 9 6 12 2z"/></svg>';
  };
  popup.addEventListener('click', close, { once: true });
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Cache local du dernier état connu du Gist (streak + dernier jour actif),
// pour détecter une actualisation pendant l'usage sans re-interroger le
// Gist à chaque recherche.
function getGhCache() {
  try { return JSON.parse(localStorage.getItem('streak_gh_cache') || 'null'); } catch { return null; }
}
function setGhCache(streak, lastActive) {
  try { localStorage.setItem('streak_gh_cache', JSON.stringify({ streak, lastActive })); } catch {}
}

// Mémorise la dernière streak affichée, pour détecter un check-in iPhone
// (le Gist annonce une streak supérieure à celle qu'on connaissait).
function getKnownStreak() {
  try { return JSON.parse(localStorage.getItem('streak_known_value') || 'null'); } catch { return null; }
}
function setKnownStreak(streak) {
  try { localStorage.setItem('streak_known_value', JSON.stringify(streak)); } catch {}
}

// Appelé pendant l'usage de l'app (ex : à chaque recherche). On ne pousse
// +1 vers le Gist (et on n'affiche l'animation d'actualisation) que si son
// dernier jour actif est "hier" — la streak avance réellement d'un jour.
// Si le Gist est déjà à jour pour aujourd'hui, il n'y a rien à actualiser.
async function checkStreakUpdate() {
  const cache = getGhCache();
  const today = todayKey();
  const yesterday = yesterdayKey();

  if (cache && cache.lastActive === today) {
    // Déjà à jour pour aujourd'hui : pas d'actualisation.
    return;
  }

  const newStreak = (cache && cache.lastActive === yesterday) ? (cache.streak || 0) + 1 : 1;
  const result = await window.jisho.setStreak(newStreak, today);
  const finalStreak = (result && result.ok) ? result.streak : newStreak;
  const finalLastActive = (result && result.ok) ? result.lastActive : today;
  setGhCache(finalStreak, finalLastActive);

  setKnownStreak(finalStreak);
  displayStreak(finalStreak);
  const anim = getTodaysAnimation(finalStreak);
  showStreakPopup(finalStreak, anim);
}

(function initStreakUI() {
  // Afficher immédiatement la valeur connue localement (sans délai visible)
  const known = getKnownStreak();
  const local = getCurrentStreak();
  displayStreak(known != null ? known : local);

  // Synchroniser avec le Gist en arrière-plan
  (async () => {
    const yesterday = yesterdayKey();
    const ghResult = await window.jisho.getStreak();

    if (!ghResult || !ghResult.ok) {
      // Gist non configuré/indisponible : fallback sur l'historique local.
      setGhCache(local, getLastActiveDate());
      setKnownStreak(local);
      displayStreak(local);
      for (const anim of getLaunchAnimations(local)) showStreakPopup(local, anim);
      return;
    }

    const { streak: ghStreak, lastActive: ghLastActive } = ghResult;

    if (known != null && ghStreak > known) {
      // Le Gist a progressé sans nous (check-in iPhone) : on adopte sa valeur.
      setGhCache(ghStreak, ghLastActive);
      setKnownStreak(ghStreak);
      displayStreak(ghStreak);
      for (const anim of getLaunchAnimations(ghStreak, { iphoneCheckin: true })) showStreakPopup(ghStreak, anim);
    } else if (ghLastActive && ghLastActive < yesterday) {
      // Plus d'un jour sans activité : la chaîne est cassée, on repart de zéro.
      showStreakBrokenPopup(ghStreak);
      await window.jisho.setStreak(0, null);
      setGhCache(0, null);
      setKnownStreak(0);
      displayStreak(0);
    } else {
      // Cas normal : on affiche la valeur du Gist et l'animation de lancement.
      setGhCache(ghStreak, ghLastActive);
      setKnownStreak(ghStreak);
      displayStreak(ghStreak);
      for (const anim of getLaunchAnimations(ghStreak)) showStreakPopup(ghStreak, anim);
    }
  })();
})();

// ---- Clipboard ----
document.getElementById('pasteBtn').addEventListener('click', async () => {
  const text = await window.jisho.readClipboard();
  if (text) {
    document.getElementById('searchInput').value = text;
    updateClearBtn();
    showToast('Phrase collée depuis le presse-papiers');
    doSearch();
  }
});

// Global shortcut from main process — text paste
window.jisho.onPaste(text => {
  document.getElementById('searchInput').value = text;
  updateClearBtn();
  showToast('Phrase collée — Ctrl+Shift+J');
  doSearch();
});

// Global shortcut — image OCR
window.jisho.onOcrStart(() => {
  showToast('OCR en cours… détection du texte japonais…');
});

window.jisho.onOcrResult(text => {
  if (!text) {
    showToast('Aucun texte japonais détecté dans l\'image');
    return;
  }
  document.getElementById('searchInput').value = text;
  updateClearBtn();
  doSearch();
});

// ---- Events ----
document.getElementById('resetHistoryBtn').addEventListener('click', () => {
  localStorage.removeItem(HISTORY_KEY);
  localStorage.removeItem('searched_keys');
  localStorage.removeItem('view_counts');
  searchedKeys.clear();
  viewCounts = {};
  renderHistory();
  renderHistoryPanel();
  document.getElementById('historyDropdown').style.display = 'none';
  // Refresh token colors/badges if tokens are visible
  tokensData.forEach(tok => {
    updateTokenColor(tok.surface);
    const el = document.querySelector(`.token[data-surface="${CSS.escape(tok.surface)}"]`);
    if (el) { const b = el.querySelector('.token-badge'); if (b) b.remove(); }
  });
  showToast('Historique réinitialisé');
});
const searchInput = document.getElementById('searchInput');
const clearInputBtn = document.getElementById('clearInputBtn');
function updateClearBtn() {
  clearInputBtn.style.display = searchInput.value ? 'flex' : 'none';
}
searchInput.addEventListener('input', updateClearBtn);
clearInputBtn.addEventListener('click', () => {
  searchInput.value = '';
  clearInputBtn.style.display = 'none';
  searchInput.focus();
});

document.getElementById('searchBtn').addEventListener('click', doSearch);
document.getElementById('searchInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSearch(); }
});

// Expansion de la barre de recherche au survol/focus
(function () {
  const el = document.getElementById('searchInput');
  function expand() {
    el.style.height = '38px';
    const h = Math.min(el.scrollHeight, 260);
    el.style.height = h + 'px';
    el.style.overflowY = el.scrollHeight > 260 ? 'auto' : 'hidden';
  }
  function collapse() {
    if (document.activeElement === el) return;
    el.style.height = '38px';
    el.style.overflowY = 'hidden';
  }
  el.addEventListener('focus', expand);
  el.addEventListener('blur', collapse);
  el.addEventListener('input', expand);
})();

// In-app shortcut Ctrl+Shift+V
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v')) {
    e.preventDefault();
    document.getElementById('pasteBtn').click();
  }
});

// Init saved count
(async () => {
  const list = await window.jisho.vocabList();
  document.getElementById('savedCount').textContent = list.length;
})();

// ---- DeepL modal ----
async function openDeeplModal() {
  const key = await window.jisho.getDeeplKey().catch(() => '');
  const enabled = await window.jisho.getDeeplEnabled().catch(() => false);
  if (key && enabled) {
    // Disable but keep the key
    await window.jisho.setDeeplEnabled(false);
    updateDeeplBtn(false);
    document.getElementById('deeplQuota').textContent = '';
    translationCache = await window.jisho.cacheLoad() || {};
    showToast('DeepL désactivé');
    return;
  }
  if (key && !enabled) {
    // Re-enable with existing key
    await window.jisho.setDeeplEnabled(true);
    updateDeeplBtn(true);
    translationCache = await window.jisho.cacheLoad() || {};
    refreshDeeplQuota();
    showToast('DeepL activé ✓');
    return;
  }
  // No key yet — open modal
  document.getElementById('deeplKeyInput').value = '';
  document.getElementById('deeplModal').style.display = 'flex';
}
function closeDeeplModal() {
  document.getElementById('deeplModal').style.display = 'none';
}
async function saveDeeplKey() {
  const key = document.getElementById('deeplKeyInput').value.trim();
  await window.jisho.setDeeplKey(key);
  closeDeeplModal();
  updateDeeplBtn(!!key);
  showToast(key ? 'DeepL activé ✓' : 'DeepL désactivé');
  translationCache = await window.jisho.cacheLoad() || {};
  if (key) refreshDeeplQuota();
}
function updateDeeplBtn(active) {
  const btn = document.getElementById('deeplBtn');
  const label = document.getElementById('deeplBtnLabel');
  if (active) {
    btn.classList.add('active');
    label.textContent = 'DeepL activé';
  } else {
    btn.classList.remove('active');
    label.textContent = 'Passer à DeepL ?';
  }
}
document.getElementById('deeplBtn').addEventListener('click', openDeeplModal);
document.getElementById('deeplCancelBtn').addEventListener('click', closeDeeplModal);
document.getElementById('deeplSaveBtn').addEventListener('click', saveDeeplKey);
document.getElementById('tabDef').addEventListener('click', () => switchTab('def'));
document.getElementById('tabSaved').addEventListener('click', () => switchTab('saved'));
document.getElementById('tabHistory').addEventListener('click', () => switchTab('history'));
document.getElementById('tabYoutube').addEventListener('click', () => switchTab('youtube'));

// ---- Onglet YouTube : sous-titres ----
let ytSegments = [];
let ytPage = 0;
const YT_PAGE_SIZE = 3;

function formatYtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function renderYtPage() {
  const list = document.getElementById('ytSubsList');
  const totalPages = Math.max(1, Math.ceil(ytSegments.length / YT_PAGE_SIZE));
  if (ytPage >= totalPages) ytPage = totalPages - 1;
  if (ytPage < 0) ytPage = 0;
  const start = ytPage * YT_PAGE_SIZE;
  const pageSegs = ytSegments.slice(start, start + YT_PAGE_SIZE);
  list.innerHTML = pageSegs.map((seg, i) => {
    const idx = start + i;
    const text = seg.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<div class="yt-sub-item" data-idx="${idx}">
      <span class="yt-sub-time">${formatYtTime(seg.start)}</span>
      <span class="yt-sub-text">${text}</span>
    </div>`;
  }).join('');
  list.querySelectorAll('.yt-sub-item').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx, 10);
      const seg = ytSegments[idx];
      if (!seg) return;
      list.querySelectorAll('.yt-sub-item.active').forEach(a => a.classList.remove('active'));
      el.classList.add('active');
      document.getElementById('searchInput').value = seg.text;
      updateClearBtn();
      doSearch();
    });
  });
  document.getElementById('ytPageInfo').textContent = `${ytPage + 1} / ${totalPages}`;
  document.getElementById('ytPrevBtn').disabled = ytPage <= 0;
  document.getElementById('ytNextBtn').disabled = ytPage >= totalPages - 1;
}

document.getElementById('ytPrevBtn').addEventListener('click', () => {
  if (ytPage > 0) { ytPage--; renderYtPage(); }
});
document.getElementById('ytNextBtn').addEventListener('click', () => {
  const totalPages = Math.max(1, Math.ceil(ytSegments.length / YT_PAGE_SIZE));
  if (ytPage < totalPages - 1) { ytPage++; renderYtPage(); }
});

async function loadYoutubeSubs() {
  const url = document.getElementById('ytUrlInput').value.trim();
  if (!url) return;
  const status = document.getElementById('ytStatus');
  const result = document.getElementById('ytResult');
  const loadBtn = document.getElementById('ytLoadBtn');
  result.style.display = 'none';
  status.style.display = '';
  status.textContent = 'Récupération des sous-titres…';
  loadBtn.disabled = true;
  try {
    const res = await window.jisho.youtubeSubtitles(url);
    if (!res || !res.ok) {
      const messages = {
        'invalid-url': "Lien YouTube non reconnu.",
        'no-captions': "Cette vidéo n'a pas de sous-titres.",
        'no-japanese-track': "Aucun sous-titre japonais n'est disponible pour cette vidéo.",
        'parse-error': "Impossible de lire les sous-titres de cette vidéo.",
        'fetch-error': "Erreur lors de la récupération de la vidéo."
      };
      status.textContent = messages[res && res.error] || "Erreur inconnue.";
      return;
    }
    ytSegments = res.segments || [];
    ytPage = 0;
    if (!ytSegments.length) {
      status.textContent = "Aucun sous-titre exploitable trouvé.";
      return;
    }
    status.style.display = 'none';
    result.style.display = '';
    document.getElementById('ytTitle').textContent = res.title || '';
    renderYtPage();
  } catch {
    status.textContent = "Erreur lors de la récupération des sous-titres.";
  } finally {
    loadBtn.disabled = false;
  }
}

document.getElementById('ytLoadBtn').addEventListener('click', loadYoutubeSubs);
document.getElementById('ytUrlInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') loadYoutubeSubs();
});
document.getElementById('kanjiBtn').addEventListener('click', async () => {
  const modal = document.getElementById('kanjiModal');
  const body = document.getElementById('kanjiModalBody');
  const kanjiList = [...new Set((currentWord || '').split(''))].filter(ch => /[一-龯]/.test(ch));
  modal.style.display = 'flex';
  if (!kanjiList.length) {
    body.innerHTML = `<div class="kanji-modal-empty">Ce mot ne contient pas de kanji.</div>`;
    return;
  }
  body.innerHTML = `<div class="kanji-modal-empty">Chargement…</div>`;
  try {
    const infos = await window.jisho.kanjiInfo(kanjiList);
    body.innerHTML = infos.map(k => {
      const meanings = k.meanings.length ? k.meanings.join(', ') : '—';
      const readings = [
        k.kun.length ? `<b>Kun:</b> ${k.kun.join('、')}` : '',
        k.on.length ? `<b>On:</b> ${k.on.join('、')}` : ''
      ].filter(Boolean).join(' &nbsp; ');
      const stats = [
        k.jlpt ? `<span>JLPT ${k.jlpt}</span>` : '',
        k.grade ? `<span>${k.grade}</span>` : '',
        k.strokes ? `<span>${k.strokes} traits</span>` : ''
      ].filter(Boolean).join('');
      return `<div class="kanji-card">
        <div class="kanji-card-char">${k.kanji}</div>
        <div class="kanji-card-body">
          <div class="kanji-card-meanings">${meanings}</div>
          ${readings ? `<div class="kanji-card-readings">${readings}</div>` : ''}
          ${stats ? `<div class="kanji-card-stats">${stats}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  } catch {
    body.innerHTML = `<div class="kanji-modal-empty">Impossible de charger les informations sur les kanji.</div>`;
  }
});
document.getElementById('kanjiModalClose').addEventListener('click', () => {
  document.getElementById('kanjiModal').style.display = 'none';
});
document.getElementById('kanjiModal').addEventListener('click', e => {
  if (e.target === document.getElementById('kanjiModal'))
    document.getElementById('kanjiModal').style.display = 'none';
});
document.getElementById('statsModalBtn').addEventListener('click', () => {
  document.getElementById('statsModal').style.display = 'flex';
  renderStats();
});
document.getElementById('statsModalClose').addEventListener('click', () => {
  document.getElementById('statsModal').style.display = 'none';
});
document.getElementById('statsModal').addEventListener('click', e => {
  if (e.target === document.getElementById('statsModal'))
    document.getElementById('statsModal').style.display = 'none';
});
// ---- Custom shortcuts (header) ----
const DEFAULT_SHORTCUTS = [
  { id: '_jisho', name: 'Jisho.org', url: 'https://jisho.org', icon: null,
    _svg: `<svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><rect width="16" height="16" rx="3" fill="#4CAF7D"/><text x="8" y="12" text-anchor="middle" font-family="serif" font-size="11" font-weight="bold" fill="white">J</text></svg>` },
  { id: '_nhk', name: 'NHK News Easy', url: 'https://www3.nhk.or.jp/news/easy/', icon: null,
    _svg: `<svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><rect width="16" height="16" rx="3" fill="#003087"/><text x="8" y="11.5" text-anchor="middle" font-family="sans-serif" font-size="5.5" font-weight="bold" fill="white">NHK</text></svg>` },
];

function loadCustomShortcuts() {
  try {
    return JSON.parse(localStorage.getItem('custom_shortcuts') || '[]');
  } catch {
    return [];
  }
}

function saveCustomShortcuts(list) {
  localStorage.setItem('custom_shortcuts', JSON.stringify(list));
}

// Pas de favicon via Internet (bloqué par la CSP / réseau) : on génère une
// petite icône carrée colorée avec la première lettre du nom, comme pour
// Jisho.org et NHK.
function shortcutColor(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue}, 55%, 42%)`;
}

function escapeXml(str) {
  return str.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}

function shortcutIconSvg(name) {
  const letter = escapeXml((name.trim()[0] || '?').toUpperCase());
  const color = shortcutColor(name);
  return `<svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
    <rect width="16" height="16" rx="3" fill="${color}"/>
    <text x="8" y="11.5" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="bold" fill="white">${letter}</text>
  </svg>`;
}

function _buildShortcutBtn({ name, url, icon, _svg }, onRemove) {
  const btn = document.createElement('button');
  btn.className = 'btn-ext';
  btn.setAttribute('data-tip', name);
  if (_svg) {
    btn.insertAdjacentHTML('afterbegin', _svg);
  } else if (icon) {
    const img = document.createElement('img');
    img.src = icon;
    img.width = 16; img.height = 16; img.alt = '';
    img.onerror = () => { img.replaceWith(...new DOMParser().parseFromString(shortcutIconSvg(name), 'text/html').body.childNodes); };
    btn.appendChild(img);
  } else {
    btn.insertAdjacentHTML('afterbegin', shortcutIconSvg(name));
  }
  const remove = document.createElement('button');
  remove.className = 'btn-ext-remove';
  remove.textContent = '✕';
  remove.title = 'Supprimer ce raccourci';
  remove.addEventListener('click', (e) => { e.stopPropagation(); onRemove(); });
  btn.appendChild(remove);
  btn.addEventListener('click', () => window.jisho.openExternal(url));
  return btn;
}

function loadHiddenDefaults() {
  try { return JSON.parse(localStorage.getItem('hidden_default_shortcuts') || '[]'); } catch { return []; }
}
function saveHiddenDefaults(list) { localStorage.setItem('hidden_default_shortcuts', JSON.stringify(list)); }

function renderCustomShortcuts() {
  const container = document.getElementById('customShortcuts');
  container.innerHTML = '';
  const hidden = loadHiddenDefaults();

  // Raccourcis par défaut (Jisho, NHK) supprimables
  DEFAULT_SHORTCUTS.forEach(s => {
    if (hidden.includes(s.id)) return;
    const btn = _buildShortcutBtn(s, () => {
      saveHiddenDefaults([...loadHiddenDefaults(), s.id]);
      renderCustomShortcuts();
    });
    container.appendChild(btn);
  });

  // Raccourcis utilisateur
  const shortcuts = loadCustomShortcuts();
  shortcuts.forEach((s, i) => {
    const btn = _buildShortcutBtn(s, () => {
      const updated = loadCustomShortcuts();
      updated.splice(i, 1);
      saveCustomShortcuts(updated);
      renderCustomShortcuts();
    });
    container.appendChild(btn);

    if (!s.icon) {
      window.jisho.fetchFavicon(s.url).then(icon => {
        if (!icon) return;
        const current = loadCustomShortcuts();
        if (current[i] && current[i].url === s.url) {
          current[i].icon = icon;
          saveCustomShortcuts(current);
          renderCustomShortcuts();
        }
      }).catch(() => {});
    }
  });
}

renderCustomShortcuts();

// Resizable panels (résultats / détail)
(function initPanelResizer() {
  const resizer = document.getElementById('panelResizer');
  const main = document.querySelector('.main');
  if (!resizer || !main) return;

  const MIN_WIDTH = 220;
  const MAX_WIDTH = 700;

  const saved = parseInt(localStorage.getItem('detail_panel_width') || '', 10);
  if (!isNaN(saved)) {
    main.style.setProperty('--detail-width', `${Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, saved))}px`);
  }

  let dragging = false;

  resizer.addEventListener('mousedown', (e) => {
    dragging = true;
    resizer.classList.add('dragging');
    document.body.classList.add('resizing-panels');
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const rect = main.getBoundingClientRect();
    let width = rect.right - e.clientX;
    width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
    main.style.setProperty('--detail-width', `${width}px`);
  });

  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove('dragging');
    document.body.classList.remove('resizing-panels');
    const width = parseInt(getComputedStyle(main).getPropertyValue('--detail-width'), 10);
    if (!isNaN(width)) localStorage.setItem('detail_panel_width', String(width));
  });
})();

document.getElementById('openAnkiBtn').addEventListener('click', async () => {
  const btn = document.getElementById('openAnkiBtn');
  btn.disabled = true;
  try {
    const result = await window.jisho.openAnki();
    if (result.ok) {
      showToast(result.alreadyOpen ? 'Anki est déjà ouvert ✓' : 'Anki est en cours d\'ouverture...');
    } else {
      showToast('Anki est introuvable — vérifie qu\'il est installé.');
    }
  } catch {
    showToast('Impossible d\'ouvrir Anki.');
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('addShortcutBtn').addEventListener('click', () => {
  document.getElementById('shortcutNameInput').value = '';
  document.getElementById('shortcutUrlInput').value = '';
  document.getElementById('shortcutModal').style.display = 'flex';
  document.getElementById('shortcutNameInput').focus();
});
document.getElementById('shortcutModalCancel').addEventListener('click', () => {
  document.getElementById('shortcutModal').style.display = 'none';
});
document.getElementById('shortcutModal').addEventListener('click', e => {
  if (e.target === document.getElementById('shortcutModal'))
    document.getElementById('shortcutModal').style.display = 'none';
});
document.getElementById('shortcutModalSave').addEventListener('click', async () => {
  const name = document.getElementById('shortcutNameInput').value.trim();
  let url = document.getElementById('shortcutUrlInput').value.trim();
  if (!name || !url) {
    showToast('Indique un nom et une URL.');
    return;
  }
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try { new URL(url); } catch {
    showToast('URL invalide.');
    return;
  }
  const saveBtn = document.getElementById('shortcutModalSave');
  saveBtn.disabled = true;
  let icon = null;
  try {
    icon = await window.jisho.fetchFavicon(url);
  } catch {}
  saveBtn.disabled = false;
  const shortcuts = loadCustomShortcuts();
  shortcuts.push({ name, url, icon });
  saveCustomShortcuts(shortcuts);
  renderCustomShortcuts();
  document.getElementById('shortcutModal').style.display = 'none';
  showToast('Raccourci ajouté ✓');
});
document.getElementById('settingsBtn').addEventListener('click', () => {
  document.getElementById('settingsModal').style.display = 'flex';
  initSettingsPanel();
});
document.getElementById('settingsModalClose').addEventListener('click', () => {
  document.getElementById('settingsModal').style.display = 'none';
});
document.getElementById('settingsModal').addEventListener('click', e => {
  if (e.target === document.getElementById('settingsModal'))
    document.getElementById('settingsModal').style.display = 'none';
});
document.getElementById('historyList').addEventListener('click', e => {
  const del = e.target.closest('.history-item-del');
  if (del) {
    saveHistory(loadHistory().filter(en => en.phrase !== del.dataset.phrase));
    renderHistoryPanel();
    renderHistory();
    return;
  }
  const item = e.target.closest('.history-item');
  if (item) {
    document.getElementById('searchInput').value = item.dataset.phrase;
    updateClearBtn();
    switchTab('def');
    doSearch();
  }
});
document.getElementById('addBtn').addEventListener('click', toggleSave);
document.getElementById('savedList').addEventListener('click', e => {
  const btn = e.target.closest('.si-del');
  if (btn) {
    const word = btn.dataset.word;
    window.jisho.vocabRemove(word).then(() => { showToast(`${word} supprimé`); renderSaved(); });
    return;
  }
  const main = e.target.closest('.si-main');
  if (main) {
    const word = main.dataset.word;
    document.getElementById('searchInput').value = word;
    updateClearBtn();
    switchTab('def');
    doSearch().then(() => {
      // auto-select the token matching the word
      const tok = tokensData.find(t => t.surface === word || t.base === word);
      if (tok) selectWord(tok.surface);
      else if (tokensData.length) selectWord(tokensData[0].surface);
    });
  }
});

document.getElementById('ankiImportBtn').addEventListener('click', async () => {
  const list = await window.jisho.vocabList();
  const unimported = list.filter(r => !r.anki_imported);
  if (!unimported.length) return;
  const errEl = document.getElementById('ankiError');
  errEl.style.display = 'none';
  document.getElementById('ankiImportBtn').disabled = true;
  const result = await window.jisho.ankiImport(unimported);
  document.getElementById('ankiImportBtn').disabled = false;
  if (!result.ok) {
    errEl.textContent = result.error;
    errEl.style.display = '';
    return;
  }
  await window.jisho.vocabMarkImported(unimported.map(r => r.word));
  const msg = [
    result.added   ? `${result.added} ajouté(s)` : '',
    result.skipped ? `${result.skipped} déjà présent(s)` : ''
  ].filter(Boolean).join(', ');
  showToast(`Anki : ${msg} ✓`);
  renderSaved();
});

async function refreshDeeplQuota() {
  const usage = await window.jisho.getDeeplUsage();
  const el = document.getElementById('deeplQuota');
  if (usage) {
    const remaining = usage.limit - usage.used;
    el.textContent = `${remaining.toLocaleString()} chars restants`;
  } else {
    el.textContent = '';
  }
}

// Init DeepL button state
Promise.all([window.jisho.getDeeplKey(), window.jisho.getDeeplEnabled()]).then(([key, enabled]) => {
  updateDeeplBtn(!!(key && enabled));
  if (key && enabled) refreshDeeplQuota();
});

// ---- Settings panel ----
function acceleratorToDisplay(acc) {
  return acc
    .replace('CommandOrControl', 'Ctrl')
    .replace(/\+/g, ' + ');
}

const ELECTRON_KEY_MAP = {
  ' ': 'Space', 'ArrowUp': 'Up', 'ArrowDown': 'Down',
  'ArrowLeft': 'Left', 'ArrowRight': 'Right',
  'Enter': 'Return', 'Escape': 'Escape', 'Tab': 'Tab',
  'Delete': 'Delete', 'Backspace': 'Backspace', 'Insert': 'Insert',
  'Home': 'Home', 'End': 'End', 'PageUp': 'PageUp', 'PageDown': 'PageDown',
  'F1':'F1','F2':'F2','F3':'F3','F4':'F4','F5':'F5','F6':'F6',
  'F7':'F7','F8':'F8','F9':'F9','F10':'F10','F11':'F11','F12':'F12',
  '+': 'Plus', '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period',
  '/': 'Slash', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote',
  '[': 'BracketLeft', ']': 'BracketRight', '`': 'Backquote',
};

const CODE_MAP = {
  'Space':'Space','Enter':'Return','NumpadEnter':'Return','Escape':'Escape',
  'Tab':'Tab','Backspace':'Backspace','Delete':'Delete','Insert':'Insert',
  'ArrowUp':'Up','ArrowDown':'Down','ArrowLeft':'Left','ArrowRight':'Right',
  'Home':'Home','End':'End','PageUp':'PageUp','PageDown':'PageDown',
  'F1':'F1','F2':'F2','F3':'F3','F4':'F4','F5':'F5','F6':'F6',
  'F7':'F7','F8':'F8','F9':'F9','F10':'F10','F11':'F11','F12':'F12',
  'Minus':'Minus','Equal':'Equal','BracketLeft':'BracketLeft','BracketRight':'BracketRight',
  'Backslash':'Backslash','Semicolon':'Semicolon','Quote':'Quote',
  'Backquote':'Backquote','Comma':'Comma','Period':'Period','Slash':'Slash',
  'NumpadAdd':'numadd','NumpadSubtract':'numsub','NumpadMultiply':'nummult',
  'NumpadDivide':'numdiv','NumpadDecimal':'numdec',
};

function eventToAccelerator(e) {
  const modifiers = ['Control','Alt','Shift','Meta','OS','Dead'];
  if (modifiers.includes(e.key)) return null;

  const parts = [];
  if (e.ctrlKey) parts.push('CommandOrControl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (!parts.length) return null; // at least one modifier required

  // Characters Electron accepts directly as key names
  const ELECTRON_SPECIAL = new Set([
    '~','!','@','#','$','%','^','&','*','(',')','_','+',
    '{','}','[',']','|',':','"',';',"'",'<',',','>','.','?','/',
    '-','=','\\','`',' '
  ]);

  let k;
  if (e.code.startsWith('Key'))        k = e.code.replace('Key', '');
  else if (e.code.startsWith('Digit')) k = e.code.replace('Digit', '');
  else if (CODE_MAP[e.code])           k = CODE_MAP[e.code];
  else if (e.key.length === 1 && ELECTRON_SPECIAL.has(e.key)) k = e.key;
  else if (e.key.length === 1)         k = e.key.toUpperCase();
  else {
    document.getElementById('shortcutRecording').textContent =
      `⚠ La touche "${e.key}" n'est pas utilisable comme raccourci global.`;
    return null;
  }
  parts.push(k);
  return parts.join('+');
}

let shortcutRecording = false;
let pendingAccelerator = null;

function stopShortcutRecording() {
  shortcutRecording = false;
  pendingAccelerator = null;
  document.getElementById('shortcutRecording').style.display = 'none';
  document.getElementById('shortcutPreview').style.display = 'none';
  document.getElementById('shortcutRecordBtn').textContent = 'Modifier';
}

async function initSettingsPanel() {
  const acc = await window.jisho.getShortcut();
  document.getElementById('shortcutDisplay').textContent = acceleratorToDisplay(acc);
  document.getElementById('colorAccent').value = colorSettings.accent || COLOR_DEFAULTS.accent;
  document.getElementById('colorSeen').value   = colorSettings.seen   || COLOR_DEFAULTS.seen;
  document.getElementById('colorDefined').value= colorSettings.defined|| COLOR_DEFAULTS.defined;
  document.getElementById('shortcutError').style.display = 'none';
  stopShortcutRecording();

  const key = await window.jisho.getDeeplKey();
  const enabled = await window.jisho.getDeeplEnabled();
  document.getElementById('settingsDeeplKey').value = key || '';
  updateSettingsDeeplStatus(key, enabled);

  const gistCfg = await window.jisho.getGistConfig();
  document.getElementById('settingsGistToken').value = gistCfg?.token || '';
  document.getElementById('settingsGistId').value = gistCfg?.gistId || '';
  updateSettingsGistStatus(gistCfg);
}

function updateSettingsGistStatus(cfg) {
  const el = document.getElementById('settingsGistStatus');
  if (!cfg || !cfg.token || !cfg.gistId) { el.textContent = 'Non configuré — la streak ne sera pas synchronisée.'; el.style.color = 'var(--text3)'; }
  else { el.textContent = 'Synchro configurée ✓'; el.style.color = '#4a9e6a'; }
}

function updateSettingsDeeplStatus(key, enabled) {
  const el = document.getElementById('settingsDeeplStatus');
  if (!key) { el.textContent = 'Aucune clé configurée — Google Translate utilisé.'; el.style.color = 'var(--text3)'; }
  else if (!enabled) { el.textContent = 'Clé enregistrée mais DeepL est désactivé.'; el.style.color = '#c49a2a'; }
  else { el.textContent = 'DeepL actif ✓'; el.style.color = '#4a9e6a'; }
}

document.getElementById('settingsDeeplSave').addEventListener('click', async () => {
  const key = document.getElementById('settingsDeeplKey').value.trim();
  await window.jisho.setDeeplKey(key);
  if (key) await window.jisho.setDeeplEnabled(true);
  updateDeeplBtn(!!(key));
  translationCache = await window.jisho.cacheLoad() || {};
  if (key) refreshDeeplQuota();
  else document.getElementById('deeplQuota').textContent = '';
  updateSettingsDeeplStatus(key, !!key);
  showToast(key ? 'Clé DeepL enregistrée ✓' : 'DeepL désactivé');
});

document.getElementById('settingsGistSave').addEventListener('click', async () => {
  const token = document.getElementById('settingsGistToken').value.trim();
  const gistId = document.getElementById('settingsGistId').value.trim();
  await window.jisho.setGistConfig({ token, gistId });
  updateSettingsGistStatus({ token, gistId });
  showToast(token && gistId ? 'Synchro streak configurée ✓' : 'Synchro streak désactivée');
  if (token && gistId) {
    const r = await window.jisho.getStreak();
    if (r && r.ok) {
      setGhCache(r.streak, r.lastActive);
      setKnownStreak(r.streak);
      displayStreak(r.streak);
    }
  }
});

document.getElementById('settingsGistTest').addEventListener('click', async () => {
  const resultEl = document.getElementById('settingsGistTestResult');
  resultEl.textContent = 'Test en cours…';
  resultEl.style.color = 'var(--text3)';
  const result = await window.jisho.getStreak();
  if (!result) {
    resultEl.textContent = 'Erreur inconnue (pas de réponse).';
    resultEl.style.color = '#e05a5a';
  } else if (!result.ok) {
    const messages = {
      'not-configured': 'Token ou ID de Gist manquant.',
      'gist-get-401': 'Token invalide ou expiré (401).',
      'gist-get-404': 'Gist introuvable — vérifie l\'ID (404).',
      'gist-patch-401': 'Token invalide ou expiré, ou scope "gist" manquant (401 sur la mise à jour).',
      'gist-patch-404': 'Gist introuvable lors de la mise à jour (404).'
    };
    resultEl.textContent = '✗ ' + (messages[result.error] || `Erreur: ${result.error}`);
    resultEl.style.color = '#e05a5a';
  } else {
    resultEl.textContent = `✓ Synchro OK — streak: ${result.streak}, dernier jour actif: ${result.lastActive || '—'}`;
    resultEl.style.color = '#4a9e6a';
    displayStreak(result.streak);
  }
});

document.getElementById('shortcutRecordBtn').addEventListener('click', () => {
  if (shortcutRecording) { stopShortcutRecording(); return; }
  shortcutRecording = true;
  document.getElementById('shortcutRecording').style.display = '';
  document.getElementById('shortcutPreview').style.display = 'none';
  document.getElementById('shortcutError').style.display = 'none';
  document.getElementById('shortcutRecordBtn').textContent = 'Annuler';
});

document.getElementById('shortcutCancelBtn').addEventListener('click', stopShortcutRecording);

document.getElementById('shortcutConfirmBtn').addEventListener('click', async () => {
  if (!pendingAccelerator) return;
  const acc = pendingAccelerator;
  stopShortcutRecording();
  const result = await window.jisho.setShortcut(acc);
  if (result.ok) {
    document.getElementById('shortcutDisplay').textContent = acceleratorToDisplay(acc);
    showToast('Raccourci enregistré ✓');
  } else {
    document.getElementById('shortcutError').style.display = '';
  }
});

// Shortcuts commonly reserved by Windows — Electron will refuse them
const RESERVED = new Set([
  'CommandOrControl+C','CommandOrControl+V','CommandOrControl+X','CommandOrControl+Z',
  'CommandOrControl+Y','CommandOrControl+A','CommandOrControl+S','CommandOrControl+W',
  'CommandOrControl+Q','CommandOrControl+R','CommandOrControl+T','CommandOrControl+N',
  'CommandOrControl+P','CommandOrControl+F','CommandOrControl+H','CommandOrControl+D',
  'CommandOrControl+E','CommandOrControl+L','CommandOrControl+K','CommandOrControl+O',
  'Alt+F4',
]);

document.addEventListener('keydown', e => {
  if (!shortcutRecording) return;
  e.preventDefault();
  const acc = eventToAccelerator(e);
  if (!acc) return;
  const recEl = document.getElementById('shortcutRecording');
  if (RESERVED.has(acc)) {
    recEl.textContent = `⚠ "${acceleratorToDisplay(acc)}" est réservé par le système, choisis une autre combinaison.`;
    return;
  }
  pendingAccelerator = acc;
  recEl.style.display = 'none';
  document.getElementById('shortcutPreviewText').textContent = acceleratorToDisplay(acc);
  document.getElementById('shortcutPreview').style.display = '';
}, true);

function onColorChange(key, value) {
  colorSettings[key] = value;
  localStorage.setItem('color_settings', JSON.stringify(colorSettings));
  applyColors(colorSettings);
}

document.getElementById('colorAccent').addEventListener('input', e => onColorChange('accent', e.target.value));
document.getElementById('colorSeen').addEventListener('input',   e => onColorChange('seen',   e.target.value));
document.getElementById('colorDefined').addEventListener('input',e => onColorChange('defined',e.target.value));

document.querySelectorAll('.settings-reset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.color;
    delete colorSettings[key];
    localStorage.setItem('color_settings', JSON.stringify(colorSettings));
    applyColors(colorSettings);
    document.getElementById('color' + key.charAt(0).toUpperCase() + key.slice(1)).value = COLOR_DEFAULTS[key];
  });
});

// Live quota updates after each translation
window.jisho.onDeeplQuota(({ used, limit }) => {
  const el = document.getElementById('deeplQuota');
  el.textContent = `${(limit - used).toLocaleString()} chars restants`;
});
