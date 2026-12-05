import type { Line, Symbol } from 'tesseract.js';

/** OpenAI anahtarı yokken menü fotoğrafını tarayıcıda (Tesseract) okur; fotoğraf sunucuya gitmez. */
export type OcrRow = { group: string; name: string; price: number | null };

// "Sucuklu Pizza ........ 123,50 TL" → ad + fiyat
// Fiyattan sonra okuma çöpü (tek rakam/simge) gelebilir: "123 4", "123 ₺ ."
const PRICE_LINE = /^(.*?\p{L}.*?)[\s.·…_\-–:]*?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:tl|₺|try)?\.?(?:\s+(?:\d|[^\s\p{L}\d]{1,2}))?$/iu;

function toPrice(raw: string) {
  let s = raw.replace(/\s/g, '');
  // 1.250 → 1250 ; 1.250,50 → 1250.50 ; 12,50 → 12.50
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? n : null;
}

const clean = (s: string) => s.replace(/[|_•*~=#]+/g, ' ').replace(/\s+/g, ' ').trim();

export function parseMenuText(text: string): OcrRow[] {
  const rows: OcrRow[] = [];
  let group = 'Menü';
  for (const raw of text.split('\n')) {
    const line = clean(raw);
    if (line.length < 2) continue;
    const m = PRICE_LINE.exec(line);
    if (m) {
      // Baştaki tek küçük harf genelde süs/ikon okumasıdır: "m Sosisli Pizza"
      const name = clean(m[1]).replace(/^[^\p{L}\d]+/u, '').replace(/^\p{Ll}\s+(?=\p{Lu})/u, '').replace(/[.\-–:…]+$/, '').trim();
      const price = toPrice(m[2]);
      if (name.length >= 2 && price !== null) { rows.push({ group, name: name.slice(0, 180), price }); continue; }
    }
    // Fiyatsız, kısa ve harf ağırlıklı satır: büyük ihtimalle başlık (PİZZALAR, Tostlar…)
    const letters = line.replace(/[^\p{L}]/gu, '');
    if (letters.length >= 3 && line.length <= 32 && !/\d/.test(line) && !/^men[uü]$/iu.test(letters)) {
      group = line.toLocaleLowerCase('tr').replace(/(^|\s)\p{L}/gu, (c) => c.toLocaleUpperCase('tr')).slice(0, 120);
    }
  }
  return rows.slice(0, 150);
}

function priceSymbols(symbols: Symbol[]) {
  const last = symbols.at(-1);
  const previous = symbols.at(-2);
  if (!last || !previous || !/^\d+$/.test(symbols.map((s) => s.text).join(''))) return null;
  const width = (s: Symbol) => s.bbox.x1 - s.bbox.x0;
  const gap = last.bbox.x0 - previous.bbox.x1;
  // A lira glyph can look like an extra digit to OCR, but it is wider and separated.
  if (gap >= width(previous) * 0.45 && width(last) >= width(previous) * 1.15 && last.confidence < previous.confidence) {
    return toPrice(symbols.slice(0, -1).map((s) => s.text).join(''));
  }
  return null;
}

export function parseMenuColumns(lines: Line[]): OcrRow[] {
  const names = lines.filter((line) => /^\p{L}[\p{L}\p{M}\d\s'’()&/.-]*$/u.test(line.text.trim()));
  const used = new Set<Line>();
  const candidates: { row: OcrRow; nameX: number; priceX: number; height: number }[] = [];
  const y = (line: Line) => (line.bbox.y0 + line.bbox.y1) / 2;
  for (const line of lines) {
    const raw = line.text.trim();
    if (!/^\d/.test(raw)) continue;
    const height = line.bbox.y1 - line.bbox.y0;
    const name = names
      .filter((item) => !used.has(item) && item.bbox.x1 < line.bbox.x0 && Math.abs(y(item) - y(line)) <= height * 0.72)
      .filter((item) => item.bbox.y1 - item.bbox.y0 >= height * 0.55 && item.bbox.y1 - item.bbox.y0 <= height * 1.65)
      .sort((a, b) => b.bbox.x1 - a.bbox.x1)[0];
    if (!name) continue;
    const symbols = line.words.flatMap((word) => word.symbols);
    const suffix = lines.find((item) => /^\d$/.test(item.text.trim())
      && Math.abs(y(item) - y(line)) <= height * 0.25
      && item.bbox.x0 >= line.bbox.x1 && item.bbox.x0 - line.bbox.x1 <= height * 0.5);
    const price = priceSymbols(suffix ? [...symbols, ...suffix.words.flatMap((word) => word.symbols)] : symbols)
      ?? parseMenuText(`Ürün ${raw}`)[0]?.price;
    if (price == null) continue;
    const product = name.text.trim();
    const kind = product.toLocaleLowerCase('tr').split(/\s+/).at(-1);
    const groups: Record<string, string> = { pizza: 'Pizzalar', tost: 'Tostlar', salata: 'Salatalar', makarna: 'Makarnalar', menü: 'Menüler' };
    candidates.push({
      row: { group: (kind && groups[kind]) || 'Menü', name: product.slice(0, 180), price },
      nameX: name.bbox.x0,
      priceX: line.bbox.x1,
      height,
    });
    used.add(name);
  }
  // Isolated text from illustrations can resemble a price line. Require a repeated column layout.
  return candidates.filter((entry) => candidates.filter((other) => {
    const tolerance = Math.min(entry.height, other.height);
    return Math.abs(entry.nameX - other.nameX) <= tolerance
      && Math.abs(entry.priceX - other.priceX) <= tolerance * 1.5;
  }).length >= 3).slice(0, 150).map(({ row }) => row);
}

export async function readMenuLocally(files: File[], onProgress?: (ratio: number) => void): Promise<OcrRow[]> {
  const { createWorker, PSM } = await import('tesseract.js');
  let pass = 0;
  const worker = await createWorker('tur', 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.((pass + m.progress) / (2 * files.length));
    },
  });
  try {
    const rows: OcrRow[] = [];
    for (const file of files) {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
      const { data } = await worker.recognize(canvas);
      pass++;
      const standard = parseMenuText(data.text);
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      const sparse = await worker.recognize(canvas);
      const columns = parseMenuColumns(sparse.data.lines);
      rows.push(...(columns.length > 0 && columns.length >= standard.length ? columns : standard));
      pass++;
    }
    return rows.slice(0, 150);
  } finally {
    await worker.terminate();
  }
}
