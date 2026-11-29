import {Suspense} from 'react';
import {RescueMapPanel} from '@/components/admin/RescueMapPanel';

export default function Page() {
  return (
    <Suspense>
      <RescueMapPanel />
    </Suspense>
  );
}
