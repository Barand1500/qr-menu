import { useManagerContact } from '@/lib/managerContact';
import ManagerMessageSheet from '@/components/public/manager/ManagerMessageSheet';
import { Mail } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMenuSlug } from '@/hooks/useMenuSlug';
import { enteredKey, menuHomePath, menuProductPath } from '@/lib/menuPaths';
import { lastOrderText, readLastOrder, tableGreeting } from '@/lib/tableWelcome';
import GeoLockGate from '@/components/public/GeoLockGate';
import GeoCheckInBridge from '@/components/public/GeoCheckInBridge';
import MaintenanceGate from '@/components/public/MaintenanceGate';
import TableSessionCodeGate from '@/components/public/TableSessionCodeGate';
import type { GeoCoords } from '@/lib/geoLock';
import { MessageCircleHeart, Lightbulb, Salad } from 'lucide-react';
import { api } from '@/lib/api';
import ComplaintBoxModal from '@/components/public/ComplaintBoxModal';
import SuggestionBoxModal from '@/components/public/SuggestionBoxModal';
import PublicSocialLinks from '@/components/public/PublicSocialLinks';
import { usePublicRtl } from '@/hooks/usePublicRtl';
import type { PublicSocialLink } from '@/lib/socialCatalog';
import { welcomeUi } from '@/lib/welcomeUi';
import {
  loadDietaryPrefs,
  preferenceUi,
  saveDietaryPrefs,
  type DietaryPrefs,
} from '@/lib/dietAllergens';
import {
  catalogLabel,
  resolvePrefCatalog,
  storePrefCatalogSession,
  type PrefCatalog,
} from '@/lib/prefCatalog';
import { resolveWelcomeMusic, youtubeEmbedSrc } from '@/lib/welcomeMusic';
import { useReviews } from '@/lib/reviews';
import { SofraWelcomeView } from '@/components/public/sofra/SofraCanvas';
import SofraDialog from '@/components/public/sofra/SofraDialog';
import { normalizeSofraConfig, type SofraConfig } from '@/lib/sofra';
import { pickMenuLang } from '@/lib/menuLang';
import { useTableLabel } from '@/lib/tableContext';

interface WelcomeData {
  restaurant: { id: number; name: string; slug: string; logoUrl?: string | null };
  languages: { code: string; name: string }[];
  welcomeByLang: Record<string, string>;
  welcomeMusicUrl?: string | null;
  theme?: string;
  sofra?: SofraConfig;
  campaign?: { name: string; slug: string; itemCount: number } | null;
  socialLinks?: PublicSocialLink[];
  prefCatalog?: PrefCatalog;
}

export default function PublicWelcomePage() {
  const { slug, error: slugError } = useMenuSlug();

  if (slugError) {
    return (
      <div className="sofra sofra-state">
        <div className="sofra-load-error">
          <p className="welcome-scene__error-title">Menü bulunamadı</p>
          <p className="welcome-scene__error-text">{slugError}</p>
        </div>
      </div>
    );
  }

  if (!slug) {
    return (
      <div className="sofra sofra-state">
        <div>
          <div className="sofra-loading-ring" />
        </div>
      </div>
    );
  }

  return (
    <MaintenanceGate slug={slug}>
      <GeoLockGate slug={slug}>
        {({ coords }) => <PublicWelcomeWithCodeGate slug={slug} coords={coords} />}
      </GeoLockGate>
    </MaintenanceGate>
  );
}

function PublicWelcomeWithCodeGate({
  slug,
  coords,
}: {
  slug: string;
  coords: GeoCoords | null;
}) {
  const [searchParams] = useSearchParams();
  return (
    <TableSessionCodeGate
      slug={slug}
      masa={searchParams.get('masa')}
      grup={searchParams.get('grup')}
    >
      <PublicWelcomePageInner slug={slug} coords={coords} />
    </TableSessionCodeGate>
  );
}

