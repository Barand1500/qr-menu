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

export async function readMenuLocally(files: File[], onProgress?: (ratio: number) => void): Promise<OcrRow[]> {
  const { createWorker } = await import('tesseract.js');
  let done = 0;
  const worker = await createWorker('tur', 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.((done + m.progress) / files.length);
    },
  });
  try {
    const rows: OcrRow[] = [];
    for (const file of files) {
      const { data } = await worker.recognize(file);
      rows.push(...parseMenuText(data.text));
      done++;
    }
    return rows.slice(0, 150);
  } finally {
    await worker.terminate();
  }
}
