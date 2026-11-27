import {Suspense} from 'react';
import {GuardianDonationsPanel} from '@/components/guardian/GuardianDonationsPanel';

export default function Page() {
  return (
    <Suspense>
      <GuardianDonationsPanel />
    </Suspense>
  );
}
