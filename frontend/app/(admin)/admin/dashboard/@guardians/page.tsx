import {Suspense} from 'react';
import {GuardiansPanel} from '@/components/admin/GuardiansPanel';

export default function Page() {
  return (
    <Suspense>
      <GuardiansPanel />
    </Suspense>
  );
}
