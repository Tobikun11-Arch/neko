import {Suspense} from 'react';
import {ReportsPanel} from '@/components/admin/ReportsPanel';

export default function Page() {
  return (
    <Suspense>
      <ReportsPanel />
    </Suspense>
  );
}
