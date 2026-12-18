import AppTabs from '@/components/app-tabs';

const TABS = [
  { name: 'index', label: 'Home', href: '/rider', icon: { sf: 'house.fill', md: 'home' } },
  {
    name: 'deliveries',
    label: 'Deliveries',
    href: '/rider/deliveries',
    icon: { sf: 'shippingbox.fill', md: 'delivery-dining' },
  },
  {
    name: 'earnings',
    label: 'Earnings',
    href: '/rider/earnings',
    icon: { sf: 'dollarsign.circle.fill', md: 'payments' },
  },
  {
    name: 'profile',
    label: 'Profile',
    href: '/rider/profile',
    icon: { sf: 'person.fill', md: 'person' },
  },
];

export default function RiderTabsLayout() {
  return <AppTabs tabs={TABS} />;
}
