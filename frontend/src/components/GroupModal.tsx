import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui';
import LanguageTabs from '@/components/LanguageTabs';
import { TranslatableInput } from '@/components/TranslatableField';
import GroupsDialog from '@/components/admin/groups/GroupsDialog';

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
  return (
    <GroupsDialog
      open={open}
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
          <button
            type="button"
            className="ag-form-image"
            onClick={() => fileRef.current?.click()}
          >
            {imagePreview ? (
              <img src={imagePreview} alt="Kategori görseli önizlemesi" />
            ) : (
              <ImagePlus size={30} />
            )}
            <span>
              {imagePreview ? 'Görseli değiştir' : 'Kategoriye bir görsel ekle'}
              <small>İsteğe bağlı · En fazla 5 MB</small>
            </span>
          </button>
          <label className="ag-form-visible">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                onFormChange({ ...form, isActive: e.target.checked })
              }
            />
            Menüde Göster
          </label>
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
