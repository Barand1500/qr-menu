import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Check, ImagePlus, Save, Trash2, X } from 'lucide-react';
import AdminOverlay from '@/components/admin/AdminOverlay';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import VisibilityToggle from '@/components/admin/VisibilityToggle';
import ContactCardView, { type ContactCardLayout } from '@/components/contact-card/ContactCardView';
import ContactMapPicker from '@/components/contact-card/ContactMapPicker';
import SignaturePad from '@/components/contact-card/SignaturePad';
import { Input, PageHeader, Spinner } from '@/components/ui';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { api, imageUrl } from '@/lib/api';
import {
  CONTACT_CARD_DEFAULTS,
  CONTACT_CARD_PALETTES,
  CONTACT_CARD_TONES,
  contactCardHasContent,
  formatContactCardPhone,
  normalizeContactCard,
  type ContactCardConfig,
} from '@/lib/contactCard';
import './contact-card-admin.css';

type Restaurant = { name: string; slug: string; logoUrl: string | null };
type Payload = { card: ContactCardConfig; restaurant: Restaurant | null };

export default function ContactCardAdminPage() {
  const [card, setCard] = useState<ContactCardConfig>(CONTACT_CARD_DEFAULTS);
  const [saved, setSaved] = useState('');
  const [restaurant, setRestaurant] = useState<Restaurant>({ name: 'Restoran', slug: '', logoUrl: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Kaydedince düğme kısa süre ✓ Kaydedildi olur
  const [justSaved, setJustSaved] = useState(false);
  const [notice, setNotice] = useState<AdminToastNotice>(null);
  const [sheet, setSheet] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [device, setDevice] = useState<ContactCardLayout>('portrait');
  const wide = useMediaQuery('(min-width: 1100px)');
  // Konum izni için kayıtlı nokta: haritada başlangıç ve tek dokunuşla kullanım için hatırlanır
  const [home, setHome] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    let alive = true;
    api<Payload>('/api/admin/settings/contact-card')
      .then((data) => {
        if (!alive) return;
        setCard(data.card);
        setSaved(JSON.stringify(data.card));
        if (data.restaurant) setRestaurant(data.restaurant);
      })
      .catch(() => alive && setNotice({ text: 'Kart bilgileri yüklenemedi.', error: true }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api<{ enabled: boolean; lat: number; lng: number }>('/api/admin/settings/geo-lock')
      .then((g) => {
        if (alive && g.enabled && Number.isFinite(g.lat) && Number.isFinite(g.lng)) setHome({ lat: g.lat, lng: g.lng });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const dirty = JSON.stringify(card) !== saved;
  const set = <K extends keyof ContactCardConfig>(key: K, value: ContactCardConfig[K]) =>
    setCard((prev) => ({ ...prev, [key]: value }));

  // Önizleme, müşterinin göreceği temiz (doğrulanmış) kartı gösterir
  const preview = useMemo(() => normalizeContactCard(card), [card]);
  const empty = !contactCardHasContent(preview);

  async function uploadPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setNotice({ text: 'Yalnızca resim yükleyebilirsiniz.', error: true });
    if (file.size > 5 * 1024 * 1024) return setNotice({ text: 'Fotoğraf en fazla 5 MB olabilir.', error: true });
    setPhotoBusy(true);
    try {
      const form = new FormData();
      form.append('photo', file);
      const res = await api<{ url: string }>('/api/admin/settings/contact-card/photo', { method: 'POST', body: form });
      set('photoUrl', res.url);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Fotoğraf yüklenemedi.', error: true });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const data = await api<Payload>('/api/admin/settings/contact-card', {
        method: 'PUT',
        body: JSON.stringify({ card }),
      });
      setCard(data.card);
      setSaved(JSON.stringify(data.card));
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1800);
      setNotice({
        text: data.card.enabled && contactCardHasContent(data.card) ? 'Kart kaydedildi, menüde görünüyor.' : 'Kart kaydedildi.',
        error: false,
      });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Kart kaydedilemedi.', error: true });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  const phoneLike = { type: 'tel', inputMode: 'tel' as const, autoComplete: 'off', maxLength: 30, placeholder: '+90 532 123 45 67' };

  const palette = CONTACT_CARD_PALETTES[preview.tone] || CONTACT_CARD_PALETTES.ember;
  const tone = {
    '--cc-a': palette.bg[0],
    '--cc-b': palette.bg[1],
    '--cc-accent': palette.accent,
    '--cc-ink': palette.ink,
  } as CSSProperties;
  const statusText = dirty ? 'Kaydedilmemiş değişiklik var' : 'Tüm değişiklikler kayıtlı';
  const saveButton = () => (
    <button
      type="button"
      className={`ccp-save${dirty ? ' is-dirty' : ''}${justSaved ? ' is-done' : ''}`}
      onClick={() => void save()}
      disabled={saving || !dirty}
    >
      <span className="ccp-save__icon" aria-hidden="true">
        {justSaved ? <Check size={17} strokeWidth={2.6} /> : <Save size={16} />}
      </span>
      <span>{saving ? 'Kaydediliyor…' : justSaved ? 'Kaydedildi' : 'Kaydet'}</span>
    </button>
  );

  const cardPreview = (layout: ContactCardLayout) => (
    <ContactCardView
      card={preview}
      restaurant={restaurant}
      layout={layout}
      actions={false}
      menuUrl={`${window.location.origin}/menu`}
    />
  );

  return (
    <div className="ccp">
      <PageHeader title="İletişim Kartı" />

      <div className="ccp__grid">
        <div className="ccp__form">
          <section className="ccp__panel ccp__switch">
            <div>
              <strong>Menüde Göster</strong>
              <small>
                {empty
                  ? 'Önce en az bir bilgi doldurun; boş kart müşteriye gösterilmez.'
                  : 'Açıkken menüdeki “İletişim” sayfası görünür.'}
              </small>
            </div>
            <VisibilityToggle
              checked={card.enabled}
              label="İletişim kartı menüde görünsün"
              disabled={saving}
              onToggle={() => set('enabled', !card.enabled)}
            />
          </section>

          <section className="ccp__panel">
            <h2>Yönetici</h2>
            <div className="ccp__row">
              <Input label="Yönetici adı" value={card.managerName} maxLength={60} onChange={(e) => set('managerName', e.target.value)} />
              <Input label="Görevi" value={card.managerTitle} maxLength={60} onChange={(e) => set('managerTitle', e.target.value)} />
            </div>
            <div className="ccp__photo">
              <span className="ccp__photo-thumb" aria-hidden="true">
                {card.photoUrl ? <img src={imageUrl(card.photoUrl)} alt="" data-no-fit /> : <ImagePlus size={22} />}
              </span>
              <div>
                <strong>Fotoğraf</strong>
                <small>Kartın sol alanında görünür; telefonda küçük, geniş ekranda büyük çıkar.</small>
                <div className="ccp__photo-actions">
                  <label className={`ccp__photo-btn${photoBusy || saving ? ' is-disabled' : ''}`}>
                    <ImagePlus size={16} aria-hidden="true" /> {photoBusy ? 'Yükleniyor…' : card.photoUrl ? 'Değiştir' : 'Fotoğraf Yükle'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={photoBusy || saving}
                      onChange={(e) => {
                        void uploadPhoto(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {card.photoUrl ? (
                    <button type="button" disabled={photoBusy || saving} onClick={() => set('photoUrl', '')}>
                      <Trash2 size={16} aria-hidden="true" /> Kaldır
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          <section className="ccp__panel">
            <h2>İletişim</h2>
            <div className="ccp__row">
              <Input label="Telefon" value={card.phone} {...phoneLike} onChange={(e) => set('phone', e.target.value)} onBlur={(e) => set('phone', formatContactCardPhone(e.currentTarget.value))} />
              <Input label="WhatsApp" value={card.whatsapp} {...phoneLike} onChange={(e) => set('whatsapp', e.target.value)} onBlur={(e) => set('whatsapp', formatContactCardPhone(e.currentTarget.value))} />
            </div>
            <div className="ccp__row">
              <Input label="E-posta" type="email" value={card.email} maxLength={120} onChange={(e) => set('email', e.target.value)} />
              <Input label="Web sitesi" value={card.website} maxLength={200} onChange={(e) => set('website', e.target.value)} />
            </div>
          </section>

          <section className="ccp__panel">
            <h2>Konum ve saatler</h2>
            <Input label="Adres" value={card.address} maxLength={200} onChange={(e) => set('address', e.target.value)} />
            <p className="ccp__help">
              Konumu iki yoldan verebilirsiniz: haritada arayıp iğneyi bırakın (menüde harita görünür) ya da aşağıya bağlantı yapıştırın.
            </p>
            <ContactMapPicker
              lat={card.lat}
              lng={card.lng}
              home={home}
              disabled={saving}
              onChange={(p, label) => setCard((prev) => ({ ...prev, lat: p ? p.lat : null, lng: p ? p.lng : null, placeLabel: p ? label || '' : '' }))}
            />
            <Input label="Harita bağlantısı (isteğe bağlı)" value={card.mapUrl} maxLength={500} onChange={(e) => set('mapUrl', e.target.value)} />
            <p className="ccp__help">
              Bağlantı varsa “Yol tarifi” düğmesi onu açar. Boşsa seçtiğiniz iğne, o da yoksa adres kullanılır.
            </p>
            <Input label="Çalışma saatleri" value={card.hours} maxLength={80} placeholder="Her gün 09:00 – 23:00" onChange={(e) => set('hours', e.target.value)} />
          </section>

          <section className="ccp__panel">
            <h2>Kart Görünümü</h2>
            <Input label="Slogan" value={card.tagline} maxLength={80} onChange={(e) => set('tagline', e.target.value)} />
            <div className="ccp__tones" role="radiogroup" aria-label="Kart rengi">
              {CONTACT_CARD_TONES.map((tone) => {
                const p = CONTACT_CARD_PALETTES[tone];
                return (
                  <button
                    key={tone}
                    type="button"
                    role="radio"
                    aria-checked={card.tone === tone}
                    className={card.tone === tone ? 'is-active' : ''}
                    onClick={() => set('tone', tone)}
                  >
                    <i style={{ background: `linear-gradient(135deg, ${p.bg[0]}, ${p.bg[1]})`, boxShadow: `inset 0 0 0 3px ${p.accent}` }} />
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="ccp__panel">
            <h2>İmza</h2>
            <SignaturePad strokes={card.signature} onChange={(next) => set('signature', next)} disabled={saving} />
          </section>
        </div>

        {wide ? (
          <aside className="ccp__preview" aria-label="Kart önizlemesi" style={tone}>
            <div className="ccp__device" role="group" aria-label="Önizleme cihazı">
              <button type="button" className={device === 'portrait' ? 'is-active' : ''} onClick={() => setDevice('portrait')}>
                Telefon
              </button>
              <button type="button" className={device === 'landscape' ? 'is-active' : ''} onClick={() => setDevice('landscape')}>
                Bilgisayar
              </button>
            </div>
            <div className={`ccp__stage${device === 'landscape' ? ' is-wide' : ''}`}>{cardPreview(device)}</div>
            <div className="ccp__dock">
              <span className={`ccp-status${dirty ? ' is-dirty' : ''}`} role="status">
                <i aria-hidden="true" />
                {statusText}
              </span>
              {saveButton()}
            </div>
          </aside>
        ) : null}
      </div>

      {!wide ? (
        <div className="ccp__bar" style={tone}>
          {/* Önizle: kartın canlı minyatürü; renk değişince o da değişir */}
          <button type="button" className="ccp-peek" aria-haspopup="dialog" onClick={() => setSheet(true)}>
            <span className="ccp-peek__mini" aria-hidden="true">
              <b>{(restaurant.name || 'R').trim().charAt(0).toLocaleUpperCase('tr')}</b>
              <i />
              <i />
            </span>
            <span className="ccp-peek__text">
              <strong>Önizle</strong>
              <small className={`ccp-status${dirty ? ' is-dirty' : ''}`} role="status">
                <i aria-hidden="true" />
                {dirty ? 'Kaydedilmedi' : 'Kayıtlı'}
              </small>
            </span>
          </button>
          {saveButton()}
        </div>
      ) : null}

      {sheet && !wide ? (
        <AdminOverlay label="Kart önizlemesi" className="ccp-overlay" onClose={() => setSheet(false)}>
          <div className="ccp-sheet">
            <header>
              <strong>Önizleme</strong>
              <button type="button" onClick={() => setSheet(false)} aria-label="Kapat">
                <X size={20} />
              </button>
            </header>
            <div className="ccp-sheet__body" style={tone}>{cardPreview('portrait')}</div>
            {/* Beğendiyse önizlemeden çıkmadan kaydeder */}
            <footer className="ccp-sheet__foot">
              <span className={`ccp-status${dirty ? ' is-dirty' : ''}`}>
                <i aria-hidden="true" />
                {statusText}
              </span>
              {saveButton()}
            </footer>
          </div>
        </AdminOverlay>
      ) : null}

      <AdminToast notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
