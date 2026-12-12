import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Mic, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import LanguageTabs from '@/components/LanguageTabs';
import { TranslatableInput } from '@/components/TranslatableField';
import GroupsDialog from '@/components/admin/groups/GroupsDialog';
import {
  requestVoiceListen,
  setVoiceForm,
  voiceSupported,
  switchText,
  type AppliedChange,
} from '@/lib/voiceForm';

export interface GroupFormState {
  translations: Record<string, string>;
  isActive: boolean;
}
interface Language {
  id: number;
  code: string;
  name: string;
}
interface GroupModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  languages: Language[];
  form: GroupFormState;
  imagePreview?: string | null;
  saving?: boolean;
  error?: string;
  onClose: () => void;
  onSave: () => void;
  onFormChange: (form: GroupFormState) => void;
  onImageChange: (file: File | null) => void;
  onImageRemove: () => void;
}
export default function GroupModal({
  open,
  mode,
  languages,
  form,
  imagePreview,
  saving,
  error,
  onClose,
  onSave,
  onFormChange,
  onImageChange,
  onImageRemove,
}: GroupModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const sorted = [...languages].sort((a, b) =>
    a.code === 'tr' ? -1 : b.code === 'tr' ? 1 : 0,
  );
  const [activeLang, setActiveLang] = useState('tr');
  useEffect(() => {
    if (open)
      setActiveLang(
        languages.find((l) => l.code === 'tr')?.code ||
          languages[0]?.code ||
          'tr',
      );
  }, [open, languages]);
  const formRef = useRef<HTMLFormElement>(null);
  // Yeni kategoride açılır açılmaz ad alanına odaklan; yazılan ad başlıkta canlı görünür
  useEffect(() => {
    if (!open || mode !== 'create') return;
    const id = requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLInputElement>('input:not([type]), input[type="text"]')?.focus(),
    );
    return () => cancelAnimationFrame(id);
  }, [open, mode]);
  const current = sorted.find((l) => l.code === activeLang) || sorted[0];

  // Sesli komut (telefon): "adını tatlılar yap", "menüde gizle", "kaydet". Kategori penceresi
  // tarayıcının üst katmanında açıldığından panel pencerenin içine çizilir (host).
  const [canVoice] = useState(voiceSupported);
  const latest = useRef({ form, onFormChange, onSave, saving, error });
  latest.current = { form, onFormChange, onSave, saving, error };
  useEffect(() => {
    if (!open || !canVoice) return;
    setVoiceForm({
      kind: 'group',
      host: () => formRef.current?.closest('dialog') || null,
      title: () => latest.current.form.translations.tr?.trim() || 'Yeni kategori',
      groups: () => [],
      apply: (changes) => {
        let next = latest.current.form;
        const applied: AppliedChange[] = [];
        for (const change of changes) {
          if (change.field === 'name') {
            next = { ...next, translations: { ...next.translations, tr: change.value } };
            applied.push({ field: 'name', label: 'Ad', value: change.value });
          } else if (change.field === 'visible') {
            next = { ...next, isActive: change.value };
            applied.push({ field: 'visible', label: 'Menüde', value: switchText('visible', change.value) });
          }
        }
        if (!applied.length) return applied;
        (document.activeElement as HTMLElement | null)?.blur?.();
        latest.current.form = next;
        latest.current.onFormChange(next);
        setActiveLang('tr');
        if (applied.some((a) => a.field === 'name'))
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const input = formRef.current?.querySelector<HTMLInputElement>('input:not([type]), input[type="text"]');
              if (!input) return;
              input.classList.remove('is-voice-filled');
              void input.offsetWidth;
              input.classList.add('is-voice-filled');
              window.setTimeout(() => input.classList.remove('is-voice-filled'), 1800);
            }),
          );
        return applied;
      },
      save: () => !latest.current.saving && latest.current.onSave(),
      status: () => ({ saving: Boolean(latest.current.saving), error: latest.current.error || '' }),
    });
    return () => setVoiceForm(null);
  }, [open, canVoice]);

  return (
    <GroupsDialog
      open={open}
      headerActions={
        canVoice && (
          <button
            type="button"
            className="ag-icon ag-voice"
            aria-label="Sesle düzenle"
            title="Sesle düzenle"
            disabled={saving}
            onClick={requestVoiceListen}
          >
            <Mic size={18} aria-hidden="true" />
          </button>
        )
      }
      title={
        mode === 'edit' ? (
          form.translations.tr?.trim() || 'Kategori'
        ) : (
          <span className={`ag-live-title${form.translations.tr?.trim() ? '' : ' is-empty'}`}>
            {form.translations.tr?.trim() || 'Yeni Kategori'}
            <span className="ag-live-title__caret" aria-hidden="true" />
          </span>
        )
      }
      busy={saving}
      onClose={onClose}
    >
      <form
        ref={formRef}
        className="ag-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!saving) onSave();
        }}
      >
        {error && (
          <p className="ag-form-error" role="alert">
            {error}
          </p>
        )}
        <fieldset disabled={saving} className="ag-form">
          <div className="ag-languages">
            <LanguageTabs
              languages={sorted}
              activeCode={activeLang}
              onChange={setActiveLang}
            />
          </div>
          {current && (
            <TranslatableInput
              key={current.code}
              label="Kategori adı"
              maxLength={200}
              sourceText={form.translations.tr || ''}
              targetLang={current.code}
              value={form.translations[current.code] || ''}
              onChange={(value) =>
                onFormChange({
                  ...form,
                  translations: { ...form.translations, [current.code]: value },
                })
              }
            />
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            aria-label="Kategori görseli seç"
            onChange={(e) => {
              onImageChange(e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />
          {imagePreview ? (
            <div className="ag-media">
              <button
                type="button"
                className="ag-media__img"
                aria-label="Görseli değiştir"
                onClick={() => fileRef.current?.click()}
              >
                <img src={imagePreview} alt="Kategori görseli önizlemesi" />
              </button>
              <button
                type="button"
                className="ag-media__delete"
                aria-label="Görseli kaldır"
                title="Görseli kaldır"
                onClick={onImageRemove}
              >
                <Trash2 size={17} />
              </button>
              <button
                type="button"
                className="ag-media__edit"
                onClick={() => fileRef.current?.click()}
              >
                <Pencil size={14} />
                Değiştir
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="ag-media-add"
              onClick={() => fileRef.current?.click()}
            >
              <span className="ag-media-add__icon">
                <ImagePlus size={24} />
              </span>
              <span className="ag-media-add__label">Kategoriye Görsel Ekle</span>
              <small>İsteğe bağlı · En fazla 5 MB</small>
            </button>
          )}
        </fieldset>
        <div className="ag-form-actions">
          <Button type="submit" disabled={saving || !current}>
            {saving ? 'Kaydediliyor…' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </GroupsDialog>
  );
}
