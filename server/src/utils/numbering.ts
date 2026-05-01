export interface NumberedHeading {
  level: number;
  text: string;
  anchor: string;
  number_path: string;
}

export function computeNumbering(headings: { level: number; text: string; anchor: string }[]): NumberedHeading[] {
  const counters = [0, 0, 0, 0, 0, 0];
  const result: NumberedHeading[] = [];

  for (const h of headings) {
    counters[h.level - 1]++;
    for (let i = h.level; i < 6; i++) {
      counters[i] = 0;
    }
    const number_path = counters.slice(0, h.level).join('.');
    result.push({ ...h, number_path });
  }

  return result;
}

export function anchorFromHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w一-鿿\s-]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    || 'heading';
}
