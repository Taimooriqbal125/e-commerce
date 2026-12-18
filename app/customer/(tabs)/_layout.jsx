import AppTabs from '@/components/app-tabs';

const TABS = [
  { name: 'index', label: 'Home', href: '/customer', icon: { sf: 'house.fill', md: 'home' } },
  {
    name: 'explore',
    label: 'Explore',
    href: '/customer/explore',
    icon: { sf: 'magnifyingglass', md: 'search' },
  },
  {
    name: 'cart',
    label: 'Cart',
    href: '/customer/cart',
    icon: { sf: 'cart.fill', md: 'shopping-cart' },
  },
  {
    name: 'orders',
    label: 'Orders',
    href: '/customer/orders',
    icon: { sf: 'list.bullet.rectangle', md: 'receipt-long' },
  },
  {
    name: 'profile',
    label: 'Profile',
    href: '/customer/profile',
    icon: { sf: 'person.fill', md: 'person' },
  },
];

export default function CustomerTabsLayout() {
  return <AppTabs tabs={TABS} />;
}
