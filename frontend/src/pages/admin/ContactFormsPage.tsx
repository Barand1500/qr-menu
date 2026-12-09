import { useCallback, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import FeedbackInbox from '@/components/admin/feedback/FeedbackInbox';
import { useAuth } from '@/contexts/AuthContext';

export default function ContactFormsPage() {
  const { user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const restoreCategoryFocus = useRef(false);
  const categoryRef = useCallback((select: HTMLSelectElement | null) => {
    if (select && restoreCategoryFocus.current) {
      restoreCategoryFocus.current = false;
      select.focus({ preventScroll: true });
    }
  }, []);
  const category = params.get('kategori');
  const canReadManager = user?.role === 'admin';
  if (loading) return null;
  if (category === 'manager' && !canReadManager) return <Navigate to="?kategori=suggestion" replace />;
  const kind = category === 'complaint' || category === 'manager' ? category : 'suggestion';

  return (
    <FeedbackInbox
      key={kind}
      kind={kind}
      canReadManager={canReadManager}
      categoryRef={categoryRef}
      onCategoryChange={(next) => {
        restoreCategoryFocus.current = true;
        setParams({ kategori: next });
      }}
    />
  );
}
