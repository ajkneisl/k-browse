import {Link} from 'expo-router';
import {Pressable, ScrollView, Text, View} from 'react-native';

import {CountdownText} from '@/components/countdown-text';
import {LinkPressable} from '@/components/link-pressable';
import {Icon, icons} from '@/components/icon';
import {RemoteImage} from '@/components/remote-image';
import type {AuctionSummary} from '@/kbid';
import {auctionHref, hrefFor, openInBrowser, share} from '@/lib/links';
import {colors} from '@/theme/colors';

export function AuctionCard({auction}: { auction: AuctionSummary }) {
    const closed = auction.status?.toLowerCase().includes('closed') ?? false;
    return (
        <View style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            borderCurve: 'continuous',
            overflow: 'hidden'
        }}>
            <Link href={auctionHref(auction.id, auction.title)} asChild>
                <Link.Trigger>
                    <LinkPressable style={{padding: 14, gap: 10}}>
                        <View style={{flexDirection: 'row', gap: 12, alignItems: 'flex-start'}}>
                            {auction.auctioneerLogoURL ? (
                                <RemoteImage
                                    url={auction.auctioneerLogoURL}
                                    contentFit="contain"
                                    style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 10,
                                        borderCurve: 'continuous',
                                        backgroundColor: '#ffffff'
                                    }}
                                />
                            ) : null}
                            <View style={{flex: 1, gap: 2}}>
                                <Text numberOfLines={2} style={{
                                    fontSize: 16,
                                    fontWeight: '600',
                                    color: colors.label
                                }}>
                                    {auction.title}
                                </Text>
                                {auction.auctioneer ? (
                                    <Text numberOfLines={1}
                                          style={{fontSize: 13, color: colors.secondaryLabel}}>
                                        {auction.auctioneer}
                                    </Text>
                                ) : null}
                            </View>
                        </View>

                        {auction.location ? (
                            <View style={{flexDirection: 'row', gap: 6, alignItems: 'center'}}>
                                <Icon name={icons.location} size={14}/>
                                <Text numberOfLines={1}
                                      style={{flex: 1, fontSize: 13, color: colors.secondaryLabel}}>
                                    {auction.location}
                                </Text>
                            </View>
                        ) : null}

                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                            <View style={{flex: 1}}>
                                {auction.closingLabel ? (
                                    <Text numberOfLines={1}
                                          style={{fontSize: 12, color: colors.secondaryLabel}}>
                                        {auction.closingLabel}
                                    </Text>
                                ) : null}
                                <CountdownText
                                    closesAt={auction.closesAt}
                                    fallback={auction.closingDateText}
                                    isClosed={closed}
                                    style={{fontSize: 15, fontWeight: '600'}}
                                />
                            </View>
                            {auction.itemCount !== undefined ? (
                                <View style={{
                                    backgroundColor: colors.fill,
                                    borderRadius: 999,
                                    paddingHorizontal: 10,
                                    paddingVertical: 4
                                }}>
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '600',
                                        color: colors.secondaryLabel
                                    }}>
                                        {auction.itemCount.toLocaleString()} lots
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    </LinkPressable>
                </Link.Trigger>
                <Link.Menu>
                    <Link.MenuAction title="Share" icon="square.and.arrow.up"
                                     onPress={() => share(auction.url, auction.title)}/>
                    <Link.MenuAction title="Open on K-BID" icon="safari"
                                     onPress={() => openInBrowser(auction.url)}/>
                </Link.Menu>
            </Link>

            {auction.previews.length > 0 ? (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{gap: 8, paddingHorizontal: 14, paddingBottom: 14}}
                >
                    {auction.previews.map((p) => (
                        <Link key={p.url} href={hrefFor(p.url)} asChild>
                            <Pressable style={{width: 96, gap: 4}} accessibilityLabel={p.title}>
                                <RemoteImage url={p.imageURL} style={{
                                    width: 96,
                                    height: 72,
                                    borderRadius: 8,
                                    borderCurve: 'continuous'
                                }}/>
                                {p.currentBid ? (
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '700',
                                        color: colors.tint
                                    }}>{p.currentBid}</Text>
                                ) : null}
                                <Text numberOfLines={1}
                                      style={{fontSize: 11, color: colors.secondaryLabel}}>
                                    {p.title}
                                </Text>
                            </Pressable>
                        </Link>
                    ))}
                </ScrollView>
            ) : null}
        </View>
    );
}
