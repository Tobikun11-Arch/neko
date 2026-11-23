import {Suspense} from 'react';
import {AnimalsPanel} from '@/components/admin/AnimalsPanel';

export default function Page() {
  return (
    <Suspense>
      <AnimalsPanel />
    </Suspense>
  );
}
