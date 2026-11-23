import {AnimalProfile} from '@/components/neko/AnimalProfile';

export default async function AnimalPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  return <AnimalProfile id={id} />;
}
