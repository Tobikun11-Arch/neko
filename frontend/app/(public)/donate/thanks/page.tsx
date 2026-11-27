import {Suspense} from 'react';
import {DonationThanks} from './DonationThanks';

export const metadata = {title: 'Thank you · Neko'};

export default function Page() {
  return (
    <Suspense>
      <DonationThanks />
    </Suspense>
  );
}
