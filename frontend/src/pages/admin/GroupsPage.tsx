import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FolderPlus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { useSearchParams } from 'react-router-dom';
import { api, imageUrl } from '@/lib/api';
import { getActiveLanguages, type AdminLanguage } from '@/lib/languages';
import { Button, PageHeading, Spinner } from '@/components/ui';
import { AdminListPager } from '@/components/AdminListPager';
import GroupModal, { type GroupFormState } from '@/components/GroupModal';
import GroupProductsModal from '@/components/GroupProductsModal';
import GroupAssignDialog from '@/components/admin/groups/GroupAssignDialog';
import { useImageBackground } from '@/components/admin/ImageBackgroundProvider';
import GroupListRow from '@/components/admin/groups/GroupListRow';
import GroupsDialog from '@/components/admin/groups/GroupsDialog';
import GroupFilters from '@/components/admin/groups/GroupFilters';
import AdminToast from '@/components/admin/AdminToast';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { AdminGroup as Group } from '@/components/admin/groups/types';
import '@/components/admin/groups/groups.css';
import { onVoiceChange } from '@/lib/voiceActions';

const emptyForm: GroupFormState = {
  translations: {},
  isActive: true,
};
const SWIPE_HINT_KEY = 'ag_swipe_hint_v1';
const byOrder = (a: Group, b: Group) =>
  a.sortOrder - b.sortOrder || a.id - b.id;
type Status = 'all' | 'active' | 'passive';
type Notice = { error: boolean; text: string } | null;