function PublicWelcomePageInner({
  slug,
  coords,
}: {
  slug: string;
  coords: GeoCoords | null;
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tableNo = searchParams.get('masa');
  const groupSlug = searchParams.get('grup');
  const campaignSlug = searchParams.get('kampanya');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [data, setData] = useState<WelcomeData | null>(null);
  const [selectedLang, setSelectedLang] = useState(
    () => localStorage.getItem('menu_lang') || 'tr'
  );
  const tableText = useTableLabel(welcomeUi(selectedLang).table, tableNo, groupSlug);
  const [lastOrder] = useState(() => readLastOrder(slug));
  const [musicOn, setMusicOn] = useState(
    () => localStorage.getItem('menu_music_muted') !== 'true'
  );
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicBlocked, setMusicBlocked] = useState(false);
  const [ytEmbedSrc, setYtEmbedSrc] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [welcomeStep, setWelcomeStep] = useState<'lang' | 'prefs'>('lang');
  const [dietaryPrefs, setDietaryPrefs] = useState<DietaryPrefs>(() => loadDietaryPrefs());
  const [managerOpen, setManagerOpen] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  usePublicRtl(selectedLang);
  const reviews = useReviews(slug, selectedLang);
  const managerContact = useManagerContact(data ? slug : null, data?.sofra?.managerContact);

  useEffect(() => {
    if (tableNo) sessionStorage.setItem('menu_masa', tableNo);
    if (groupSlug) sessionStorage.setItem('menu_grup', groupSlug);
    if (campaignSlug) sessionStorage.setItem('menu_kampanya', campaignSlug);
  }, [tableNo, groupSlug, campaignSlug]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    const welcomeParams = new URLSearchParams();
    if (campaignSlug) welcomeParams.set('kampanya', campaignSlug);
    const welcomeQs = welcomeParams.toString();

    api<WelcomeData>(`/api/menu/${slug}/welcome${welcomeQs ? `?${welcomeQs}` : ''}`)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Menü yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug, campaignSlug]);

  function retryLoad() {
    if (!slug) return;
    setLoading(true);
    setLoadError(null);
    const welcomeParams = new URLSearchParams();
    if (campaignSlug) welcomeParams.set('kampanya', campaignSlug);
    const welcomeQs = welcomeParams.toString();
    api<WelcomeData>(`/api/menu/${slug}/welcome${welcomeQs ? `?${welcomeQs}` : ''}`)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setLoadError('Bağlantı henüz kurulamadı. Lütfen biraz sonra tekrar deneyin.');
        setLoading(false);
      });
  }

  useEffect(() => {
    if (!data) return;
    const resolved = resolveWelcomeMusic(data.welcomeMusicUrl);

    if (resolved.kind === 'youtube') {
      audioRef.current?.pause();
      audioRef.current = null;
      return;
    }

    setYtEmbedSrc(null);
    const sources = resolved.audioSources;
    let sourceIndex = 0;
    const audio = new Audio();
    audio.loop = true;
    audio.volume = 0.28;
    audio.preload = 'auto';

    const loadSource = (index: number) => {
      if (index >= sources.length) return;
      sourceIndex = index;
      audio.src = sources[index];
      audio.load();
    };

    let fade = 0;
    const onPlay = () => {
      setMusicPlaying(true);
      setMusicBlocked(false);
      // sessizden hedef sese yumuşak geçiş
      window.clearInterval(fade);
      audio.volume = 0;
      fade = window.setInterval(() => {
        audio.volume = Math.min(0.28, audio.volume + 0.02);
        if (audio.volume >= 0.28) window.clearInterval(fade);
      }, 120);
    };
    const onPause = () => setMusicPlaying(false);
    const onError = () => loadSource(sourceIndex + 1);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    loadSource(0);
    audioRef.current = audio;

    return () => {
      window.clearInterval(fade);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.pause();
      audioRef.current = null;
    };
  }, [data]);

  // Sofra has no language step: start in the guest's browser language when it is offered.
  useEffect(() => {
    if (!data) return;
    setSelectedLang(pickMenuLang(data.languages));
  }, [data]);

  const tryPlayMusic = useCallback(async () => {
    if (!musicOn || !data) return false;
    const resolved = resolveWelcomeMusic(data.welcomeMusicUrl);

    if (resolved.kind === 'youtube' && resolved.youtubeId) {
      setYtEmbedSrc(youtubeEmbedSrc(resolved.youtubeId));
      setMusicPlaying(true);
      setMusicBlocked(false);
      return true;
    }

    const audio = audioRef.current;
    if (!audio) return false;
    try {
      await audio.play();
      setMusicBlocked(false);
      return true;
    } catch {
      setMusicBlocked(true);
      return false;
    }
  }, [musicOn, data]);

  useEffect(() => {
    if (!data || !musicOn) {
      audioRef.current?.pause();
      setYtEmbedSrc(null);
      setMusicPlaying(false);
      return;
    }
    tryPlayMusic();
    localStorage.setItem('menu_music_muted', 'false');
  }, [data, musicOn, tryPlayMusic]);

  useEffect(() => {
    if (!musicBlocked || !musicOn) return;

    // iPhone/Safari yalnızca tıklama, touchend ve tuş basma gibi "tamamlanmış" kullanıcı hareketini
    // ses izni sayar (pointerdown yetmez). Müzik başlayana kadar her harekette tekrar denenir.
    const unlock = () => {
      void tryPlayMusic();
    };
    const events = ['click', 'touchend', 'pointerup', 'keydown'] as const;
    events.forEach((name) => document.addEventListener(name, unlock, { capture: true, passive: true }));
    return () => events.forEach((name) => document.removeEventListener(name, unlock, { capture: true }));
  }, [musicBlocked, musicOn, tryPlayMusic]);

  function toggleMusic() {
    setMusicOn((v) => {
      const next = !v;
      localStorage.setItem('menu_music_muted', next ? 'false' : 'true');
      if (next) {
        void tryPlayMusic();
      } else {
        audioRef.current?.pause();
        setYtEmbedSrc(null);
        setMusicPlaying(false);
        setMusicBlocked(false);
      }
      return next;
    });
  }

  function toggleWelcomeAllergen(id: string) {
    setDietaryPrefs((prev) => {
      const allergens = prev.allergens.includes(id)
        ? prev.allergens.filter((x) => x !== id)
        : [...prev.allergens, id];
      return { ...prev, allergens };
    });
  }

  function toggleWelcomeDiet(id: string) {
    setDietaryPrefs((prev) => {
      let diets = prev.diets.includes(id)
        ? prev.diets.filter((x) => x !== id)
        : [...prev.diets, id];
      if (id === 'vegan' && !prev.diets.includes('vegan') && !diets.includes('vegetarian')) {
        diets = [...diets, 'vegetarian'];
      }
      return { ...prev, diets };
    });
  }

  function enterMenu(lang: string, prefs?: DietaryPrefs, productId?: number) {
    if (!slug) return;
    const nextPrefs = prefs ?? dietaryPrefs;
    saveDietaryPrefs(nextPrefs);
    if (data?.prefCatalog) storePrefCatalogSession(data.prefCatalog);
    setEntering(true);
    localStorage.setItem('menu_lang', lang);
    sessionStorage.setItem(enteredKey(slug), '1');
    audioRef.current?.pause();
    setYtEmbedSrc(null);
    const qs = searchParams.toString();
    // Sofra plays a full-screen colour wipe before the menu opens.
    setTimeout(
      () => {
        const path = productId ? menuProductPath(productId) : menuHomePath();
        navigate(qs ? `${path}?${qs}` : path);
      },
      820
    );
  }

  const t = welcomeUi(selectedLang);
  const prefUi = preferenceUi(selectedLang);
  const prefCatalog = resolvePrefCatalog(data?.prefCatalog ?? null);

  if (loading && !data) {
    return (
      <div className="sofra sofra-state">
        <div>
          <div className="sofra-loading-ring" />
          <p>{t.loading}</p>
        </div>
      </div>
    );
  }

  if (loadError && !data) {
    return (
      <div className="sofra sofra-state">
        <div className="sofra-load-error">
          <p className="welcome-scene__error-title">{t.connectionFailed}</p>
          <p className="welcome-scene__error-text">{loadError}</p>
          <button type="button" className="sofra-primary" onClick={retryLoad}>
            {t.tryAgain}
          </button>
          {slug && (
            <button
              type="button"
              className="mt-3 min-h-11"
              onClick={() => setComplaintOpen(true)}
            >
              {t.openComplaint}
            </button>
          )}
        </div>
        {slug && (
          <ComplaintBoxModal open={complaintOpen} slug={slug} onClose={() => setComplaintOpen(false)} />
        )}
      </div>
    );
  }

  if (!data) return null;

  const musicLabel =
    musicBlocked && musicOn
      ? t.musicStart
      : musicOn
        ? musicPlaying
          ? t.musicOn
          : t.musicLoading
        : t.musicOff;

  return (
    <>
        <GeoCheckInBridge slug={slug} masa={tableNo} grup={groupSlug} coords={coords} />
        <SofraWelcomeView
          reviews={reviews}
          config={normalizeSofraConfig(data.sofra)}
          restaurant={data.restaurant}
          lang={selectedLang}
          languages={data.languages}
          onLangChange={(code) => {
            setSelectedLang(code);
            localStorage.setItem('menu_lang', code);
          }}
          onEnter={() => enterMenu(selectedLang)}
          entering={entering}
          tableLabel={tableText}
          tableGreeting={tableText ? tableGreeting(tableText, selectedLang) : null}
          lastOrder={(() => {
            const text = lastOrder ? lastOrderText(lastOrder, selectedLang) : null;
            return lastOrder && text
              ? { ...text, onAgain: () => enterMenu(selectedLang, undefined, lastOrder.items[0].productId) }
              : null;
          })()}
          actions={[
            {
              id: 'prefs',
              icon: <Salad size={16} aria-hidden />,
              label: selectedLang === 'en' ? 'Dietary preferences' : 'Tercihlerim',
              onClick: () => setWelcomeStep('prefs'),
            },
            {
              id: 'suggestion',
              icon: <Lightbulb size={16} aria-hidden />,
              label: t.suggestionBox,
              onClick: () => setSuggestionOpen(true),
            },
            {
              id: 'complaint',
              icon: <MessageCircleHeart size={16} aria-hidden />,
              label: selectedLang === 'en' ? 'Complaint Box' : 'Şikayet Kutusu',
              onClick: () => setComplaintOpen(true),
            },
            ...(managerContact.enabled ? [{
              id: 'manager', icon: <Mail size={16} aria-hidden/>,
              label: selectedLang.startsWith('tr') ? 'Yöneticiye Yaz' : 'Write to manager',
              onClick: () => setManagerOpen(true),
            }] : []),
          ]}
          music={
            data.welcomeMusicUrl
              ? { on: musicOn, playing: musicPlaying, label: musicLabel, onToggle: toggleMusic, blocked: musicBlocked }
              : undefined
          }
          extra={
            data.socialLinks?.length ? <PublicSocialLinks links={data.socialLinks} /> : undefined
          }
        />
        {welcomeStep === 'prefs' && (
          <SofraDialog title={prefUi.title} onClose={() => setWelcomeStep('lang')}>
            <p>{prefUi.hint}</p>
            <div className="sofra-prefs-tags">
              {prefCatalog.allergens.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={dietaryPrefs.allergens.includes(item.id)}
                  onClick={() => toggleWelcomeAllergen(item.id)}
                >
                  {catalogLabel(prefCatalog, 'allergen', item.id, selectedLang)}
                </button>
              ))}
              {prefCatalog.diets.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={dietaryPrefs.diets.includes(item.id)}
                  onClick={() => toggleWelcomeDiet(item.id)}
                >
                  {catalogLabel(prefCatalog, 'diet', item.id, selectedLang)}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="sofra-primary"
              onClick={() => {
                saveDietaryPrefs(dietaryPrefs);
                setWelcomeStep('lang');
              }}
            >
              {selectedLang === 'en' ? 'Done' : 'Tamam'}
            </button>
          </SofraDialog>
        )}
        {ytEmbedSrc && (
          <iframe
            className="welcome-scene__yt-audio"
            src={ytEmbedSrc}
            title="Karşılama müziği"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
          />
        )}
        <ManagerMessageSheet open={managerOpen} onClose={() => setManagerOpen(false)} slug={slug} lang={selectedLang} contact={managerContact}/>
        <ComplaintBoxModal
          open={complaintOpen}
          slug={slug}
          onClose={() => setComplaintOpen(false)}
        />
        <SuggestionBoxModal
          open={suggestionOpen}
          slug={slug}
          onClose={() => setSuggestionOpen(false)}
        />
      </>
    );
}
