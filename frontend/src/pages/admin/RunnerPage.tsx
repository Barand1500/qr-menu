import { useState } from 'react';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import { SefimPanel, useSefimState } from '@/components/admin/SefimIntegration';
import { PageHeader } from '@/components/ui';

export default function RunnerPage() {
  const [notice, setNotice] = useState<AdminToastNotice>(null);
  const sefim = useSefimState((text, error = false) => setNotice({ text, error }));

  return (
    <section className="sf-runner-page" aria-label="Runner">
      <PageHeader title="Runner" />
      <SefimPanel h={sefim} />
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
    </section>
  );
}
