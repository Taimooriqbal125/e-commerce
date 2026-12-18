import AppTabs from '@/components/app-tabs';

const TABS = [
  { name: 'index', label: 'Dashboard', href: '/admin', icon: { sf: 'chart.bar.fill', md: 'dashboard' } },
  {
    name: 'orders',
    label: 'Orders',
    href: '/admin/orders',
    icon: { sf: 'list.bullet', md: 'receipt-long' },
  },
  { name: 'menu', label: 'Menu', href: '/admin/menu', icon: { sf: 'fork.knife', md: 'restaurant-menu' } },
  {
    name: 'profile',
    label: 'Profile',
    href: '/admin/profile',
    icon: { sf: 'person.fill', md: 'person' },
  },
];

export default function AdminTabsLayout() {
  return <AppTabs tabs={TABS} />;
}
