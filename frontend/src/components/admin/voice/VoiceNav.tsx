import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlignLeft,
  Banknote,
  Check,
  Eye,
  EyeOff,
  FolderOpen,
  Lock,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Save,
  ScrollText,
  Flame,
  Star,
  Timer,
  Type,
  Volume2,
  VolumeX,
  Wheat,
  X,
} from 'lucide-react';
import { api, formatMoney, imageUrl } from '@/lib/api';
import {
  isCancel,
  markProductWords,
  matchPage,
  matchProducts,
  normalizeSpeech,
  parseOrdinal,
  voicePathKey,
  type ProductHit,
  type VoicePage,
  type VoiceProduct,
} from '@/lib/voiceNav';
import {
  describeChanges,
  getVoiceForm,
  onVoiceListenRequest,
  parseFormCommand,
  watchVoiceForm,
  type AppliedChange,
  type FormCommand,
  type FormField,
  type VoiceFormTarget,
  type VoiceSummary,
} from '@/lib/voiceForm';
import { parseIntent, type EntityKind } from '@/lib/voiceIntent';
import { bulkTitle, parseBulk, resolveBulkScope, setBulkRequest } from '@/lib/voiceBulk';
import { notifyVoiceChange, parseCampaign, parseMove, parseVisibility } from '@/lib/voiceActions';
import { answerQuestion, isQuestion, type VoiceAnswer } from '@/lib/voiceAsk';
import { answerRequests, parseRequestQuestion, type TableRequestLike } from '@/lib/voiceAnnounce';
import { hush, isSpeaking, setVoicePrefs, speak, speechSupported, useVoicePrefs } from '@/lib/voiceSpeak';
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
 * listening: komut bekliyor · found: kayıt bulundu, penceresi açılıyor · pick: birden çok ürün, seçim bekliyor
 * applied: pencerede alanlar dolduruldu, sıradaki komut bekleniyor
 */
type Phase = 'idle' | 'listening' | 'done' | 'found' | 'pick' | 'applied' | 'confirm' | 'answer' | 'miss' | 'error';
/** Panelin bağlı olduğu pencere: ürün, kategori ya da toplu fiyat (onay isteyen) */
type PanelKind = EntityKind | 'bulk';
/**
 * command: sayfa/kayıt komutu · pick/more: liste ya da pencerede devam (susmak hata sayılmaz)
 * form: pencerede ilk komut · soft: sesle açılan pencerede kısa dinleme (susulursa panel kendiliğinden kapanır)
 */
type ListenMode = 'command' | 'pick' | 'form' | 'more' | 'soft';
/** Panelde gösterilen, açılmak üzere olan kayıt */
type Ticket = {
  kicker: string;
  title: string;
  imageUrl?: string | null;
  price?: string;
  meta?: string;
  hidden?: boolean;
  isNew?: boolean;
  /** Görsel yerine kısa yazı ("%10") */
  badge?: string;
};
type VoiceGroup = { id: number; name: string; imageUrl: string | null; isActive: boolean; productCount?: number };

const FIELD_ICONS: Record<FormField, typeof Type> = {
  name: Type,
  price: Banknote,
  group: FolderOpen,
  description: AlignLeft,
  prep: Timer,
  calories: Flame,
  ingredients: ScrollText,
  tags: Wheat,
  visible: Eye,
  recommended: Star,
};
const FORM_EXAMPLES: Record<PanelKind, string[]> = {
  product: ['Fiyatını 120 yap', 'Süresi 10 dakika', 'İçindekiler süt, kahve', 'Alerjen gluten ekle', 'Vegan yap', 'Menüde gizle', 'Kaydet'],
  group: ['Adını … yap', 'Menüde gizle', 'Kaydet'],
  bulk: ['Onayla', 'Seçenekler dahil', 'Yalnız ürün fiyatı'],
};
const EMPTY: FormCommand = { changes: [], save: false };
const hasWork = (c: FormCommand) => c.changes.length > 0 || c.save;

const ERRORS: Record<string, string> = {
  'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.',
  'service-not-allowed': 'Bu tarayıcıda ses tanıma kapalı.',
  'no-speech': 'Sesinizi duyamadım.',
  'audio-capture': 'Mikrofon bulunamadı.',
  network: 'Ses tanıma için internet bağlantısı gerekiyor.',
};
const ORDINALS = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü'];
/** Kayıt kartı bu süre görünür, altındaki çizgi dolunca pencere açılır. */
const OPEN_DELAY = 1100;
/** Pencere bu sürede açılmazsa bekleyen komut bırakılır. */
const OPEN_TIMEOUT = 6000;

/* Ürün ve kategori listeleri bir dakika saklanır; her mikrofona basışta yeniden indirilmez.
   Sesle değişiklik yapılmadan önce reset() ile tazelenir. */
function cached<T>(load: () => Promise<T[]>) {
  let cache: { at: number; list: T[] } | null = null;
  const get = (): Promise<T[]> => {
    if (cache && Date.now() - cache.at < 60_000) return Promise.resolve(cache.list);
    return load()
      .then((list) => {
        cache = { at: Date.now(), list };
        return list;
      })
      .catch(() => cache?.list || []);
  };
  return Object.assign(get, {
    reset: () => {
      cache = null;
    },
  });
}
const loadProducts = cached(() =>
  api<{ products: VoiceProduct[] }>('/api/admin/products/picker').then((res) => res.products || []),
);
const loadGroups = cached(() =>
  api<{ data: VoiceGroup[] }>('/api/admin/groups?limit=200').then((res) => res.data || []),
);
type VoiceCampaign = { id: number; name: string };
const loadCampaigns = cached(() =>
  api<{ campaigns: VoiceCampaign[] }>('/api/admin/campaigns').then((res) => res.campaigns || []),
);
const asSearchable = (g: VoiceGroup): VoiceProduct => ({ ...g, price: 0, currency: null, groupName: '' });
const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : 'bilinmeyen hata');
/** Sırayla, en çok dört istek aynı anda */
async function inBatches<T>(items: T[], run: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += 4) await Promise.all(items.slice(i, i + 4).map(run));
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('tr'))
    .join('');
}

