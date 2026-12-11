import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import MenuCustomerProfileModal, {
  type CustomerAccountProps,
} from './MenuCustomerProfileModal';
import CustomerSignIn from './CustomerSignIn';

export default function MenuCustomerAuthModal(props: CustomerAccountProps) {
  const { customer } = useCustomerAuth();
  if (!props.open) return null;
  return customer ? (
    <MenuCustomerProfileModal {...props} />
  ) : (
    <CustomerSignIn
      onClose={props.onClose}
      restaurantId={props.restaurantId}
      restaurantName={props.restaurantName}
      logoUrl={props.logoUrl}
      photos={props.photos}
      lang={props.lang}
    />
  );
}
