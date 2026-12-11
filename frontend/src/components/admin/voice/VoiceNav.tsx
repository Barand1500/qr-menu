import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlignLeft, Banknote, Check, Eye, EyeOff, FolderOpen, Lock, Mic, MicOff, RotateCcw, Save, Type, X } from 'lucide-react';
import { api, formatMoney, imageUrl } from '@/lib/api';
import {
  isCancel,
  isNewProduct,
  markProductWords,
  matchPage,
  matchProducts,
  parseOrdinal,
  voicePathKey,
  type ProductHit,
  type VoicePage,
  type VoiceProduct,
} from '@/lib/voiceNav';
import {
  getVoiceForm,
  onVoiceListenRequest,
  parseFormCommand,
  watchVoiceForm,
  type AppliedChange,
  type FormCommand,
  type FormField,
} from '@/lib/voiceForm';
import './voice-nav.css';

/* Tarayıcının ses tanıma arayüzü (TypeScript'in DOM tanımlarında yok) */
type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [i: number]: RecognitionAlternative };
type RecognitionEvent = { resultIndex: number; results: { length: number; [i: number]: RecognitionResult } };
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * listening: komut bekliyor · found: ürün bulundu, açılıyor · pick: birden çok ürün, seçim bekliyor
 * applied: ürün penceresinde alanlar dolduruldu, sıradaki komut bekleniyor
 */
type Phase = 'idle' | 'listening' | 'done' | 'found' | 'pick' | 'applied' | 'miss' | 'error';
/** command: sayfa/ürün komutu · pick/more: liste ya da pencerede devam (susmak hata sayılmaz) · form: pencerede ilk komut */
type ListenMode = 'command' | 'pick' | 'form' | 'more';

const FIELD_ICONS: Record<FormField, typeof Type> = {
  name: Type,
  price: Banknote,
  group: FolderOpen,
  description: AlignLeft,
  visible: Eye,
};
const FORM_EXAMPLES = ['Adını … yap', 'Fiyatını 120 yap', 'Menüde gizle', 'Kaydet'];

const ERRORS: Record<string, string> = {
  'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.',
  'service-not-allowed': 'Bu tarayıcıda ses tanıma kapalı.',
  'no-speech': 'Sesinizi duyamadım.',
  'audio-capture': 'Mikrofon bulunamadı.',
  network: 'Ses tanıma için internet bağlantısı gerekiyor.',
};
const ORDINALS = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü'];
/** Ürün kartı bu süre görünür, altındaki çizgi dolunca düzenleme penceresi açılır. */
const OPEN_DELAY = 1100;

/* Ürün listesi bir dakika saklanır; her mikrofona basışta yeniden indirilmez. */
let productCache: { at: number; list: VoiceProduct[] } | null = null;
function loadProducts(): Promise<VoiceProduct[]> {
  if (productCache && Date.now() - productCache.at < 60_000) return Promise.resolve(productCache.list);
  return api<{ products: VoiceProduct[] }>('/api/admin/products/picker')
    .then((res) => {
      productCache = { at: Date.now(), list: res.products || [] };
      return productCache.list;
    })
    .catch(() => productCache?.list || []);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('tr'))
    .join('');
}

function Thumb({ product, size }: { product: VoiceProduct; size: 'lg' | 'sm' }) {
  const src = product.imageUrl ? imageUrl(product.imageUrl) : '';
  return (
    <span className={`vnav-thumb vnav-thumb--${size}`} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" /> : <b>{initials(product.name)}</b>}
    </span>
  );
}

/**
 * Telefon: sesli gezinme düğmesi ve dinleme paneli.
 * 1. aşama: sayfa adı → sayfa açılır.
 * 2. aşama: ürün adı → ürünün düzenleme penceresi açılır; birden çok ürün uyarsa numaralı
 * liste çıkar, numarası/adı söylenerek ya da dokunarak seçilir. "Yeni ürün ekle" boş formu açar.
 * 3. aşama: ürün penceresindeki mikrofonla "adını latte max yap fiyatını 120 yap", "kaydet";
 * dolan alanlar pencerede parlar, panel sıradaki komutu dinler.
 * Panel gövdeye taşınır: açık pencere uygulamanın geri kalanını etkisiz (inert) yapar.
 * Ses tanımayı desteklemeyen tarayıcılarda (ör. Firefox) hiç görünmez.
 */