function Thumb({
  name,
  image,
  size,
  isNew,
  badge,
}: {
  name: string;
  image?: string | null;
  size: 'lg' | 'sm';
  isNew?: boolean;
  badge?: string;
}) {
  const src = image ? imageUrl(image) : '';
  return (
    <span className={`vnav-thumb vnav-thumb--${size}${isNew ? ' is-new' : ''}${badge ? ' is-badge' : ''}`} aria-hidden="true">
      {isNew ? (
        <Plus size={28} strokeWidth={2.4} />
      ) : badge ? (
        <b>{badge}</b>
      ) : src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <b>{initials(name)}</b>
      )}
    </span>
  );
}

function FillRows({ rows, plan }: { rows: AppliedChange[]; plan?: boolean }) {
  return (
    <ul className={`vnav-fills${plan ? ' vnav-fills--plan' : ''}`}>
      {rows.map((change, i) => {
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
              {plan ? <i /> : change.locked ? <Lock size={12} /> : <Check size={13} strokeWidth={3} />}
            </span>
            {change.locked && <small className="vnav-fills__why">Şefim'den gelir; burada değiştirilemez.</small>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Telefon: sesli komut düğmesi ve paneli.
 * - Sayfa adı → sayfa açılır ("ürünleri aç").
 * - Ürün/kategori adı → penceresi açılır ("latteyi aç", "kahvaltılar kategorisini aç"); birden çok ürün
 *   uyarsa numaralı liste çıkar.
 * - Tek cümlede aç + doldur: "lattenin adını barna yap", "baran adlı ürün aç fiyatını 20 tl yap",
 *   "yeni kategori ekle adını tatlılar yap". Kart açılır, pencere gelir, alanlar sırayla dolar.
 * - Açık pencerede (başlıktaki mikrofon): "fiyatını 120 yap", "menüde gizle", "kaydet".
 * Panel gövdeye çizilir (açık ürün penceresi uygulama kökünü inert yapar); kategori penceresi tarayıcının
 * üst katmanında açıldığı için orada panel pencerenin içine taşınır.
 * Ses tanımayı desteklemeyen tarayıcılarda (ör. Firefox) hiç görünmez.
 */
export default function VoiceNav({ pages, hidden }: { pages: VoicePage[]; hidden: boolean }) {
  const Ctor = useMemo(recognitionCtor, []);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>('idle');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [plan, setPlan] = useState<AppliedChange[]>([]);
  const [choices, setChoices] = useState<ProductHit[]>([]);
  const [pickOn, setPickOn] = useState(false);
  const [sample, setSample] = useState('');
  const [formMode, setFormMode] = useState(false);
  const [formKind, setFormKind] = useState<PanelKind>('product');
  const [summary, setSummary] = useState<VoiceSummary | null>(null);
  const [answer, setAnswer] = useState<VoiceAnswer | null>(null);
  const prefs = useVoicePrefs();
  const [formTitle, setFormTitle] = useState('');
  const [applied, setApplied] = useState<AppliedChange[]>([]);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [savingSoon, setSavingSoon] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const heard = useRef(false);
  const timers = useRef<number[]>([]);
  const picking = useRef<ProductHit[]>([]);
  const pickCommand = useRef<FormCommand>(EMPTY);
  /** Pencere açılınca uygulanacak komut */
  const pending = useRef<{ kind: PanelKind; command: FormCommand } | null>(null);
  const inForm = useRef(false);
  const quiet = useRef(false);
  const soft = useRef(false);
  const listenRef = useRef<(mode?: ListenMode) => void>(() => {});
  /** Pencere açmadan yapılacak, onay bekleyen işlem (toplu gizle, çoklu taşıma) */
  const action = useRef<{ run: () => Promise<string> } | null>(null);
  const speechSince = useRef(0);

  // Menüde olmayan (yetkisi olmayan) sayfaların kayıtları aranmaz.
  const productsPage = useMemo(() => pages.find((p) => voicePathKey(p.to) === 'products') || null, [pages]);
  const groupsPage = useMemo(() => pages.find((p) => voicePathKey(p.to) === 'groups') || null, [pages]);
  const barcodePage = useMemo(() => pages.find((p) => voicePathKey(p.to) === 'barcode') || null, [pages]);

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
    pending.current = null;
    inForm.current = false;
    quiet.current = false;
    action.current = null;
    hush();
    setPhase('idle');
    setText('');
    setMessage('');
    setTicket(null);
    setPlan([]);
    setChoices([]);
    setApplied([]);
    setSummary(null);
    setAnswer(null);
    setFormMode(false);
    setHost(null);
    setSavingSoon(false);
  }, [stop]);

  const goPage = useCallback(
    (to: string, note: string, here = false) => {
      setPhase('done');
      setMessage(note);
      speak(note);
      navigator.vibrate?.(12);
      later(() => {
        if (!here) navigate(to);
        later(close, 650);
      }, here ? 300 : 420);
    },
    [close, later, navigate],
  );

  /**
   * Kayıt kartını gösterir, çizgi dolunca penceresini açar. Komut varsa kart altında "sırada" satırları
   * görünür ve pencere açılınca (watchVoiceForm) alanlar doldurulur; komut yoksa panel pencerede kısa
   * süre dinler ("latteyi aç" … duraklama … "fiyatını 20 yap" de çalışsın diye).
   */
  const launch = useCallback(
    (kind: PanelKind, url: string, card: Ticket, command: FormCommand) => {
      stop();
      clearTimers();
      picking.current = [];
      const work = hasWork(command);
      pending.current = { kind, command };
      setTicket(card);
      setPlan(work ? describeChanges(command.changes) : []);
      setChoices([]);
      setApplied([]);
      setFormKind(kind);
      // Panel pencerenin üstünde kalır (is-form); pencere açılınca dolum ya da dinleme sürer
      setFormMode(true);
      setPhase('found');
      speak(card.badge ? `${card.title}, ${card.meta}. Önizleme hazırlanıyor.` : card.isNew ? `${card.title} hazırlanıyor` : `${card.title} açılıyor`);
      navigator.vibrate?.([10, 40, 14]);
      later(() => {
        navigate(url);
        later(() => {
          if (!pending.current) return;
          pending.current = null;
          setFormMode(false);
          setPhase('error');
          setMessage('Pencere açılamadı. Tekrar deneyin.');
        }, OPEN_TIMEOUT);
      }, OPEN_DELAY + 180);
    },
    [later, navigate, stop],
  );

  const launchProduct = useCallback(
    (product: VoiceProduct, command: FormCommand = EMPTY) => {
      if (!productsPage) return;
      launch(
        'product',
        `${productsPage.to}?edit=${product.id}`,
        {
          kicker: product.groupName,
          title: product.name,
          imageUrl: product.imageUrl,
          price: formatMoney(product.price, product.currency),
          hidden: !product.isActive,
        },
        command,
      );
    },
    [launch, productsPage],
  );
  const launchGroup = useCallback(
    (group: VoiceGroup, command: FormCommand = EMPTY) => {
      if (!groupsPage) return;
      launch(
        'group',
        `${groupsPage.to}?edit=${group.id}`,
        {
          kicker: 'Kategori',
          title: group.name,
          imageUrl: group.imageUrl,
          meta: typeof group.productCount === 'number' ? `${group.productCount} ürün` : undefined,
          hidden: !group.isActive,
        },
        command,
      );
    },
    [groupsPage, launch],
  );

  /** Birden çok ürün: numaralı liste, ardından hemen yeniden dinleme ("ikinci"). */
  const askPick = useCallback(
    (hits: ProductHit[], command: FormCommand = EMPTY) => {
      const list = hits.slice(0, 4);
      picking.current = list;
      pickCommand.current = command;
      setChoices(list);
      setPhase('pick');
      setMessage('Numarasını ya da adını söyleyin');
      speak(`${list.length} ürün buldum. Numarasını söyleyin.`);
      navigator.vibrate?.(10);
      later(() => picking.current.length && listenRef.current('pick'), 450);
    },
    [later],
  );

  /**
   * Onay isteyen pencere (toplu fiyat): önizleme hazır olunca özeti panelde gösterir ve "onayla"yı dinler.
   * Önizleme hata verirse nedenini söyler.
   */
  const awaitSummary = useCallback(
    (target: VoiceFormTarget) => {
      const started = Date.now();
      const check = () => {
        if (getVoiceForm() !== target) return;
        const ready = target.summary?.();
        if (ready) {
          setTicket(null);
          setPlan([]);
          setSummary(ready);
          setMessage(ready.prompt);
          setPhase('confirm');
          speak([ready.title, ...ready.lines, ...ready.samples.slice(0, 1).map((r) => `${r.name} ${r.to} olacak`), ready.prompt].join('. '));
          navigator.vibrate?.([8, 30, 12]);
          if (ready.choices.length) later(() => inForm.current && listenRef.current('more'), 600);
          return;
        }
        const { saving, error } = target.status();
        if (!saving && error) {
          setTicket(null);
          setPhase('miss');
          setMessage(error);
          speak(error);
          return;
        }
        if (Date.now() - started > 12_000) {
          setTicket(null);
          setPhase('error');
          setMessage('Önizleme alınamadı. Pencereden devam edin.');
          return;
        }
        later(check, 250);
      };
      later(check, 300);
    },
    [later],
  );
  /** "onayla" sonrası: başarıda pencere kapanır (panel de onunla kapanır); hata olursa panel söyler. */
  const watchOutcome = useCallback(
    (target: VoiceFormTarget) => {
      const started = Date.now();
      const check = () => {
        if (getVoiceForm() !== target) return;
        const { saving, error } = target.status();
        if (!saving && error) {
          setPhase('miss');
          setMessage(`Uygulanamadı: ${error}`);
          speak(`Uygulanamadı: ${error}`);
          return;
        }
        if (Date.now() - started > 20_000) return close();
        later(check, 300);
      };
      later(check, 400);
    },
    [close, later],
  );

  /** Açık pencereye komutu uygular; "kaydet" varsa kaydeder, yoksa sıradaki komutu dinler. */
  const applyCommand = useCallback(
    (target: VoiceFormTarget, command: FormCommand) => {
      setTicket(null);
      setPlan([]);
      setFormTitle(target.title());
      if (command.changes.length) {
        const done = target.apply(command.changes);
        if (!done.length && !command.save) {
          setPhase('miss');
          setMessage(target.kind === 'group' ? 'Kategoride yalnız ad ve görünürlük değişir.' : 'Bu alan değiştirilemedi.');
          return;
        }
        setApplied(done);
        setFormTitle(target.title());
        setPhase('applied');
        setMessage(command.save ? 'Kaydediyorum…' : 'Devam edin ya da “kaydet” deyin');
        const said = done.map((c) => (c.locked ? `${c.label} değiştirilemez` : `${c.label} ${c.value}`)).join(', ');
        speak(command.save ? `${said}. Kaydediyorum.` : `${said}.`);
        setSavingSoon(command.save);
        navigator.vibrate?.([8, 30, 12]);
      }
      if (command.save) {
        later(
          () => {
            target.save();
            setSavingSoon(false);
            setPhase('done');
            setMessage('Kaydediliyor…');
            // Başarıda pencere kapanır, panel de onunla kapanır (watchVoiceForm). Pencere açık kalıp
            // hata gösterirse (eksik fiyat vb.) panel nedenini söyler ve yeniden dinlemeye hazır olur.
            const started = Date.now();
            const check = () => {
              if (getVoiceForm() !== target) return;
              const { saving, error } = target.status();
              if (!saving && error) {
                setPhase('miss');
                setMessage(`Kaydedilemedi: ${error}`);
                speak(`Kaydedilemedi: ${error}`);
                return;
              }
              if (Date.now() - started > 20_000) return close();
              later(check, 300);
            };
            later(check, 400);
          },
          command.changes.length ? 1000 : 0,
        );
        return;
      }
      later(() => inForm.current && listenRef.current('more'), 900);
    },
    [close, later],
  );

  /** Pencerede söyleneni çözümler (en çok komut çıkan tanıma seçeneği kazanır). */
  const handleForm = useCallback(
    (alternatives: string[]) => {
      const target = getVoiceForm();
      if (!target) return close();
      if (target.respond) {
        stop();
        const answer = target.respond(alternatives);
        if (!answer) {
          if (quiet.current || summary) return setMessage('Anlayamadım; “onayla” deyin ya da dokunun');
          setPhase('miss');
          setMessage('Anlayamadım. “Onayla” deyin ya da penceredeki düğmeye dokunun.');
          return;
        }
        setSummary(null);
        setPhase('done');
        setMessage(answer.message);
        navigator.vibrate?.(12);
        return answer.next === 'wait' ? awaitSummary(target) : watchOutcome(target);
      }
      const weight = (c: FormCommand) => c.changes.length + (c.save ? 1 : 0);
      let best: FormCommand | null = null;
      for (const alt of alternatives) {
        const command = parseFormCommand(alt, target.groups(), target.tags?.());
        if (!best || weight(command) > weight(best)) best = command;
      }
      if (!best || !weight(best)) {
        if (quiet.current) return setMessage('Anlayamadım; yeniden söyleyin');
        setPhase('miss');
        setMessage('Anlayamadım. Örneğin “adını … yap” ya da “kaydet” deyin.');
        speak('Anlayamadım.');
        return;
      }
      applyCommand(target, best);
    },
    [applyCommand, awaitSummary, close, stop, summary, watchOutcome],
  );

  /** Onaylanan (ya da onay gerektirmeyen) işlemi yapar; sonucu söyler, panel kısa süre sonra kapanır. */
  const perform = useCallback(
    async (run: () => Promise<string>) => {
      stop();
      clearTimers();
      setSummary(null);
      setAnswer(null);
      setPhase('done');
      setMessage('Uygulanıyor…');
      try {
        const result = await run();
        setMessage(result);
        speak(result);
        navigator.vibrate?.([8, 30, 12]);
        later(close, 2600);
      } catch (e) {
        const text = `Uygulanamadı: ${errorText(e)}`;
        setPhase('miss');
        setMessage(text);
        speak(text);
      }
    },
    [close, later, stop],
  );
  /** Pencere açmadan yapılacak toplu işlem: özeti gösterir, "onayla"yı dinler. */
  const askConfirm = useCallback(
    (next: VoiceSummary, run: () => Promise<string>) => {
      stop();
      clearTimers();
      picking.current = [];
      pending.current = null;
      inForm.current = false;
      action.current = { run };
      setFormMode(false);
      setHost(null);
      setTicket(null);
      setPlan([]);
      setChoices([]);
      setAnswer(null);
      setSummary(next);
      setMessage(next.prompt);
      setPhase('confirm');
      speak([next.title, ...next.lines, next.prompt].join('. '));
      navigator.vibrate?.(10);
      later(() => action.current && listenRef.current('more'), 600);
    },
    [later, stop],
  );
  const confirmAction = useCallback(
    (alternatives: string[]) => {
      const current = action.current;
      if (!current) return;
      const yes = alternatives.some((alt) => / (onay|uygula|evet|tamam|olur|kaydet)/.test(` ${normalizeSpeech(alt)}`));
      if (!yes) {
        setMessage('Anlayamadım; “onayla” deyin ya da dokunun');
        return;
      }
      action.current = null;
      void perform(current.run);
    },
    [perform],
  );
  /** Paneldeki seçim düğmeleri: pencere sorusu ya da bekleyen işlem */
  const choose = (say: string) => (action.current ? confirmAction([say]) : handleForm([say]));
  const showAnswer = useCallback(
    (next: VoiceAnswer) => {
      setAnswer(next);
      setSummary(null);
      setTicket(null);
      setPhase('answer');
      speak(next.speech);
      navigator.vibrate?.(10);
    },
    [],
  );

  const handle = useCallback(
    async (alternatives: string[]) => {
      heard.current = true;
      if (alternatives.some(isCancel)) return close();
      if (action.current) return confirmAction(alternatives);
      if (inForm.current) return handleForm(alternatives);

      // Listeden seçim: "ikinci", "3" ya da listedeki bir adın söylenmesi
      if (picking.current.length) {
        const list = picking.current;
        for (const alt of alternatives) {
          const index = parseOrdinal(alt, list.length);
          if (index >= 0 && list[index]) return launchProduct(list[index].product, pickCommand.current);
        }
        const again = matchProducts(alternatives, list.map((h) => h.product));
        if (again[0] && (again.length === 1 || again[0].chars > again[1].chars))
          return launchProduct(again[0].product, pickCommand.current);
        setMessage('Anlayamadım; numarasını söyleyin ya da dokunun');
        return;
      }

      const [products, groups] = await Promise.all([
        productsPage ? loadProducts() : Promise.resolve([] as VoiceProduct[]),
        groupsPage ? loadGroups() : Promise.resolve([] as VoiceGroup[]),
      ]);
      const groupOptions = groups.map((g) => ({ id: g.id, name: g.name }));

      // 0) Toplu fiyat: "sıcak içeceklere yüzde 10 zam yap", "tüm ürünlere 5 lira indirim"
      if (productsPage) {
        for (const alt of alternatives) {
          const speech = parseBulk(alt);
          if (!speech) continue;
          const scope = resolveBulkScope(alt, speech, groupOptions, products);
          if (!scope) {
            setPhase('miss');
            setMessage(`${bulkTitle(speech)}: hangi ürünlere? “Tüm ürünlere” ya da kategori adını söyleyin.`);
            return;
          }
          setBulkRequest(scope.preset);
          return launch(
            'bulk',
            `${productsPage.to}?bulk=voice`,
            {
              kicker: 'Toplu fiyat',
              title: bulkTitle(speech),
              meta: scope.label,
              badge: speech.mode === 'percent' ? `%${speech.value}` : `${speech.value}₺`,
            },
            EMPTY,
          );
        }
      }
      const first = alternatives[0] || '';
      const miss = (text: string) => {
        setPhase('miss');
        setMessage(text);
        speak(text);
      };

      // 0a) Sipariş/çağrı sorusu: "sipariş geldi mi", "bekleyen çağrılar", "masa 1 ne istedi"
      const requestAsk = parseRequestQuestion(first, isQuestion(first));
      if (requestAsk) {
        try {
          const res = await api<{ data: (TableRequestLike & { isRead: boolean })[] }>('/api/admin/table-requests?limit=12');
          return showAnswer(answerRequests(res.data || [], requestAsk.table));
        } catch {
          return miss('Sipariş ve çağrılara şu an ulaşılamadı.');
        }
      }

      // 0b) Soru: "kaç ürün gizli", "lattenin fiyatı ne", "en pahalı ürün"
      if (productsPage && isQuestion(first))
        return showAnswer(
          answerQuestion(first, products, groups, (p) => formatMoney(p.price, p.currency)),
        );

      // 0c) Kampanyalar: "iftar kampanyasını aç", "yeni kampanya ekle adı ramazan menüsü"
      const campaignIntent = barcodePage ? parseCampaign(first) : null;
      if (campaignIntent && barcodePage) {
        const owned = await api<{ owned?: string[] }>('/api/admin/addons')
          .then((res) => res.owned || [])
          .catch(() => [] as string[]);
        if (!owned.includes('qr-pack')) return miss('Kampanyalar QR paketiyle kullanılır.');
        const base = `${barcodePage.to}?view=campaign`;
        if (campaignIntent.kind === 'list') return goPage(base, 'Kampanyalar açılıyor');
        if (campaignIntent.kind === 'create') {
          const { name } = campaignIntent;
          if (!name) return miss('Kampanyanın adını da söyleyin: “yeni kampanya ekle adı ramazan menüsü”.');
          return perform(async () => {
            const created = await api<VoiceCampaign>('/api/admin/campaigns', { method: 'POST', body: JSON.stringify({ name }) });
            loadCampaigns.reset();
            notifyVoiceChange('campaigns');
            navigate(`${base}&kampanya=${created.id}&menu=1`);
            return `${created.name} kampanyası eklendi. Ürünlerini seçin.`;
          });
        }
        const campaigns = await loadCampaigns();
        const hits = matchProducts([campaignIntent.ref], campaigns.map((c) => ({ ...c, price: 0, currency: null, imageUrl: null, isActive: true, groupName: '' })));
        const hit = hits.find((h) => h.full) || (hits.length === 1 ? hits[0] : undefined);
        if (!hit) return miss(`“${campaignIntent.ref}” adında bir kampanya bulamadım.`);
        if (campaignIntent.kind === 'open') return goPage(`${base}&kampanya=${hit.product.id}`, `${hit.product.name} kampanyası açılıyor`);
        const { name } = campaignIntent;
        return perform(async () => {
          await api(`/api/admin/campaigns/${hit.product.id}`, { method: 'PUT', body: JSON.stringify({ name }) });
          loadCampaigns.reset();
          notifyVoiceChange('campaigns');
          return `Kampanyanın adı ${name} oldu.`;
        });
      }

      // 0d) Kategoriye taşıma: "latteyi soğuk içeceklere taşı"
      const move = productsPage ? parseMove(first, groups, products) : null;
      if (move) {
        if (!move.ok)
          return miss(move.reason === 'group' ? 'Hangi kategoriye? Kategori adını söyleyin.' : 'Hangi ürünleri taşıyalım? Ürün adlarını söyleyin.');
        const moving = move.products.filter((p) => p.groupId !== move.group.id);
        if (!moving.length) return miss(`${move.label} zaten ${move.group.name} kategorisinde.`);
        const run = async () => {
          const res = await api<{ moved: number }>('/api/admin/products/move-to-group', {
            method: 'POST',
            body: JSON.stringify({ groupId: move.group.id, productIds: moving.map((p) => p.id) }),
          });
          loadProducts.reset();
          loadGroups.reset();
          notifyVoiceChange('products');
          notifyVoiceChange('groups');
          return moving.length === 1 ? `${moving[0].name}, ${move.group.name} kategorisine taşındı.` : `${res.moved} ürün ${move.group.name} kategorisine taşındı.`;
        };
        if (moving.length === 1) return perform(run);
        return askConfirm(
          {
            title: `${moving.length} ürün taşınacak`,
            lines: [`Yeni kategori: ${move.group.name}`],
            samples: moving.slice(0, 3).map((p) => ({ name: p.name, from: p.groupName, to: move.group.name })),
            prompt: 'Taşımak için “onayla” deyin',
            choices: [{ label: 'Onayla', say: 'onayla' }],
          },
          run,
        );
      }

      // 0e) Toplu gizle/göster: "tatlıları menüde gizle", "latte ve türk kahvesini gizle"
      const onlyVisibility = (() => {
        const c = parseFormCommand(first, groupOptions);
        // Yalnız gizle/göster söylenmiş olmalı ("kahvaltılar kategorisini gizle"); başka alan varsa pencere açılır
        return !c.save && c.changes.every((x) => x.field === 'visible');
      })();
      const visibility = onlyVisibility ? parseVisibility(first, groups, products) : null;
      if (visibility && (visibility.kind === 'groups' ? groupsPage : productsPage)) {
        const { show } = visibility;
        const verb = show ? 'gösterilecek' : 'gizlenecek';
        const state = (on: boolean) => (on ? 'Görünür' : 'Gizli');
        if (visibility.kind === 'groups') {
          const changing = visibility.groups.filter((g) => g.isActive !== show);
          if (!changing.length) return miss(`${visibility.label} zaten ${show ? 'menüde görünüyor' : 'gizli'}.`);
          const count = changing.reduce((n, g) => n + (g.productCount || 0), 0);
          return askConfirm(
            {
              title: changing.length === 1 ? `${changing[0].name} kategorisi ${verb}` : `${changing.length} kategori ${verb}`,
              lines: count ? [`İçindeki ${count} ürün müşteriye ${show ? 'görünür' : 'görünmez'}`] : [],
              samples: changing.slice(0, 3).map((g) => ({ name: g.name, from: state(!show), to: state(show) })),
              prompt: 'Uygulamak için “onayla” deyin',
              choices: [{ label: 'Onayla', say: 'onayla' }],
            },
            async () => {
              loadGroups.reset();
              const fresh = await loadGroups();
              const todo = changing.filter((g) => fresh.find((f) => f.id === g.id)?.isActive !== show);
              await inBatches(todo, (g) => api(`/api/admin/groups/${g.id}/toggle`, { method: 'PATCH' }));
              loadGroups.reset();
              notifyVoiceChange('groups');
              const names = changing.map((g) => g.name).join(', ');
              return `${names} ${show ? 'menüde gösteriliyor' : 'menüde gizlendi'}.`;
            },
          );
        }
        const changing = visibility.products.filter((p) => p.isActive !== show);
        if (!changing.length) return miss(`${visibility.label} zaten ${show ? 'menüde görünüyor' : 'gizli'}.`);
        return askConfirm(
          {
            title: `${changing.length} ürün ${verb}`,
            lines: [visibility.label.length > 60 ? `${visibility.label.slice(0, 57)}…` : visibility.label],
            samples: changing.slice(0, 3).map((p) => ({ name: p.name, from: state(!show), to: state(show) })),
            prompt: 'Uygulamak için “onayla” deyin',
            choices: [{ label: 'Onayla', say: 'onayla' }],
          },
          async () => {
            loadProducts.reset();
            const fresh = await loadProducts();
            const todo = changing.filter((p) => fresh.find((f) => f.id === p.id)?.isActive !== show);
            await inBatches(todo, (p) => api(`/api/admin/products/${p.id}/toggle`, { method: 'PATCH' }));
            loadProducts.reset();
            notifyVoiceChange('products');
            return `${todo.length} ürün ${show ? 'menüde gösteriliyor' : 'menüde gizlendi'}.`;
          },
        );
      }
      const commandOf = (rest: string) => (rest ? parseFormCommand(rest, groupOptions) : { ...EMPTY, changes: [] });
      const intent = parseIntent(alternatives[0] || '');
      const same = (a: string, b: string) => normalizeSpeech(a) === normalizeSpeech(b);

      // 1) Yeni kayıt: "baran adlı ürün aç …", "yeni kategori ekle …"
      if (intent.create) {
        const { kind, name, openExisting, rest } = intent.create;
        const command = commandOf(rest);
        if (kind === 'product' && productsPage) {
          const existing = openExisting && name ? products.find((p) => same(p.name, name)) : undefined;
          if (existing) return launchProduct(existing, command);
          if (name && !command.changes.some((c) => c.field === 'name')) command.changes.unshift({ field: 'name', value: name });
          return launch('product', `${productsPage.to}?new=1`, { kicker: 'Yeni ürün', title: name || 'Yeni ürün', isNew: true }, command);
        }
        if (kind === 'group' && groupsPage) {
          const existing = openExisting && name ? groups.find((g) => same(g.name, name)) : undefined;
          if (existing) return launchGroup(existing, command);
          if (name && !command.changes.some((c) => c.field === 'name')) command.changes.unshift({ field: 'name', value: name });
          return launch('group', `${groupsPage.to}?new=1`, { kicker: 'Yeni kategori', title: name || 'Yeni kategori', isNew: true }, command);
        }
      }

      // 2) Kategori: "kahvaltılar kategorisini aç / gizle", "… kategorisinin adını … yap"
      if (intent.group && groupsPage) {
        const hits = matchProducts([intent.group.ref], groups.map(asSearchable)).filter((h) => h.full);
        if (hits[0] && (hits.length === 1 || hits[0].chars > hits[1].chars)) {
          const group = groups.find((g) => g.id === hits[0].product.id)!;
          return launchGroup(group, commandOf(intent.group.rest));
        }
      }

      // 3) Ürün + komut: "lattenin adını barna yap", "türk kahvesinin fiyatını 100 yap ve kaydet"
      const productCommand = commandOf(intent.product.rest);
      if (hasWork(productCommand) && productsPage) {
        const hits = matchProducts([intent.product.ref], products);
        const full = hits.filter((h) => h.full);
        if (full.length) {
          const rivals = full.filter((h) => h.chars === full[0].chars);
          return rivals.length === 1 ? launchProduct(full[0].product, productCommand) : askPick(rivals, productCommand);
        }
        if (hits.length === 1) return launchProduct(hits[0].product, productCommand);
        if (hits.length > 1) return askPick(hits, productCommand);
        // "sıcak içeceklerin adını … yap": ürün değil kategori olabilir
        const groupHits = groupsPage ? matchProducts([intent.product.ref], groups.map(asSearchable)).filter((h) => h.full) : [];
        if (groupHits[0] && (groupHits.length === 1 || groupHits[0].chars > groupHits[1].chars))
          return launchGroup(groups.find((g) => g.id === groupHits[0].product.id)!, productCommand);
        if (!intent.product.ref.trim()) {
          setPhase('miss');
          setMessage('Hangi kayıt? Örneğin “lattenin fiyatını 120 yap” deyin.');
          return;
        }
        // "ürünleri göster" gibi sayfa komutları aşağıda; hiçbiri değilse bulunamadı
        if (!matchPage(alternatives, pages)) {
          setPhase('miss');
          setMessage(`“${intent.product.ref}” adında bir ürün ya da kategori bulamadım.`);
          return;
        }
      }

      // 4) Yalnız açma: sayfa mı ürün mü?
      const page = matchPage(alternatives, pages);
      const hits = productsPage ? matchProducts(alternatives, products) : [];
      const full = hits.filter((h) => h.full);
      const top = full[0];
      // Ürün adı sayfa sözcüğünden daha uzun/özelse ürün kazanır ("ev yemeği" > "yemek")
      if (top && (!page || top.chars > page.score)) {
        const rivals = full.filter((h) => h.chars === top.chars);
        return rivals.length === 1 ? launchProduct(top.product) : askPick(rivals);
      }
      if (page) {
        const here = pathname.replace(/\/+$/, '') === page.page.to.replace(/\/+$/, '');
        return goPage(page.page.to, here ? `Zaten ${page.page.label} sayfasındasınız` : `${page.page.label} açılıyor`, here);
      }
      if (hits.length === 1) return launchProduct(hits[0].product);
      if (hits.length > 1) return askPick(hits);

      miss(productsPage ? 'Bu adla bir sayfa ya da kayıt bulamadım.' : 'Hangi sayfayı istediğinizi anlayamadım.');
    },
    [
      askConfirm,
      askPick,
      barcodePage,
      close,
      confirmAction,
      goPage,
      groupsPage,
      handleForm,
      launch,
      launchGroup,
      launchProduct,
      navigate,
      pages,
      pathname,
      perform,
      productsPage,
      showAnswer,
    ],
  );

  const listen = useCallback(
    (mode: ListenMode = 'command') => {
      if (!Ctor) return;
      // Telefon kendi okumasını komut sanmasın: devam dinlemeleri okuma bitince başlar
      if (mode === 'command') hush();
      else if (isSpeaking()) {
        // Okuma takılırsa (bazı cihazlarda bitiş haberi gelmez) en çok 8 sn beklenir
        if (!speechSince.current) speechSince.current = Date.now();
        if (Date.now() - speechSince.current < 8000) {
          later(() => listenRef.current(mode), 250);
          return;
        }
        hush();
      }
      speechSince.current = 0;
      stop();
      quiet.current = mode === 'pick' || mode === 'more';
      soft.current = mode === 'soft';
      setSavingSoon(false);
      if (mode === 'form' || mode === 'soft') {
        const target = getVoiceForm();
        if (!target) return;
        clearTimers();
        picking.current = [];
        pending.current = null;
        inForm.current = true;
        setFormMode(true);
        setFormKind(target.kind);
        setFormTitle(target.title());
        setHost(target.host?.() || null);
        setApplied([]);
        setSummary(null);
        setTicket(null);
        setPlan([]);
        setChoices([]);
      }
      if (mode === 'command') {
        inForm.current = false;
        pending.current = null;
        setFormMode(false);
        setHost(null);
        clearTimers();
        picking.current = [];
        setChoices([]);
        setSummary(null);
        setAnswer(null);
        action.current = null;
        setTicket(null);
        setPlan([]);
        if (productsPage) {
          void loadProducts().then((list) => {
            const short = list.filter((p) => p.isActive && p.name.length <= 16);
            const pick = short[Math.floor(Math.random() * short.length)];
            if (pick) setSample(pick.name);
          });
        }
        if (groupsPage) void loadGroups();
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
        if (soft.current && e.error === 'no-speech') return close();
        setPhase('error');
        setMessage(ERRORS[e.error] || 'Ses tanıma şu an çalışmadı.');
      };
      r.onend = () => {
        if (rec.current !== r) return;
        rec.current = null;
        setPickOn(false);
        if (quiet.current) return;
        if (soft.current && !heard.current) return close();
        if (!heard.current) {
          setPhase('miss');
          setMessage('Sesinizi duyamadım.');
        }
      };
      rec.current = r;
      if (mode === 'command' || mode === 'form' || mode === 'soft') {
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
    [Ctor, close, groupsPage, handle, later, productsPage, stop],
  );
  listenRef.current = listen;

  // Escape paneli kapatır. Pencere açıkken tuş pencereye ulaşmaz (yalnız panel kapanır).
  useEffect(() => {
    if (phase === 'idle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (inForm.current || formMode) {
        e.preventDefault();
        e.stopPropagation();
      }
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, formMode, close]);
  // Penceredeki mikrofon düğmesi
  useEffect(() => onVoiceListenRequest(() => listenRef.current('form')), []);
  // Pencere açılınca bekleyen komut uygulanır; pencere kapanınca onun paneli de kapanır
  useEffect(
    () =>
      watchVoiceForm(() => {
        const target = getVoiceForm();
        if (!target) {
          if (inForm.current && !pending.current) close();
          return;
        }
        const waiting = pending.current;
        if (!waiting || waiting.kind !== target.kind) return;
        pending.current = null;
        inForm.current = true;
        setFormKind(target.kind);
        // Pencerenin açılış hareketi bitsin; alanlar ondan sonra sırayla dolsun
        later(() => {
          setHost(target.host?.() || null);
          if (target.summary) {
            setFormTitle(target.title());
            awaitSummary(target);
          } else if (hasWork(waiting.command)) applyCommand(target, waiting.command);
          else listenRef.current('soft');
        }, 420);
      }),
    [applyCommand, awaitSummary, close, later],
  );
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

  if (!Ctor || !prefs.enabled) return null;
  const listening = phase === 'listening';
  const resting = phase === 'idle' || phase === 'miss' || phase === 'error';
  const status = {
    idle: '',
    listening: 'Dinliyorum',
    done: 'Anladım',
    found: ticket?.isNew ? 'Hazırlıyorum' : 'Buldum',
    pick: `${choices.length} ürün buldum`,
    applied: 'Doldurdum',
    confirm: summary?.choices.length === 1 ? 'Onayınızı bekliyorum' : 'Seçiminizi bekliyorum',
    answer: 'Cevap',
    miss: 'Tekrar deneyin',
    error: 'Olmadı',
  }[phase];

  const mic = (
    <button
      type="button"
      className={`vnav-mic${listening || pickOn ? ' is-listening' : ''}${hidden && phase === 'idle' ? ' is-hidden' : ''}`}
      aria-label={resting ? 'Sesli komut: sayfa ya da kayıt adını söyleyin' : 'Sesli komutu kapat'}
      aria-pressed={listening || pickOn}
      onClick={() => (resting ? listen() : close())}
    >
      <span className="vnav-mic__ring" aria-hidden="true" />
      <span className="vnav-mic__ring vnav-mic__ring--2" aria-hidden="true" />
      {resting ? <Mic size={21} strokeWidth={2.1} /> : <MicOff size={21} strokeWidth={2.1} />}
    </button>
  );

  const panel = phase !== 'idle' && (
    <section
      className={`vnav-panel is-${phase}${pickOn ? ' is-hearing' : ''}${formMode ? ' is-form' : ''}`}
      role="dialog"
      aria-label="Sesli komut"
      aria-live="polite"
    >
      <header className="vnav-panel__head">
        <span className="vnav-panel__status">
          <i aria-hidden="true" />
          {status}
        </span>
        {speechSupported() && (
          <button
            type="button"
            className={`vnav-panel__sound${prefs.speak ? ' is-on' : ''}`}
            aria-label={prefs.speak ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'}
            aria-pressed={prefs.speak}
            onClick={() => setVoicePrefs({ speak: !prefs.speak })}
          >
            {prefs.speak ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        )}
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

      {phase === 'found' && ticket ? (
        text && (
          <p className="vnav-panel__heard">
            “
            {markProductWords(text, ticket.title).map((w, i) => (
              <span key={i}>
                {i > 0 && ' '}
                {w.hit ? <mark>{w.word}</mark> : w.word}
              </span>
            ))}
            ”
          </p>
        )
      ) : phase === 'pick' || phase === 'applied' || phase === 'confirm' || phase === 'answer' ? (
        text && <p className="vnav-panel__heard">“{text}”</p>
      ) : (
        <p className={`vnav-panel__text${text ? '' : ' is-empty'}`}>
          {text ? `“${text}”` : listening ? (formMode ? 'Ne değiştirelim?' : 'Sayfa, ürün ya da kategori adını söyleyin…') : ''}
        </p>
      )}

      {phase === 'found' && ticket && (
        <article className={`vnav-ticket${ticket.isNew ? ' is-new' : ''}`}>
          <span className="vnav-ticket__halo" aria-hidden="true" />
          <Thumb name={ticket.title} image={ticket.imageUrl} size="lg" isNew={ticket.isNew} badge={ticket.badge} />
          <div className="vnav-ticket__body">
            <small>{ticket.kicker}</small>
            <strong>{ticket.title}</strong>
            {(ticket.price || ticket.meta || ticket.hidden) && (
              <span className="vnav-ticket__meta">
                {ticket.price && <span className="vnav-price">{ticket.price}</span>}
                {ticket.meta && <span className="vnav-ticket__off">{ticket.meta}</span>}
                {ticket.hidden && <span className="vnav-ticket__off">Menüde gizli</span>}
              </span>
            )}
          </div>
          {plan.length > 0 && <FillRows rows={plan} plan />}
          <div className="vnav-ticket__go" style={{ ['--open' as string]: `${OPEN_DELAY}ms` }}>
            <span>
              {ticket.badge
                ? 'Önizleme hazırlanıyor'
                : plan.length
                  ? 'Açıp dolduruyorum'
                  : ticket.isNew
                    ? 'Yeni kayıt açılıyor'
                    : 'Düzenleme açılıyor'}
            </span>
            <i aria-hidden="true" />
          </div>
        </article>
      )}

      {phase === 'pick' && (
        <>
          <ol className="vnav-choices">
            {choices.map((hit, i) => (
              <li key={hit.product.id} style={{ ['--n' as string]: i }}>
                <button type="button" onClick={() => launchProduct(hit.product, pickCommand.current)}>
                  <span className="vnav-choices__no" aria-label={ORDINALS[i]}>
                    {i + 1}
                  </span>
                  <Thumb name={hit.product.name} image={hit.product.imageUrl} size="sm" />
                  <span className="vnav-choices__name">
                    <strong>{hit.product.name}</strong>
                    <small>{hit.product.groupName}</small>
                  </span>
                  <span className="vnav-price vnav-price--sm">{formatMoney(hit.product.price, hit.product.currency)}</span>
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
          <FillRows rows={applied} />
          {savingSoon ? (
            <div className="vnav-pick-hint is-on">{message}</div>
          ) : pickOn ? (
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

      {phase === 'confirm' && summary && (
        <>
          <div className="vnav-sum">
            <strong className="vnav-sum__title">{summary.title}</strong>
            {summary.lines.length > 0 && (
              <p className="vnav-sum__lines">
                {summary.lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            )}
            {summary.samples.length > 0 && (
              <ul className="vnav-sum__samples">
                {summary.samples.map((row, i) => (
                  <li key={row.name + i} style={{ ['--n' as string]: i }}>
                    <span>{row.name}</span>
                    <s>{row.from}</s>
                    <b>{row.to}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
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
          ) : summary.choices.length ? (
            <>
              {message !== summary.prompt && <p className="vnav-sum__note">{message}</p>}
              <div className="vnav-form-actions">
                <button type="button" className="vnav-panel__retry vnav-panel__retry--soft" onClick={() => listen('more')}>
                  <Mic size={15} aria-hidden="true" /> Söyle
                </button>
                {summary.choices.map((choice) => (
                  <button key={choice.say} type="button" className="vnav-save" onClick={() => choose(choice.say)}>
                    {choice.label === 'Onayla' && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                    {choice.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="vnav-sum__note">{summary.prompt}</p>
          )}
        </>
      )}

      {phase === 'answer' && answer && (
        <>
          <div className="vnav-sum vnav-sum--answer">
            <strong className="vnav-sum__title">{answer.title}</strong>
            {answer.lines.length > 0 && (
              <p className="vnav-sum__lines">
                {answer.lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            )}
          </div>
          {answer.items.length > 0 && (
            <ol className="vnav-choices vnav-choices--plain">
              {answer.items.map((row, i) => {
                const body = (
                  <>
                    <Thumb name={row.name} image={row.product?.imageUrl} size="sm" />
                    <span className="vnav-choices__name">
                      <strong>{row.name}</strong>
                      <small className={row.product ? '' : 'is-wrap'}>{row.meta}</small>
                    </span>
                  </>
                );
                const product = row.product;
                return (
                  <li key={row.key} style={{ ['--n' as string]: i }}>
                    {product ? (
                      <button type="button" onClick={() => launchProduct(product)}>
                        {body}
                      </button>
                    ) : (
                      <div className="vnav-choices__row">{body}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          <div className="vnav-form-actions">
            <button type="button" className="vnav-panel__retry vnav-panel__retry--soft" onClick={() => listen()}>
              <Mic size={15} aria-hidden="true" /> Başka soru
            </button>
          </div>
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
            <button type="button" className="vnav-panel__retry" onClick={() => listen(inForm.current ? 'form' : 'command')}>
              <RotateCcw size={16} aria-hidden="true" /> Tekrar dinle
            </button>
          </div>
        </>
      )}

      {formMode && (listening || phase === 'miss') && (
        <div className="vnav-panel__examples">
          <span>Söyleyebilecekleriniz</span>
          {FORM_EXAMPLES[formKind].map((example) => (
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
          {productsPage && <em>Tek cümlede de olur: “lattenin fiyatını 120 yap”</em>}
          {productsPage && <em>Toplu: “sıcak içeceklere yüzde 10 zam yap”, “tatlıları menüde gizle”</em>}
          {productsPage && <em>Soru: “kaç ürün gizli”, “sipariş geldi mi”, “masa 1 ne istedi”</em>}
        </div>
      )}
      {listening && <small className="vnav-panel__note">Ses, tarayıcınızın tanıma hizmetiyle yazıya çevrilir.</small>}
    </section>
  );

  return (
    <>
      {createPortal(mic, document.body)}
      {panel && createPortal(panel, formMode && host ? host : document.body)}
    </>
  );
}
