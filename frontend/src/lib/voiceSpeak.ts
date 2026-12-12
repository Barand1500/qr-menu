/**
 * Sesli komut ayarları (bu cihazda saklanır) ve sesli yanıt.
 * - enabled: telefondaki mikrofon düğmesi görünsün mü
 * - speak: panel cevaplarını yüksek sesle okusun mu
 * Ayarlar Ayarlar › Sesli komut bölümünden, sesli yanıt ayrıca paneldeki hoparlör düğmesinden değişir.
 */
import { useSyncExternalStore } from 'react';

export type VoicePrefs = { enabled: boolean; speak: boolean };

const KEY = 'voice_prefs_v1';
const DEFAULTS: VoicePrefs = { enabled: true, speak: true };
const listeners = new Set<() => void>();
let current: VoicePrefs = read();

function read(): VoicePrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<VoicePrefs>;
    return {
      enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULTS.enabled,
      speak: typeof raw.speak === 'boolean' ? raw.speak : DEFAULTS.speak,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function getVoicePrefs(): VoicePrefs {
  return current;
}
export function setVoicePrefs(patch: Partial<VoicePrefs>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* gizli sekme: yalnız bu oturumda geçerli */
  }
  if (!current.speak) hush();
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  // Başka sekmede değişirse burada da uygulansın
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = read();
    fn();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}
export function useVoicePrefs(): VoicePrefs {
  return useSyncExternalStore(subscribe, getVoicePrefs, getVoicePrefs);
}

/* ───────────── Sesli yanıt ───────────── */

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

let turkish: SpeechSynthesisVoice | null | undefined;
function turkishVoice(): SpeechSynthesisVoice | null {
  if (turkish) return turkish;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null; // liste henüz yüklenmedi; dil kodu yine tr-TR verilir
  turkish = voices.find((v) => v.lang === 'tr-TR') || voices.find((v) => v.lang.toLowerCase().startsWith('tr')) || null;
  return turkish;
}

/** Ekrandaki yazıyı okunur hâle getirir: tırnaklar, ₺, %, "dk" … */
export function spokenText(text: string): string {
  return text
    .replace(/[“”"«»]/g, '')
    .replace(/%\s*(\d+(?:[.,]\d+)?)/g, 'yüzde $1')
    .replace(/(\d+(?:[.,]\d+)?)\s*₺/g, '$1 lira')
    .replace(/₺\s*(\d+(?:[.,]\d+)?)/g, '$1 lira')
    .replace(/,00\b/g, '')
    .replace(/\b(\d+) dk\b/g, '$1 dakika')
    .replace(/\bkcal\b/g, 'kalori')
    .replace(/…/g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ayar açıksa metni okur; önceki okuma yarıda kesilir. */
export function speak(text: string) {
  if (!current.speak || !speechSupported() || !text.trim()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(spokenText(text));
  utterance.lang = 'tr-TR';
  const voice = turkishVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = 1.05;
  synth.speak(utterance);
}
/** Okuma sürüyor mu? Sürerken mikrofon açılmaz (telefon kendi sesini komut sanmasın). */
export function isSpeaking(): boolean {
  return speechSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
}
export function hush() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
