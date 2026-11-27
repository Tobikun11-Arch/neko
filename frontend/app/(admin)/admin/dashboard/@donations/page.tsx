import {Suspense} from 'react';
import {DonationsPanel} from '@/components/admin/DonationsPanel';

export default function Page() {
  return (
    <Suspense>
      <DonationsPanel />
    </Suspense>
  );
}