export default function GroupsPage() {
  const { prepare: prepareImages } = useImageBackground();
  const [groups, setGroups] = useState<Group[]>([]);
  const [languages, setLanguages] = useState<AdminLanguage[]>([]);
  const [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState<Status>('all');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<Notice>(null),
    [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(
    null,
  );
  const [editing, setEditing] = useState<Group | null>(null);
  const [form, setForm] = useState<GroupFormState>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null),
    [imagePreview, setImagePreview] = useState<string | null>(null),
    [imageRemoved, setImageRemoved] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [productsGroup, setProductsGroup] = useState<Group | null>(null),
    [assignGroup, setAssignGroup] = useState<Group | null>(null),
    [deleteTarget, setDeleteTarget] = useState<Group | null>(null);
  const mobile = useMediaQuery('(max-width: 767px)');
  // Mobilde ilk ziyarette ilk satır kısaca sağa-sola kıpırdar: kaydırılabildiğini öğretir
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (!mobile || loading || !groups.length) return;
    try {
      if (localStorage.getItem(SWIPE_HINT_KEY)) return;
      localStorage.setItem(SWIPE_HINT_KEY, '1');
    } catch {
      return;
    }
    setPeek(true);
    const t = window.setTimeout(() => setPeek(false), 2600);
    return () => window.clearTimeout(t);
  }, [mobile, loading, groups.length]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const load = useCallback(async () => {
    const [first, langs] = await Promise.all([
      api<{ data: Group[]; pagination?: { total: number } }>(
        '/api/admin/groups?limit=200',
      ),
      api<AdminLanguage[]>('/api/admin/languages'),
    ]);
    const result = [...first.data];
    for (let next = 2; result.length < (first.pagination?.total || 0); next++) {
      const batch = await api<{ data: Group[] }>(
        `/api/admin/groups?limit=200&page=${next}`,
      );
      if (!batch.data.length) break;
      result.push(...batch.data);
    }
    setGroups(result);
    setLanguages(getActiveLanguages(langs));
    setLoadError('');
  }, []);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Kategoriler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    void reload();
  }, [reload]);
  // Sesle kategori gizlenince/gösterilince ya da ürün taşınınca liste yenilenir
  useEffect(() => onVoiceChange('groups', () => void load().catch(() => {})), [load]);
  useEffect(() => {
    if (!imageFile) {
      setImagePreview(editing?.imageUrl && !imageRemoved ? imageUrl(editing.imageUrl) : null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, editing, imageRemoved]);
  useEffect(() => setPage(1), [search, status]);
  const matches = useCallback(
    (g: Group) => {
      const q = search.trim().toLocaleLowerCase('tr');
      return (
        (!q ||
          [
            g.name,
            ...g.translations.map((t) => t.name),
          ].some((name) => name.toLocaleLowerCase('tr').includes(q))) &&
        (status === 'all' || g.isActive === (status === 'active'))
      );
    },
    [search, status],
  );
  const filtered = useMemo(() => groups.filter(matches).sort(byOrder), [groups, matches]);
  const filtering = Boolean(search.trim() || status !== 'all');
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  function begin() {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  }
  function end() {
    busyRef.current = false;
    setBusy(false);
  }
  function error(e: unknown, fallback: string) {
    setNotice({ error: true, text: e instanceof Error ? e.message : fallback });
  }
  function openForm(group: Group | null) {
    setEditing(group);
    setFormError('');
    setImageFile(null);
    setImageRemoved(false);
    setForm(
      group
        ? {
            translations: Object.fromEntries(
              group.translations.map((t) => [t.languageCode, t.name]),
            ),
            isActive: group.isActive,
          }
        : emptyForm,
    );
    setModalMode(group ? 'edit' : 'create');
  }
  // Derin bağlantı: ?edit=ID ya da ?new=1 (sesli komut buradan açar). Adres bir kez okunur.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (loading) return;
    const edit = params.get('edit'),
      create = params.get('new') === '1';
    if (!edit && !create) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('edit');
        next.delete('new');
        return next;
      },
      { replace: true },
    );
    if (busyRef.current) return;
    if (create) return openForm(null);
    const group = groups.find((g) => g.id === Number(edit));
    if (group) openForm(group);
    else setNotice({ error: true, text: 'Kategori bulunamadı.' });
    // openForm her çizimde yeniden oluşur; yalnız adres ve yükleme durumu tetikler
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, params]);
  async function toggle(group: Group) {
    if (!begin()) return;
    setGroups((list) =>
      list.map((g) =>
        g.id === group.id ? { ...g, isActive: !group.isActive } : g,
      ),
    );
    try {
      const updated = await api<Group>(`/api/admin/groups/${group.id}/toggle`, {
        method: 'PATCH',
      });
      setGroups((list) =>
        list.map((g) =>
          g.id === group.id ? { ...g, isActive: updated.isActive } : g,
        ),
      );
      setNotice({
        error: false,
        text: `${group.name} ${updated.isActive ? 'menüde gösteriliyor.' : 'menüde gizlendi.'}`,
      });
    } catch (e) {
      setGroups((list) =>
        list.map((g) =>
          g.id === group.id ? { ...g, isActive: group.isActive } : g,
        ),
      );
      error(e, 'Görünürlük değiştirilemedi.');
    } finally {
      end();
    }
  }
  function validateImage(file: File) {
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024)
      throw new Error('En fazla 5 MB boyutunda bir görsel seçin.');
  }
  async function upload(id: number, file: File) {
    validateImage(file);
    const body = new FormData();
    body.append('image', file);
    return api<Group>(`/api/admin/groups/${id}/image`, {
      method: 'POST',
      body,
    });
  }
  async function quickImage(group: Group, chosen: File) {
    const prepared = await prepareImages([chosen], { subject: 'Kategori görseli' });
    if (!prepared || !begin()) return;
    try {
      const updated = await upload(group.id, prepared[0]);
      setGroups((list) =>
        list.map((g) =>
          g.id === group.id ? { ...g, imageUrl: updated.imageUrl } : g,
        ),
      );
      setNotice({ error: false, text: `${group.name} görseli kaydedildi.` });
    } catch (e) {
      error(e, 'Görsel yüklenemedi.');
    } finally {
      end();
    }
  }
  async function saveForm() {
    if (!begin()) return;
    setFormError('');
    try {
      const primary = languages.find((l) => l.code === 'tr') || languages[0];
      if (!primary || !form.translations[primary.code]?.trim())
        throw new Error('Kategori adını yazın.');
      if (imageFile) validateImage(imageFile);
      const translations = languages.map((l) => ({
        languageId: l.id,
        name: form.translations[l.code]?.trim() || '',
      }));
      const saved = await api<Group>(
        editing ? `/api/admin/groups/${editing.id}` : '/api/admin/groups',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify({
            translations,
            isActive: form.isActive,
            ...(editing && imageRemoved && !imageFile ? { imageUrl: null } : {}),
          }),
        },
      );
      // A failed image upload must not create another copy on retry.
      setEditing(saved);
      setModalMode('edit');
      setGroups((list) =>
        list.some((g) => g.id === saved.id)
          ? list.map((g) => (g.id === saved.id ? { ...saved, sefimLocked: g.sefimLocked } : g))
          : [...list, saved],
      );
      if (imageFile) await upload(saved.id, imageFile);
      await load();
      setModalMode(null);
      setImageFile(null);
      setNotice({ error: false, text: 'Kategori kaydedildi.' });
    } catch (e) {
      setFormError(
        e instanceof Error
          ? e.message
          : 'Kaydedilemedi. Bilgileriniz korunuyor.',
      );
    } finally {
      end();
    }
  }
  async function reorder(activeId: number, overId: number) {
    const active = groups.find((g) => g.id === activeId),
      over = groups.find((g) => g.id === overId);
    if (
      !active ||
      !over ||
      active.id === over.id ||
      !begin()
    )
      return;
    const previous = [...groups].sort(byOrder);
    const ordered = arrayMove(
      previous,
      previous.findIndex((g) => g.id === activeId),
      previous.findIndex((g) => g.id === overId),
    ).map((g, i) => ({ ...g, sortOrder: i + 1 }));
    const map = new Map(ordered.map((g) => [g.id, g.sortOrder]));
    setGroups((list) =>
      list.map((g) =>
        map.has(g.id) ? { ...g, sortOrder: map.get(g.id)! } : g,
      ),
    );
    try {
      await api('/api/admin/groups/reorder/bulk', {
        method: 'PUT',
        body: JSON.stringify({
          items: ordered.map(({ id, sortOrder }) => ({ id, sortOrder })),
        }),
      });
      setNotice({ error: false, text: 'Menü sırası kaydedildi.' });
    } catch (e) {
      const old = new Map(previous.map((g) => [g.id, g.sortOrder]));
      setGroups((list) =>
        list.map((g) =>
          old.has(g.id) ? { ...g, sortOrder: old.get(g.id)! } : g,
        ),
      );
      error(e, 'Sıralama kaydedilemedi.');
    } finally {
      end();
    }
  }
  function dragEnd({ active, over }: DragEndEvent) {
    if (over) void reorder(Number(active.id), Number(over.id));
  }
  async function remove() {
    if (!deleteTarget || !begin()) return;
    try {
      await api(`/api/admin/groups/${deleteTarget.id}`, { method: 'DELETE' });
      setGroups((list) => list.filter((g) => g.id !== deleteTarget.id));
      setDeleteTarget(null);
      setNotice({ error: false, text: 'Kategori silindi.' });
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Kategori silinemedi.');
      error(e, 'Kategori silinemedi.');
    } finally {
      end();
    }
  }
  function clearFilters() {
    setSearch('');
    setStatus('all');
  }
  if (loading) return <Spinner />;
  if (loadError)
    return (
      <section className="ag-page ag-empty" role="alert">
        <h1>Kategoriler yüklenemedi</h1>
        <p>{loadError}</p>
        <Button onClick={() => void reload()}>Tekrar dene</Button>
      </section>
    );
  return (
    <section className="ag-page" aria-label="Kategori yönetimi">
      <PageHeading title="Kategoriler" />
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
      <div className="ag-board">
        <div className="ag-toolbar">
          <label className="ag-search">
            <Search size={19} />
            <input
              aria-label="Kategorilerde ara"
              placeholder="Kategori Ara"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                className="ag-icon"
                aria-label="Aramayı temizle"
                onClick={() => setSearch('')}
              >
                <X size={16} />
              </button>
            )}
          </label>
          <GroupFilters
            status={status}
            onStatusChange={setStatus}
          />
          <Button className="ag-add" onClick={() => openForm(null)} disabled={busy} aria-label="Kategori ekle" title="Kategori ekle">
            <Plus size={20} aria-hidden />
          </Button>
        </div>
        {/* Arama sonucu ayrıca yazılmaz; yalnızca görünürlük filtresi açıkken temizleme satırı */}
        {status !== 'all' && (
          <div className="ag-filter-summary">
            <span>
              {status === 'active' ? 'Yalnızca menüde görünenler' : 'Yalnızca gizlenenler'}
            </span>
            <button onClick={clearFilters}>Temizle</button>
          </div>
        )}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={dragEnd}
        >
          <SortableContext
            items={visible.map((g) => g.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="ag-list">
              {visible.map((group, index) => (
                <GroupListRow
                  key={group.id}
                  group={group}
                  onEdit={openForm}
                  onDelete={(target) => {
                    setNotice(null);
                    setDeleteTarget(target);
                    setDeleteError('');
                  }}
                  onToggle={toggle}
                  onProducts={setProductsGroup}
                  onImage={quickImage}
                  busy={busy}
                  sortable={!filtering}
                  mobile={mobile}
                  peek={peek && index === 0}
                />
              ))}
              {!visible.length && (
                <div className="ag-empty">
                  <FolderPlus size={28} />
                  <h2>
                    {groups.length
                      ? 'Bu aramada kategori yok'
                      : 'Menünüzün ilk başlığını açın'}
                  </h2>
                  <p>
                    {groups.length
                      ? 'Başka bir isim deneyin veya filtreleri temizleyin.'
                      : 'Kahvaltılar, içecekler, tatlılar… İlk grubunuzla başlayın.'}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      groups.length ? clearFilters() : openForm(null)
                    }
                  >
                    {groups.length ? 'Filtreleri temizle' : 'İlk grubu ekle'}
                  </Button>
                </div>
              )}
            </div>
          </SortableContext>
        </DndContext>
        <AdminListPager
          page={safePage}
          pageCount={pageCount}
          total={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      <GroupModal
        open={modalMode !== null}
        mode={modalMode || 'create'}
        languages={languages}
        form={form}
        imagePreview={imagePreview}
        saving={busy}
        error={formError}
        onClose={() => {
          if (!busy) {
            setModalMode(null);
            setImageFile(null);
          }
        }}
        onSave={() => void saveForm()}
        onFormChange={setForm}
        onImageRemove={() => {
          setImageFile(null);
          setImageRemoved(true);
        }}
        onImageChange={(file) => {
          if (!file) return setImageFile(null);
          void prepareImages([file], { subject: 'Kategori görseli' }).then((out) => {
            if (out) setImageFile(out[0]);
          });
        }}
      />
      <GroupProductsModal
        open={Boolean(productsGroup)}
        groupId={productsGroup?.id ?? null}
        groupName={productsGroup?.name || ''}
        onClose={() => setProductsGroup(null)}
        onAssign={() => {
          const g = productsGroup;
          setProductsGroup(null);
          setAssignGroup(g);
        }}
      />
      <GroupAssignDialog
        open={Boolean(assignGroup)}
        group={assignGroup}
        onClose={() => setAssignGroup(null)}
        onDone={(moved) => {
          const name = assignGroup?.name;
          setAssignGroup(null);
          setNotice({
            error: false,
            text: moved
              ? `${moved} ürün ${name} kategorisine eklendi.`
              : 'Seçilen ürünler zaten bu kategoride.',
          });
          void reload();
        }}
      />
      <GroupsDialog
        open={Boolean(deleteTarget)}
        title="Bu kategoriyi silelim mi?"
        subtitle={deleteTarget?.name}
        busy={busy}
        onClose={() => setDeleteTarget(null)}
      >
        <p className="ag-delete-copy">
          Bu işlem geri alınamaz. İçinde ürün bulunan kategoriler
          silinemez; önce onları taşıyın veya kaldırın.
        </p>
        {deleteError && (
          <p role="alert" className="ag-form-error">
            {deleteError}
          </p>
        )}
        <div className="ag-form-actions">
          <Button
            className="ag-delete-button"
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? 'Siliniyor…' : 'Kategoriyi sil'}
          </Button>
        </div>
      </GroupsDialog>
    </section>
  );
}
