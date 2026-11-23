// Mock data for the public homepage mockup.
// Replace with API data (GraphQL) once the backend modules exist.
// Photos: Unsplash License (free to use) — swap for the shelter's own photos later.

export type AnimalType = 'cat' | 'dog';
export type AnimalStatus = 'available' | 'recovering';

export type Animal = {
  id: string;
  name: string;
  type: AnimalType;
  sex: 'Male' | 'Female';
  age: string;
  status: AnimalStatus;
  photo: string;
  alt: string;
  /** Short handwritten note shown under the polaroid */
  note: string;
  foundIn: string;
  foundOn: string;
  /** Only for recovering animals */
  recoveryNote?: string;
};

const unsplash = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=75`;

export const SHELTER = {
  name: 'Neko',
  fullName: 'Neko Animal Shelter',
  address: 'Blk 4 Lot 12, Sitio Pulo, Brgy. Bagtas, Tanza, Cavite 4108',
  hours: 'Tuesday to Sunday, 9:00 AM – 4:00 PM',
  visits: 'Adoption visits by appointment',
  phone: '0917 000 0000',
  email: 'hello@neko-shelter.example',
  updatedOn: 'Nov 23, 2026'
};

export const ANIMALS: Animal[] = [
  {
    id: 'kape',
    name: 'Kape',
    type: 'cat',
    sex: 'Male',
    age: '~2 yrs',
    status: 'available',
    photo: unsplash('photo-1760618813526-66e940f1d84b'),
    alt: 'Kape, a black cat with yellow eyes, sitting outdoors',
    note: 'Sleeps on the rice sacks. Purrs like a tricycle.',
    foundIn: 'Julugan',
    foundOn: 'Sep 2'
  },
  {
    id: 'bantay',
    name: 'Bantay',
    type: 'dog',
    sex: 'Male',
    age: '~4 yrs',
    status: 'available',
    photo: unsplash('photo-1629555256545-e29db1b05f86'),
    alt: 'Bantay, a brown short-coated aspin, looking at the camera',
    note: 'Walks perfectly on a leash. Scared of thunder.',
    foundIn: 'Amaya',
    foundOn: 'Aug 21'
  },
  {
    id: 'tisay',
    name: 'Tisay',
    type: 'cat',
    sex: 'Female',
    age: '~1 yr',
    status: 'available',
    photo: unsplash('photo-1759239432958-34a6ae1062fc'),
    alt: 'Tisay, a calico cat on a sidewalk looking back',
    note: 'Calico, very talkative. Wants to be the only cat.',
    foundIn: 'Sanja Mayor',
    foundOn: 'Oct 5'
  },
  {
    id: 'mochi',
    name: 'Mochi',
    type: 'cat',
    sex: 'Female',
    age: '~3 yrs',
    status: 'recovering',
    photo: unsplash('photo-1604675223954-b1aabd668078'),
    alt: 'Mochi, an orange and white cat, resting on a concrete floor',
    note: 'Hurt her back leg. Still lets us rub her ears.',
    foundIn: 'Bagtas',
    foundOn: 'Nov 9',
    recoveryNote: 'Waiting for leg surgery'
  },
  {
    id: 'siopao',
    name: 'Siopao',
    type: 'dog',
    sex: 'Female',
    age: '~2 yrs',
    status: 'available',
    photo: unsplash('photo-1636772611113-d44a76913388'),
    alt: 'Siopao, a white dog sitting on a sidewalk next to a pole',
    note: 'Round, white, and always hungry. Good with kids.',
    foundIn: 'Capipisa',
    foundOn: 'Jul 30'
  },
  {
    id: 'pandesal',
    name: 'Pandesal',
    type: 'cat',
    sex: 'Male',
    age: '~5 mos',
    status: 'available',
    photo: unsplash('photo-1622273413883-265d478feda3'),
    alt: 'Pandesal, an orange tabby kitten, lying on the floor',
    note: 'Found in a bakery box. Hence the name.',
    foundIn: 'Paradahan',
    foundOn: 'Oct 18'
  },
  {
    id: 'chico',
    name: 'Chico',
    type: 'dog',
    sex: 'Male',
    age: '~3 yrs',
    status: 'recovering',
    photo: unsplash('photo-1770185584605-95e864143593'),
    alt: 'Chico, a brindle dog standing on a paved road',
    note: 'Treating his skin mange. Tail never stops.',
    foundIn: 'Amaya',
    foundOn: 'Nov 14',
    recoveryNote: 'With our vet until mid-December'
  },
  {
    id: 'bulak',
    name: 'Bulak',
    type: 'cat',
    sex: 'Female',
    age: '~4 mos',
    status: 'available',
    photo: unsplash('photo-1498579687545-d5a4fffb0a9e'),
    alt: 'Bulak, a white and gray tabby kitten on a wooden crate',
    note: 'Fluffy as cotton. Climbs everything.',
    foundIn: 'Julugan',
    foundOn: 'Oct 27'
  }
];

export const HERO_PHOTO = {
  src: unsplash('photo-1765044312946-d4ebfb674608'),
  alt: 'A tabby cat sitting beside a car tire',
  caption: 'Bagtas, Nov 3 — hiding behind a jeepney tire.'
};

export const STORY = {
  name: 'Kanela',
  before: {
    src: unsplash('photo-1490481920145-fc78891bbb99'),
    alt: 'Kanela, a thin brown tabby cat, sitting on concrete',
    caption: 'Aug 14, the day we found her'
  },
  after: {
    src: unsplash('photo-1658433544476-832b7bbfc17a'),
    alt: 'A cat being petted by a hand at home',
    caption: 'Oct 12, first night at home'
  },
  entries: [
    {date: 'Aug 14', text: 'Found near the Tanza public market, thin and limping. Named her Kanela for her cinnamon coat.'},
    {date: 'Aug 20', text: 'Dewormed and given her first vaccine. Eats like she is making up for lost time.'},
    {date: 'Sep 30', text: 'Cleared for adoption by our vet. Leg fully healed.'},
    {date: 'Oct 12', text: 'Went home with a family in Amaya. They send us a photo every Sunday.'}
  ]
};

export const CAMPAIGN = {
  animalId: 'mochi',
  title: 'Mochi needs leg surgery',
  story:
    'A tricycle hit her on Antero Soriano Highway on Nov 9. The vet quoted ₱20,000 for the operation and two weeks of aftercare.',
  raised: 12450,
  goal: 20000,
  donors: 37,
  closesOn: 'Dec 15'
};

export const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`;
