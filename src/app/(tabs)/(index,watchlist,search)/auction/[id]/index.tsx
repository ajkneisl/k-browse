import { useLocalSearchParams } from 'expo-router';

import { AuctionScreen } from '@/screens/auction';

/** `/auction/<id>`, matching k-bid.com's auction URLs. `title` shows while the page loads. */
export default function AuctionRoute() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  return <AuctionScreen auctionId={Number(id)} initialTitle={title} />;
}
