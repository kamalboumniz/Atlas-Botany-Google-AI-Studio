import type { CatalogProduct, Language } from '../types.ts';

/**
 * Natural, unhurried editorial narration scripts tailored for warm spoken delivery
 * across all six supported languages — free of raw INCI dictation, draft notes,
 * or bullet punctuation that makes TTS sound mechanical.
 */
const HERO_NARRATIONS: Record<Language, string> = {
  en: 'Welcome to AtlasBotany. Born across the valleys of Morocco, from the argan groves of the Souss to the rose terraces of the Dadès and the mineral hills of the Middle Atlas, our collection brings together botanical oils, steam-distilled floral waters, traditional hammam care, and thoughtful ritual sets. Every formula is simple, transparent, and crafted for calm daily rituals. Good by nature. Beautiful by ritual.',
  fr: 'Bienvenue chez AtlasBotany. Née au cœur des vallées du Maroc, entre les arganeraies du Souss, les roses de la vallée du Dadès et le ghassoul du Moyen Atlas, notre maison réunit des huiles végétales, des eaux florales distillées à la vapeur, des soins du hammam et des coffrets rituels. Des formules simples, sincères et pensées pour vos gestes quotidiens. Bon par nature. Beau par rituel.',
  de: 'Willkommen bei AtlasBotany. Unsere Kollektion stammt aus den Tälern Marokkos, von den Arganwäldern im Souss über die Rosengärten im Dadès-Tal bis zum Mineralton des Mittleren Atlas. Entdecken Sie reine Pflanzenöle, dampfdestillierte Blütenwasser, traditionelle Hammam-Pflege und liebevoll zusammengestellte Ritual-Sets. Gut von Natur aus. Schön im Ritual.',
  es: 'Bienvenido a AtlasBotany. Nacida en los valles de Marruecos, entre los arganes del Souss, los rosales del valle del Dadès y las montañas del Atlas Medio, nuestra colección reúne aceites botánicos, aguas florales destiladas al vapor, cuidados tradicionales de hammam y cofres rituales. Fórmulas sencillas y honestas para tu rutina diaria. Bueno por naturaleza. Bello en el ritual.',
  zh: '欢迎来到 AtlasBotany。我们的系列源自摩洛哥的三大风土，从苏斯山谷的阿甘树林，到达德斯山谷的大马士革玫瑰园，再到中阿特拉斯的天然火山泥。这里汇聚了冷压植物油、蒸馏花水纯露、传统摩洛哥浴护理与精选仪式礼盒，配方纯粹自然，陪伴您安心舒缓的日常时刻。',
  ar: 'مرحباً بكم في أطلس بوتاني. من ربوع المغرب الأصيلة، بين بساتين الأركان في سوس، وورود وادي دادس، وغاسول جبال الأطلس المتوسط، نجمع لكم زيوتاً نباتية نقية، ومياهاً زهرية مقطرة بالبخار، وعناية تقليدية بالحمام المغربي، ومجموعات طقوس مختارة بعناية. تركيبات بسيطة وصادقة، ترافقكم كل يوم بهدوء وجمال. خير من الطبيعة، وجمال في الطقس.',
};

const RITUAL_LEAD: Record<Language, string> = {
  en: 'To use it:',
  fr: 'Pour l’utiliser :',
  de: 'Zur Anwendung:',
  es: 'Cómo usarlo:',
  zh: '使用方式：',
  ar: 'طريقة الاستخدام:',
};

