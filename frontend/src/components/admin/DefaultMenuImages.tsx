import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { api, imageUrl } from '@/lib/api';
import { Button } from '@/components/ui';
import './default-menu-images.css';

const endpoint = '/api/admin/settings/default-menu-images';
const slots = [
  { kind: 'product', label: 'Ürün görseli' },
  { kind: 'group', label: 'Grup görseli' },
] as const;
type Kind = (typeof slots)[number]['kind'];
type Images = Record<Kind, string | null>;

export default function DefaultMenuImages({ onToast }: {
  onToast: (text: string, error?: boolean) => void;
}) {
  const [images, setImages] = useState<Images | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState<Kind | null>(null);
  const updating = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const target = useRef<Kind>('product');

  useEffect(() => {
    const controller = new AbortController();
    void api<Images>(endpoint, { signal: controller.signal })
      .then(setImages)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [retry]);

  async function update(kind: Kind, file?: File) {
    if (updating.current) return;
    if (file && file.size > 5 * 1024 * 1024) {
      onToast('Görsel en fazla 5 MB olabilir.', true);
      return;
    }
    updating.current = true;
    setBusy(kind);
    try {
      let response: { imageUrl: string | null };
      if (file) {
        const body = new FormData();
        body.append('image', file);
        response = await api(`${endpoint}/${kind}`, { method: 'PUT', body });
      } else {
        response = await api(`${endpoint}/${kind}`, { method: 'DELETE' });
      }
      setImages((current) => current && { ...current, [kind]: response.imageUrl });
      onToast(file ? 'Varsayılan görsel kaydedildi.' : 'Varsayılan görsel kaldırıldı.');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Görsel ayarı kaydedilemedi.', true);
    } finally {
      updating.current = false;
      setBusy(null);
    }
  }

  if (failed) return (
    <div className="dmi-error" role="alert">
      <p>Varsayılan görseller yüklenemedi.</p>
      <Button type="button" variant="secondary" onClick={() => { setFailed(false); setRetry((value) => value + 1); }}>Tekrar dene</Button>
    </div>
  );
  if (!images) return <p role="status">Varsayılan görseller yükleniyor…</p>;

  return (
    <div className="dmi-grid">
      <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void update(target.current, file);
      }} />
      {slots.map(({ kind, label }) => {
        const src = images[kind];
        return (
          <div className="dmi-card" key={kind}>
            <div className="dmi-preview">
              {src ? <img src={imageUrl(src)} alt={`Varsayılan ${label.toLocaleLowerCase('tr')}`} /> : <ImagePlus size={23} aria-hidden />}
            </div>
            <div className="dmi-detail">
              <h3>{label}</h3>
              <p>{src ? 'Varsayılan seçili' : 'Görsel seçilmedi'}</p>
              <div className="dmi-actions">
                <Button type="button" variant="secondary" disabled={Boolean(busy)} onClick={() => {
                  target.current = kind;
                  fileInput.current?.click();
                }} aria-label={`${label}: ${src ? 'değiştir' : 'görsel seç'}`}>
                  {busy === kind ? 'Kaydediliyor…' : src ? 'Değiştir' : 'Görsel seç'}
                </Button>
                {src && (
                  <button type="button" className="dmi-remove" disabled={Boolean(busy)} title="Varsayılan görseli kaldır" aria-label={`${label}: varsayılanı kaldır`} onClick={() => void update(kind)}>
                    <Trash2 size={17} aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
