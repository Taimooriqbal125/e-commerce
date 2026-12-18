import AppTabs from '@/components/app-tabs';

const TABS = [
  {
    name: 'index',
    label: 'Dashboard',
    href: '/super-admin',
    icon: { sf: 'chart.bar.fill', md: 'dashboard' },
  },
  {
    name: 'users',
    label: 'Users',
    href: '/super-admin/users',
    icon: { sf: 'person.2.fill', md: 'group' },
  },
  {
    name: 'restaurants',
    label: 'Restaurants',
    href: '/super-admin/restaurants',
    icon: { sf: 'building.2.fill', md: 'storefront' },
  },
  {
    name: 'reports',
    label: 'Reports',
    href: '/super-admin/reports',
    icon: { sf: 'doc.text.fill', md: 'bar-chart' },
  },
];

export default function SuperAdminTabsLayout() {
  return <AppTabs tabs={TABS} />;
}
