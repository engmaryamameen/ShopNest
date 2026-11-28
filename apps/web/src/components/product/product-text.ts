// Decode catalog text as text, never HTML. Bounded passes also handle &amp;quot;.
const entities: Record<string, string> = {
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  trade: '™',
  reg: '®',
  copy: '©',
  euro: '€',
  pound: '£',
  times: '×',
  deg: '°',
  bull: '•',
  eacute: 'é',
  Eacute: 'É',
  aacute: 'á',
  uuml: 'ü',
  ouml: 'ö',
  auml: 'ä',
  szlig: 'ß',
};

export function decodeProductText(value: string): string {
  let text = value;
  for (let pass = 0; pass < 3; pass++) {
    const decoded = text.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]+);/gi, (entity, key: string) => {
      if (!key.startsWith('#')) return entities[key] ?? entity;
      const hex = key[1]?.toLowerCase() === 'x';
      const code = parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code)
        : '�';
    });
    if (decoded === text) break;
    text = decoded;
  }
  return text;
}

export function getProductDisplayName(value: string): string {
  return decodeProductText(value).replace(/^Amazon Brand\s*[-–:]\s*/i, '');
}
