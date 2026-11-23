import {Suspense} from 'react';
import {ApplicationsPanel} from '@/components/admin/ApplicationsPanel';

export default function Page() {
  return (
    <Suspense>
      <ApplicationsPanel />
    </Suspense>
  );
}
