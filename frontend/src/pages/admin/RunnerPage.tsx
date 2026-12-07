import { useState } from 'react';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import { useSefimState } from '@/components/admin/SefimIntegration';
import RunnerPanel from '@/components/admin/runner/RunnerPanel';
import { PageHeader } from '@/components/ui';

export default function RunnerPage() {
  const [notice, setNotice] = useState<AdminToastNotice>(null);
  const sefim = useSefimState((text, error = false) => setNotice({ text, error }));

  return (
    <section aria-label="Runner">
      <PageHeader title="Runner" subtitle="Şefim ile menünüz arasındaki köprü" />
      <RunnerPanel h={sefim} />
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
    </section>
  );
}
