import { Navigate, useSearchParams } from 'react-router-dom';
import FeedbackInbox from '@/components/admin/feedback/FeedbackInbox';
import type { FeedbackKind } from '@/components/admin/feedback/feedback-model';
import { useAuth } from '@/contexts/AuthContext';
import { adminPath } from '@/lib/adminPath';

export default function ContactFormsPage({ kind }: { kind?: FeedbackKind }) {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  if (loading) return null;

  if (!kind) {
    const category = params.get('kategori');
    const page = category === 'complaint' ? 'sikayet' : category === 'manager' ? 'yonetici' : 'oneri';
    return <Navigate to={adminPath('iletisim-formlari', page)} replace />;
  }
  if (kind === 'manager' && user?.role !== 'admin') {
    return <Navigate to={adminPath('iletisim-formlari', 'oneri')} replace />;
  }
  return <FeedbackInbox kind={kind} />;
}