const UNIT_REPLACEMENTS: Record<Language, [RegExp, string][]> = {
  en: [
    [/\b(\d+)\s*m[lL]\b/g, '$1 milliliters'],
    [/\b(\d+)\s*g\b/g, '$1 grams'],
    [/\b(\d+)\s*°C\b/g, '$1 degrees Celsius'],
    [/\bCOAs?\b/gi, 'batch reports'],
    [/\bPDO\b/g, 'protected origin'],
    [/\bINCI\b/g, ''],
  ],
  fr: [
    [/\b(\d+)\s*m[lL]\b/g, '$1 millilitres'],
    [/\b(\d+)\s*g\b/g, '$1 grammes'],
    [/\b(\d+)\s*°C\b/g, '$1 degrés'],
    [/\bAOP\b/g, 'appellation d’origine'],
  ],
  de: [
    [/\b(\d+)\s*m[lL]\b/g, '$1 Milliliter'],
    [/\b(\d+)\s*g\b/g, '$1 Gramm'],
    [/\b(\d+)\s*°C\b/g, '$1 Grad Celsius'],
  ],
  es: [
    [/\b(\d+)\s*m[lL]\b/g, '$1 mililitros'],
    [/\b(\d+)\s*g\b/g, '$1 gramos'],
    [/\b(\d+)\s*°C\b/g, '$1 grados'],
  ],
  zh: [
    [/\b(\d+)\s*m[lL]\b/g, '$1毫升'],
    [/\b(\d+)\s*g\b/g, '$1克'],
  ],
  ar: [
    [/\b(\d+)\s*m[lL]\b/g, '$1 مل'],
    [/\b(\d+)\s*g\b/g, '$1 غرام'],
  ],
};

function cleanForSpeech(raw: string, lang: Language): string {
  let s = raw
    // Strip parenthetical technical/latin notes that break natural reading
    .replace(/\([^)]*(?:pending|draft|unconfirmed|confirm|en attente|ausstehend|pendiente|待确认|قيد)[^)]*\)/gi, '')
    // Replace decorative middots and slashes with gentle spoken pauses
    .replace(/\s*[·•|]\s*/g, ', ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*–\s*/g, ' ')
    .replace(/\s+\/\s+/g, ' / ')
    .replace(/\s+/g, ' ')
    .trim();

  const rules = UNIT_REPLACEMENTS[lang] || [];
  for (const [pattern, replacement] of rules) {
    s = s.replace(pattern, replacement);
  }

  return s.replace(/\s+,/g, ',').replace(/,\s*,+/g, ',').replace(/\s+/g, ' ').trim();
}

function firstSentence(text: string, lang: Language): string {
  const cleaned = cleanForSpeech(text, lang);
  if (!cleaned) return '';
  if (lang === 'zh') {
    const idx = cleaned.indexOf('。');
    return idx >= 0 ? cleaned.slice(0, idx + 1) : cleaned;
  }
  const match = cleaned.match(/^(.+?[.!?؟])\s/);
  return match ? match[1] : cleaned;
}

export function buildHeroNarration(lang: Language): string {
  return HERO_NARRATIONS[lang] || HERO_NARRATIONS.en;
}

export function buildProductNarration(product: CatalogProduct, lang: Language): string {
  const name = cleanForSpeech(product.name[lang], lang);
  const desc = cleanForSpeech(product.description[lang], lang);
  const ritual = firstSentence(product.ritual[lang], lang);
  const safety = firstSentence(product.safetyNote[lang], lang);

  const sep = lang === 'zh' ? '' : ' ';
  const endPunct = lang === 'zh' ? '。' : '.';
  const ensureEnd = (s: string) =>
    !s ? '' : /[.!?؟。]$/.test(s) ? s : `${s}${endPunct}`;

  const parts = [
    ensureEnd(name),
    ensureEnd(desc),
    ritual ? `${RITUAL_LEAD[lang]}${sep}${ensureEnd(ritual)}` : '',
    ensureEnd(safety),
  ].filter(Boolean);

  const joined = parts.join(sep);
  if (joined.length <= 1050) return joined;

  // Trim cleanly at sentence boundary if ever too long
  const withoutRitual = [ensureEnd(name), ensureEnd(desc), ensureEnd(safety)].filter(Boolean).join(sep);
  if (withoutRitual.length <= 1050) return withoutRitual;
  return withoutRitual.slice(0, 1040).replace(/\s+[^\s]*$/, '') + (lang === 'zh' ? '。' : '.');
}
