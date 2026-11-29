import {Suspense} from 'react';
import {MedicalSchedulePanel} from '@/components/admin/MedicalSchedulePanel';

export default function Page() {
  return (
    <Suspense>
      <MedicalSchedulePanel />
    </Suspense>
  );
}
