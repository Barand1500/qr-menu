import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Mic, MicOff, RotateCcw, X } from 'lucide-react';
import { isCancel, matchPage, type VoicePage } from '@/lib/voiceNav';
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

type Phase = 'idle' | 'listening' | 'done' | 'miss' | 'error';

const ERRORS: Record<string, string> = {
  'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.',
  'service-not-allowed': 'Bu tarayıcıda ses tanıma kapalı.',
  'no-speech': 'Sesinizi duyamadım.',
  'audio-capture': 'Mikrofon bulunamadı.',
  network: 'Ses tanıma için internet bağlantısı gerekiyor.',
};
const EXAMPLES = ['Ürünleri aç', 'Kategorilere git', 'Vitrin görselleri'];

/**
 * Telefon: sesli gezinme düğmesi ve dinleme paneli (1. aşama: sayfa açma).
 * Düğmeye basınca dinler; söylenen sayfa bulunursa kısa onayla açılır.
 * Ses tanımayı desteklemeyen tarayıcılarda (ör. Firefox) hiç görünmez.
 */
export default function VoiceNav({ pages, hidden }: { pages: VoicePage[]; hidden: boolean }) {
  const Ctor = useMemo(recognitionCtor, []);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>('idle');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const rec = useRef<Recognition | null>(null);
  const heard = useRef(false);
  const timer = useRef<number>(0);

  const stop = useCallback(() => {
    rec.current?.abort();
    rec.current = null;
  }, []);
  const close = useCallback(() => {
    stop();
    window.clearTimeout(timer.current);
    setPhase('idle');
    setText('');
    setMessage('');
  }, [stop]);

  const handle = useCallback(
    (alternatives: string[]) => {
      heard.current = true;
      if (alternatives.some(isCancel)) return close();
      const found = matchPage(alternatives, pages);
      if (!found) {
        setPhase('miss');
        setMessage('Hangi sayfayı istediğinizi anlayamadım.');
        return;
      }
      const here = pathname.replace(/\/+$/, '') === found.page.to.replace(/\/+$/, '');
      setPhase('done');
      setMessage(here ? `Zaten ${found.page.label} sayfasındasınız` : `${found.page.label} açılıyor`);
      navigator.vibrate?.(12);
      timer.current = window.setTimeout(() => {
        if (!here) navigate(found.page.to);
        window.setTimeout(close, 650);
      }, here ? 300 : 420);
    },
    [close, navigate, pages, pathname],
  );

  const listen = useCallback(() => {
    if (!Ctor) return;
    stop();
    window.clearTimeout(timer.current);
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
          handle(alts);
          return;
        }
        live += res[0]?.transcript || '';
      }
      setText(live);
    };
    r.onerror = (e) => {
      if (e.error === 'aborted') return;
      heard.current = true;
      setPhase('error');
      setMessage(ERRORS[e.error] || 'Ses tanıma şu an çalışmadı.');
    };
    r.onend = () => {
      if (rec.current !== r) return;
      rec.current = null;
      if (!heard.current) {
        setPhase('miss');
        setMessage('Sesinizi duyamadım.');
      }
    };
    rec.current = r;
    setText('');
    setMessage('');
    setPhase('listening');
    navigator.vibrate?.(8);
    try {
      r.start();
    } catch {
      setPhase('error');
      setMessage('Ses tanıma başlatılamadı.');
    }
  }, [Ctor, handle, stop]);

  // Escape kapatır; sayfadan çıkınca dinleme biter
  useEffect(() => {
    if (phase === 'idle') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, close]);
  useEffect(() => () => {
    rec.current?.abort();
    window.clearTimeout(timer.current);
  }, []);

  if (!Ctor) return null;
  const listening = phase === 'listening';
  const status =
    phase === 'listening' ? 'Dinliyorum' : phase === 'done' ? 'Anladım' : phase === 'miss' ? 'Tekrar deneyin' : 'Olmadı';

  return (
    <>
      <button
        type="button"
        className={`vnav-mic${listening ? ' is-listening' : ''}${hidden && phase === 'idle' ? ' is-hidden' : ''}`}
        aria-label={listening ? 'Dinlemeyi durdur' : 'Sesli komut: sayfa adını söyleyin'}
        aria-pressed={listening}
        onClick={() => (listening ? close() : listen())}
      >
        <span className="vnav-mic__ring" aria-hidden="true" />
        <span className="vnav-mic__ring vnav-mic__ring--2" aria-hidden="true" />
        {listening ? <MicOff size={21} strokeWidth={2.1} /> : <Mic size={21} strokeWidth={2.1} />}
      </button>

      {phase !== 'idle' && (
        <section className={`vnav-panel is-${phase}`} role="dialog" aria-label="Sesli komut" aria-live="polite">
          <header className="vnav-panel__head">
            <span className="vnav-panel__status">
              <i aria-hidden="true" />
              {status}
            </span>
            <button type="button" className="vnav-panel__close" aria-label="Kapat" onClick={close}>
              <X size={18} />
            </button>
          </header>

          {listening && (
            <div className="vnav-wave" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} style={{ ['--i' as string]: i }} />
              ))}
            </div>
          )}

          <p className={`vnav-panel__text${text ? '' : ' is-empty'}`}>
            {text ? `“${text}”` : listening ? 'Sayfa adını söyleyin…' : ''}
          </p>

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
                <button type="button" className="vnav-panel__retry" onClick={listen}>
                  <RotateCcw size={16} aria-hidden="true" /> Tekrar dinle
                </button>
              </div>
            </>
          )}

          {(listening || phase === 'miss') && (
            <div className="vnav-panel__examples">
              <span>Örneğin</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    stop();
                    setText(example);
                    handle([example]);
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
    </>
  );
}
