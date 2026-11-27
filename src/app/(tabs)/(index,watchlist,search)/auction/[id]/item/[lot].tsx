import { useLocalSearchParams } from 'expo-router';

import { kbidURL } from '@/lib/links';
import { LotScreen } from '@/screens/lot';

/** `/auction/<id>/item/<n>?offset=<k>`, matching k-bid.com's lot URLs. */
export default function LotRoute() {
  const { id, lot, ...query } = useLocalSearchParams<{ id: string; lot: string }>();
  return <LotScreen url={kbidURL(`/auction/${id}/item/${lot}`, query)} />;
}