export default function VoiceNav({ pages, hidden }: { pages: VoicePage[]; hidden: boolean }) {
  const Ctor = useMemo(recognitionCtor, []);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>('idle');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [found, setFound] = useState<VoiceProduct | null>(null);
  const [choices, setChoices] = useState<ProductHit[]>([]);
  const [pickOn, setPickOn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [sample, setSample] = useState('');
  const [formMode, setFormMode] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [applied, setApplied] = useState<AppliedChange[]>([]);
  const rec = useRef<Recognition | null>(null);
  const inForm = useRef(false);
  const quiet = useRef(false);
  const heard = useRef(false);
  const timers = useRef<number[]>([]);
  const products = useRef<Promise<VoiceProduct[]> | null>(null);
  const picking = useRef<ProductHit[]>([]);
  const listenRef = useRef<(mode?: ListenMode) => void>(() => {});

  // Ürünler sayfası menüde yoksa (yetki), ürün araması da yapılmaz.
  const productsPage = useMemo(() => pages.find((p) => voicePathKey(p.to) === 'products') || null, [pages]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const stop = useCallback(() => {
    rec.current?.abort();
    rec.current = null;
    setPickOn(false);
  }, []);
  const close = useCallback(() => {
    stop();
    clearTimers();
    picking.current = [];
    inForm.current = false;
    quiet.current = false;
    setPhase('idle');
    setText('');
    setMessage('');
    setFound(null);
    setChoices([]);
    setApplied([]);
    setFormMode(false);
    setLeaving(false);
  }, [stop]);

  const goPage = useCallback(
    (to: string, note: string, here = false) => {
      setPhase('done');
      setMessage(note);
      navigator.vibrate?.(12);
      later(() => {
        if (!here) navigate(to);
        later(close, 650);
      }, here ? 300 : 420);
    },
    [close, later, navigate],
  );

  /** Ürün kartı gösterilir, dolan çizgi biter bitmez düzenleme penceresi açılır. */
  const openProduct = useCallback(
    (product: VoiceProduct) => {
      if (!productsPage) return;
      stop();
      clearTimers();
      picking.current = [];
      setFound(product);
      setChoices([]);
      setLeaving(false);
      setPhase('found');
      navigator.vibrate?.([10, 40, 14]);
      later(() => setLeaving(true), OPEN_DELAY);
      later(() => {
        navigate(`${productsPage.to}?edit=${product.id}`);
        later(close, 260);
      }, OPEN_DELAY + 180);
    },
    [close, later, navigate, productsPage, stop],
  );

  /** Birden çok ürün: numaralı liste, ardından hemen yeniden dinleme ("ikinci"). */
  const askPick = useCallback(
    (hits: ProductHit[]) => {
      const list = hits.slice(0, 4);
      picking.current = list;
      setChoices(list);
      setPhase('pick');
      setMessage('Numarasını ya da adını söyleyin');
      navigator.vibrate?.(10);
      later(() => picking.current.length && listenRef.current('pick'), 450);
    },
    [later],
  );

  /** Ürün penceresi: söyleneni alanlara uygular; "kaydet" geldiyse kaydeder, gelmediyse dinlemeyi sürdürür. */
  const handleForm = useCallback(
    (alternatives: string[]) => {
      const target = getVoiceForm();
      if (!target) return close();
      const weight = (c: FormCommand) => c.changes.length + (c.save ? 1 : 0);
      let best: FormCommand | null = null;
      for (const alt of alternatives) {
        const command = parseFormCommand(alt, target.groups());
        if (!best || weight(command) > weight(best)) best = command;
      }
      if (!best || !weight(best)) {
        if (quiet.current) return setMessage('Anlayamadım; yeniden söyleyin');
        setPhase('miss');
        setMessage('Anlayamadım. Örneğin “fiyatını 120 yap” ya da “kaydet” deyin.');
        return;
      }
      const save = best.save;
      if (best.changes.length) {
        setApplied(target.apply(best.changes));
        setFormTitle(target.title());
        setPhase('applied');
        setMessage('Devam edin ya da “kaydet” deyin');
        navigator.vibrate?.([8, 30, 12]);
      }
      if (save) {
        later(
          () => {
            target.save();
            setPhase('done');
            setMessage('Kaydediliyor…');
            later(close, 900);
          },
          best.changes.length ? 1000 : 0,
        );
        return;
      }
      later(() => inForm.current && listenRef.current('more'), 900);
    },
    [close, later],
  );

  const handle = useCallback(
    async (alternatives: string[]) => {
      heard.current = true;
      if (alternatives.some(isCancel)) return close();
      if (inForm.current) return handleForm(alternatives);

      // Listeden seçim: "ikinci", "3" ya da listedeki bir adın söylenmesi
      if (picking.current.length) {
        const list = picking.current;
        for (const alt of alternatives) {
          const index = parseOrdinal(alt, list.length);
          if (index >= 0 && list[index]) return openProduct(list[index].product);
        }
        const again = matchProducts(alternatives, list.map((h) => h.product));
        if (again[0] && (again.length === 1 || again[0].chars > again[1].chars)) return openProduct(again[0].product);
        setMessage('Anlayamadım; numarasını söyleyin ya da dokunun');
        return;
      }

      if (productsPage && alternatives.some(isNewProduct)) {
        return goPage(`${productsPage.to}?new=1`, 'Yeni ürün penceresi açılıyor');
      }

      const page = matchPage(alternatives, pages);
      const hits = productsPage ? matchProducts(alternatives, await (products.current || loadProducts())) : [];
      const full = hits.filter((h) => h.full);
      const top = full[0];

      // Ürün adı sayfa sözcüğünden daha uzun/özelse ürün kazanır ("ev yemeği" > "yemek")
      if (top && (!page || top.chars > page.score)) {
        const rivals = full.filter((h) => h.chars === top.chars);
        return rivals.length === 1 ? openProduct(top.product) : askPick(rivals);
      }
      if (page) {
        const here = pathname.replace(/\/+$/, '') === page.page.to.replace(/\/+$/, '');
        return goPage(page.page.to, here ? `Zaten ${page.page.label} sayfasındasınız` : `${page.page.label} açılıyor`, here);
      }
      if (hits.length === 1) return openProduct(hits[0].product);
      if (hits.length > 1) return askPick(hits);

      setPhase('miss');
      setMessage(productsPage ? 'Bu adla bir sayfa ya da ürün bulamadım.' : 'Hangi sayfayı istediğinizi anlayamadım.');
    },
    [askPick, close, goPage, handleForm, openProduct, pages, pathname, productsPage],
  );

  const listen = useCallback(
    (mode: ListenMode = 'command') => {
      if (!Ctor) return;
      stop();
      quiet.current = mode === 'pick' || mode === 'more';
      if (mode === 'form') {
        const target = getVoiceForm();
        if (!target) return;
        clearTimers();
        picking.current = [];
        inForm.current = true;
        setFormMode(true);
        setFormTitle(target.title());
        setApplied([]);
        setFound(null);
        setChoices([]);
      }
      if (mode === 'command') {
        inForm.current = false;
        setFormMode(false);
        clearTimers();
        picking.current = [];
        setChoices([]);
        setFound(null);
        if (productsPage) {
          products.current = loadProducts();
          void products.current.then((list) => {
            const short = list.filter((p) => p.isActive && p.name.length <= 16);
            const pick = short[Math.floor(Math.random() * short.length)];
            if (pick) setSample(pick.name);
          });
        }
      }
      const r = new Ctor();
      r.lang = 'tr-TR';
      r.interimResults = true;
      r.maxAlternatives = 3;
      r.continuous = false;
      heard.current = false;
      r.onresult = (e) => {
        let live = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            const alts: string[] = [];
            for (let k = 0; k < res.length; k++) alts.push(res[k].transcript);
            setText(alts[0] || '');
            void handle(alts);
            return;
          }
          live += res[0]?.transcript || '';
        }
        setText(live);
      };
      r.onerror = (e) => {
        if (e.error === 'aborted') return;
        heard.current = true;
        // Liste/pencere devamında susmak paneli kapatmaz; dokunarak devam edilebilir.
        if (quiet.current && e.error === 'no-speech') return;
        setPhase('error');
        setMessage(ERRORS[e.error] || 'Ses tanıma şu an çalışmadı.');
      };
      r.onend = () => {
        if (rec.current !== r) return;
        rec.current = null;
        setPickOn(false);
        if (quiet.current) return;
        if (!heard.current) {
          setPhase('miss');
          setMessage('Sesinizi duyamadım.');
        }
      };
      rec.current = r;
      if (mode === 'command' || mode === 'form') {
        setText('');
        setMessage('');
        setPhase('listening');
      } else {
        setPickOn(true);
      }
      navigator.vibrate?.(8);
      try {
        r.start();
      } catch {
        setPickOn(false);
        setPhase('error');
        setMessage('Ses tanıma başlatılamadı.');
      }
    },
    [Ctor, handle, productsPage, stop],
  );
  listenRef.current = listen;

  // Escape paneli kapatır. Ürün penceresindeyken tuş pencereye ulaşmaz (yalnız panel kapanır).
  useEffect(() => {
    if (phase === 'idle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (inForm.current) e.stopPropagation();
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, close]);
  // Penceredeki mikrofon düğmesi; pencere kapanınca onun paneli de kapanır
  useEffect(() => onVoiceListenRequest(() => listenRef.current('form')), []);
  useEffect(() => watchVoiceForm(() => !getVoiceForm() && inForm.current && close()), [close]);
  useEffect(
    () => () => {
      rec.current?.abort();
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const examples = useMemo(
    () =>
      productsPage
        ? ['Ürünleri aç', sample ? `${sample} aç` : 'Kategorilere git', 'Yeni ürün ekle']
        : ['Kategorilere git', 'Vitrin görselleri', 'Ayarları aç'],
    [productsPage, sample],
  );

  if (!Ctor) return null;
  const listening = phase === 'listening';
  const resting = phase === 'idle' || phase === 'miss' || phase === 'error';
  const status = {
    idle: '',
    listening: 'Dinliyorum',
    done: 'Anladım',
    found: 'Buldum',
    pick: `${choices.length} ürün buldum`,
    applied: 'Doldurdum',
    miss: 'Tekrar deneyin',
    error: 'Olmadı',
  }[phase];

  return createPortal(
    <>
      <button
        type="button"
        className={`vnav-mic${listening || pickOn ? ' is-listening' : ''}${hidden && phase === 'idle' ? ' is-hidden' : ''}`}
        aria-label={resting ? 'Sesli komut: sayfa ya da ürün adını söyleyin' : 'Sesli komutu kapat'}
        aria-pressed={listening || pickOn}
        onClick={() => (resting ? listen() : close())}
      >
        <span className="vnav-mic__ring" aria-hidden="true" />
        <span className="vnav-mic__ring vnav-mic__ring--2" aria-hidden="true" />
        {resting ? <Mic size={21} strokeWidth={2.1} /> : <MicOff size={21} strokeWidth={2.1} />}
      </button>

      {phase !== 'idle' && (
        <section
          className={`vnav-panel is-${phase}${leaving ? ' is-leaving' : ''}${pickOn ? ' is-hearing' : ''}${formMode ? ' is-form' : ''}`}
          role="dialog"
          aria-label="Sesli komut"
          aria-live="polite"
        >
          <header className="vnav-panel__head">
            <span className="vnav-panel__status">
              <i aria-hidden="true" />
              {status}
            </span>
            <button type="button" className="vnav-panel__close" aria-label="Kapat" onClick={close}>
              <X size={18} />
            </button>
          </header>

          {formMode && (listening || phase === 'miss') && (
            <p className="vnav-panel__context">
              <b>{formTitle}</b> düzenleniyor
            </p>
          )}

          {listening && (
            <div className="vnav-wave" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} style={{ ['--i' as string]: i }} />
              ))}
            </div>
          )}

          {phase === 'found' && found ? (
            text && (
              <p className="vnav-panel__heard">
                “
                {markProductWords(text, found.name).map((w, i) => (
                  <span key={i}>
                    {i > 0 && ' '}
                    {w.hit ? <mark>{w.word}</mark> : w.word}
                  </span>
                ))}
                ”
              </p>
            )
          ) : phase === 'pick' || phase === 'applied' ? (
            text && <p className="vnav-panel__heard">“{text}”</p>
          ) : (
            <p className={`vnav-panel__text${text ? '' : ' is-empty'}`}>
              {text ? `“${text}”` : listening ? (formMode ? 'Ne değiştirelim?' : 'Sayfa ya da ürün adını söyleyin…') : ''}
            </p>
          )}

          {phase === 'found' && found && (
            <article className="vnav-ticket">
              <span className="vnav-ticket__halo" aria-hidden="true" />
              <Thumb product={found} size="lg" />
              <div className="vnav-ticket__body">
                <small>{found.groupName}</small>
                <strong>{found.name}</strong>
                <span className="vnav-ticket__meta">
                  <span className="vnav-price">{formatMoney(found.price, found.currency)}</span>
                  {!found.isActive && <span className="vnav-ticket__off">Menüde gizli</span>}
                </span>
              </div>
              <div className="vnav-ticket__go" style={{ ['--open' as string]: `${OPEN_DELAY}ms` }}>
                <span>Düzenleme açılıyor</span>
                <i aria-hidden="true" />
              </div>
            </article>
          )}

          {phase === 'pick' && (
            <>
              <ol className="vnav-choices">
                {choices.map((hit, i) => (
                  <li key={hit.product.id} style={{ ['--n' as string]: i }}>
                    <button type="button" onClick={() => openProduct(hit.product)}>
                      <span className="vnav-choices__no" aria-label={ORDINALS[i]}>
                        {i + 1}
                      </span>
                      <Thumb product={hit.product} size="sm" />
                      <span className="vnav-choices__name">
                        <strong>{hit.product.name}</strong>
                        <small>{hit.product.groupName}</small>
                      </span>
                      <span className="vnav-price vnav-price--sm">
                        {formatMoney(hit.product.price, hit.product.currency)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <div className={`vnav-pick-hint${pickOn ? ' is-on' : ''}`}>
                {pickOn ? (
                  <>
                    <span className="vnav-mini-wave" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    {message}
                  </>
                ) : (
                  <>
                    <span>Dokunarak seçin ya da</span>
                    <button type="button" onClick={() => listen('pick')}>
                      <Mic size={14} aria-hidden="true" /> numarasını söyleyin
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {phase === 'applied' && (
            <>
              <ul className="vnav-fills">
                {applied.map((change, i) => {
                  const Icon = change.field === 'visible' && change.value === 'Gizli' ? EyeOff : FIELD_ICONS[change.field];
                  return (
                    <li key={change.field} className={change.locked ? 'is-locked' : ''} style={{ ['--n' as string]: i }}>
                      <span className="vnav-fills__icon" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span className="vnav-fills__text">
                        <small>{change.label}</small>
                        <strong>{change.value}</strong>
                      </span>
                      <span className="vnav-fills__ok" aria-hidden="true">
                        {change.locked ? <Lock size={12} /> : <Check size={13} strokeWidth={3} />}
                      </span>
                      {change.locked && <small className="vnav-fills__why">Şefim'den gelir; burada değiştirilemez.</small>}
                    </li>
                  );
                })}
              </ul>
              {pickOn ? (
                <div className="vnav-pick-hint is-on">
                  <span className="vnav-mini-wave" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  {message}
                </div>
              ) : (
                <div className="vnav-form-actions">
                  <button type="button" className="vnav-panel__retry vnav-panel__retry--soft" onClick={() => listen('more')}>
                    <Mic size={15} aria-hidden="true" /> Devam et
                  </button>
                  <button type="button" className="vnav-save" onClick={() => handleForm(['kaydet'])}>
                    <Save size={15} aria-hidden="true" /> Kaydet
                  </button>
                </div>
              )}
            </>
          )}

          {phase === 'done' && (
            <p className="vnav-panel__result">
              <span className="vnav-panel__check" aria-hidden="true">
                <Check size={16} strokeWidth={3} />
              </span>
              {message}
            </p>
          )}

          {(phase === 'miss' || phase === 'error') && (
            <>
              <p className="vnav-panel__message">{message}</p>
              <div className="vnav-panel__actions">
                <button type="button" className="vnav-panel__retry" onClick={() => listen(formMode ? 'form' : 'command')}>
                  <RotateCcw size={16} aria-hidden="true" /> Tekrar dinle
                </button>
              </div>
            </>
          )}

          {formMode && (listening || phase === 'miss') && (
            <div className="vnav-panel__examples">
              <span>Söyleyebilecekleriniz</span>
              {FORM_EXAMPLES.map((example) => (
                <em key={example}>“{example}”</em>
              ))}
            </div>
          )}
          {!formMode && (listening || phase === 'miss') && (
            <div className="vnav-panel__examples">
              <span>Örneğin</span>
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    stop();
                    setText(example);
                    void handle([example]);
                  }}
                >
                  “{example}”
                </button>
              ))}
            </div>
          )}
          {listening && <small className="vnav-panel__note">Ses, tarayıcınızın tanıma hizmetiyle yazıya çevrilir.</small>}
        </section>
      )}
    </>,
    document.body,
  );
}
