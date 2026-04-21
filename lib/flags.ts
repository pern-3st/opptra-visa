// Flag emoji lookup for Notion select values.
//
// Citizenship values are nationalities ("Indian", "British", …);
// Destination values are country names ("Singapore", "United Kingdom", …).
// Unknown values fall back to a passport emoji, which reads fine inline and
// lets HR add new options without a code change.

const NATIONALITY_FLAGS: Record<string, string> = {
  indian: '🇮🇳',
  british: '🇬🇧',
  american: '🇺🇸',
  emirati: '🇦🇪',
  uae: '🇦🇪',
  singaporean: '🇸🇬',
  australian: '🇦🇺',
  canadian: '🇨🇦',
  chinese: '🇨🇳',
  french: '🇫🇷',
  german: '🇩🇪',
  japanese: '🇯🇵',
  korean: '🇰🇷',
  malaysian: '🇲🇾',
  dutch: '🇳🇱',
  spanish: '🇪🇸',
  italian: '🇮🇹',
  irish: '🇮🇪',
  'new zealander': '🇳🇿',
  pakistani: '🇵🇰',
  bangladeshi: '🇧🇩',
  'sri lankan': '🇱🇰',
  filipino: '🇵🇭',
  thai: '🇹🇭',
  vietnamese: '🇻🇳',
  indonesian: '🇮🇩',
  swiss: '🇨🇭',
  swedish: '🇸🇪',
  norwegian: '🇳🇴',
  danish: '🇩🇰',
  finnish: '🇫🇮',
  saudi: '🇸🇦',
  qatari: '🇶🇦',
  egyptian: '🇪🇬',
  'south african': '🇿🇦',
  kenyan: '🇰🇪',
  brazilian: '🇧🇷',
  mexican: '🇲🇽',
  argentine: '🇦🇷',
  russian: '🇷🇺',
  turkish: '🇹🇷',
  israeli: '🇮🇱',
};

const COUNTRY_FLAGS: Record<string, string> = {
  india: '🇮🇳',
  'united kingdom': '🇬🇧',
  uk: '🇬🇧',
  'united states': '🇺🇸',
  usa: '🇺🇸',
  us: '🇺🇸',
  uae: '🇦🇪',
  'united arab emirates': '🇦🇪',
  singapore: '🇸🇬',
  australia: '🇦🇺',
  canada: '🇨🇦',
  china: '🇨🇳',
  france: '🇫🇷',
  germany: '🇩🇪',
  japan: '🇯🇵',
  'south korea': '🇰🇷',
  korea: '🇰🇷',
  malaysia: '🇲🇾',
  netherlands: '🇳🇱',
  spain: '🇪🇸',
  italy: '🇮🇹',
  ireland: '🇮🇪',
  'new zealand': '🇳🇿',
  pakistan: '🇵🇰',
  bangladesh: '🇧🇩',
  'sri lanka': '🇱🇰',
  philippines: '🇵🇭',
  thailand: '🇹🇭',
  vietnam: '🇻🇳',
  indonesia: '🇮🇩',
  switzerland: '🇨🇭',
  sweden: '🇸🇪',
  norway: '🇳🇴',
  denmark: '🇩🇰',
  finland: '🇫🇮',
  'saudi arabia': '🇸🇦',
  qatar: '🇶🇦',
  egypt: '🇪🇬',
  'south africa': '🇿🇦',
  kenya: '🇰🇪',
  brazil: '🇧🇷',
  mexico: '🇲🇽',
  argentina: '🇦🇷',
  russia: '🇷🇺',
  turkey: '🇹🇷',
  israel: '🇮🇱',
  'hong kong': '🇭🇰',
  taiwan: '🇹🇼',
};

const FALLBACK = '📘';

export function flagForCitizenship(name: string): string {
  return NATIONALITY_FLAGS[name.trim().toLowerCase()] ?? FALLBACK;
}

export function flagForCountry(name: string): string {
  return COUNTRY_FLAGS[name.trim().toLowerCase()] ?? FALLBACK;
}
