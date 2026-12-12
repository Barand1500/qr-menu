import type { PublicReviews } from '@/lib/reviews';
import type { ReactNode } from 'react';
import type { SofraConfig } from '@/lib/sofra';
import type {
  SofraEditing,
  SofraGroup,
  SofraProduct,
  SofraRestaurant,
} from './SofraElements';

export interface SofraShowcaseItem {
  id: number;
  imageUrl?: string | null;
  title1: string;
  title2: string;
}

export interface SofraWelcomeAction {
  id: string;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}
export interface SofraWelcomeMusic {
  on: boolean;
  playing: boolean;
  label: string;
  onToggle: () => void;
  /** Tarayıcı otomatik çalmaya izin vermedi: ilk dokunuşta başlar. */
  blocked?: boolean;
}

export type SofraWelcomeProps = {
  config: SofraConfig;
  restaurant: SofraRestaurant;
  lang: string;
  languages: { code: string; name: string }[];
  onLangChange?: (code: string) => void;
  onEnter?: () => void;
  tableLabel?: string | null;
  /** Masaya özel karşılama: "Bahçe 3'e hoş geldiniz". Verilince başlıktaki masa etiketi yerine görünür. */
  tableGreeting?: string | null;
  /** Aynı cihazdaki son sipariş: "Geçen sefer Latte almıştınız · Yine aynısı?" */
  lastOrder?: {
    lead: string;
    names: string;
    tail: string;
    again: string;
    onAgain: () => void;
  } | null;
  /** Secondary actions (preferences, feedback…). Chips on desktop, one expanding button on mobile. */
  actions?: SofraWelcomeAction[];
  music?: SofraWelcomeMusic;
  extra?: ReactNode;
  /** Google + elle girilen yorumlar (yoksa karşılama değişmez) */
  reviews?: PublicReviews | null;
  entering?: boolean;
  /** Editor-only media snapshot from this business; avoids a separate, inaccurate static layout. */
  previewMedia?: { hero: string; photos: string[]; names: string[] };
} & SofraEditing;

export type SofraMenuProps = {
  config: SofraConfig;
  lang: string;
  restaurant: SofraRestaurant;
  groups: SofraGroup[];
  activeGroup?: number | null;
  onGroupChange?: (id: number | null) => void;
  products: SofraProduct[];
  onProductOpen?: (id: number) => void;
  /** `from` is the pressed element; the cart uses it as the start of its fly animation. */
  onAdd?: (product: SofraProduct, from?: HTMLElement | null) => void;
  search?: string;
  searchSuggestion?: string;
  onSearchChange?: (text: string) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  headerTools?: ReactNode;
  beforeContent?: ReactNode;
  afterContent?: ReactNode;
  stories?: ReactNode;
  showcase?: SofraShowcaseItem[];
} & SofraEditing;
