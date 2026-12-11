import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import data from './wallet-data.cjs';
import { Button, CoinIcon, CoinRow, colors, gutter, Icon, Label, Layer, Periods, Separator, Tabs, ui } from './ui';
import { useMotionProgress } from './motion';

const avatar = '#d9615e';
const settingsRows = [
  ['Edit Wallet', 'profile-language', '#be944d'],
  ['Notifications', 'profile-notifications', '#4d82be'],
  ['Contacts', 'profile-contacts', '#ebc700'],
  ['Rai', 'profile-rai', '#4dbe5c'],
  ['Taxes', 'profile-taxes', '#be4d4f'],
  ['App Language', 'profile-language', '#694dbe'],
];

function Chart({ solana = false, period }) {
  const { width } = useWindowDimensions();
  const reveal = useMotionProgress({ duration: 0.4, ease: 'easeOut' });
  const chartHeight = solana ? 215 : 235;
  return <View accessible accessibilityRole="image" accessibilityLabel={`${solana ? 'Solana price' : 'Portfolio balance'} trend over ${period}`}
    style={[s.chart, { height: chartHeight }]}>
    <Layer style={{ width: reveal.interpolate({ inputRange: [0, 1], outputRange: [0, width] }), height: chartHeight, overflow: 'hidden' }}>
      <View style={{ width, height: chartHeight }}>
        {solana ? <>
          <Icon name="asset-chart-fill" width={width + 31} height={200.825} style={{ position: 'absolute', right: 0, top: 20 }} contentFit="fill" />
          <Icon name="asset-chart-stroke" width={width + 31} height={126.486} style={{ position: 'absolute', right: 0, top: 20 }} contentFit="fill" />
          <Icon name="asset-marker-line" width={1} height={18} style={{ position: 'absolute', right: 17.5, top: 13 }} />
          <View style={{ position: 'absolute', right: 7, top: 0 }}>
            <Icon name="asset-marker" width={21.5} height={15.3} />
            <Icon name="asset-marker-icon" width={1.25} height={3} style={{ position: 'absolute', left: 2, top: 3 }} />
            <Label size={4} color="#fff" style={{ position: 'absolute', left: 4, top: 2 }}>$200.90</Label>
          </View>
          <Icon name="chart-dot" size={12} style={{ position: 'absolute', right: -6, top: 34 }} />
        </> : <>
          <Icon name="wallet-chart" width={width + 19} height={262} style={{ position: 'absolute', right: -1, top: 0 }} contentFit="fill" />
          <Icon name="chart-dot" size={12} style={{ position: 'absolute', right: -2, top: 82 }} />
          <Icon name="wallet-chart-marker-line" width={1} height={18} style={{ position: 'absolute', left: 3.5, top: 13 }} />
          <Icon name="chart-marker" width={15.5} height={11.5} style={{ position: 'absolute', left: -3.5, top: 2.5 }} />
          <Label size={3} color="#fff" style={{ position: 'absolute', left: 0, top: 4 }}>$600.90</Label>
        </>}
      </View>
    </Layer>
  </View>;
}

function Balance({ amount, fraction }) {
  return <View style={[ui.row, { gap: 5 }]}>
    <Label size={24} weight={600}>{amount}<Label size={24} weight={600} color={colors.hint}>{fraction}</Label></Label>
    <View style={[ui.row, s.changeBadge]}><Label size={7} color="#fff" weight={600}>-2%</Label><Icon name="balance-arrow" size={5.657} /></View>
  </View>;
}

export function Dashboard({ walletName, tab, setTab, period, setPeriod, onCoin, onHistory }) {
  const all = tab === 'Coins';
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
    <View style={[ui.row, s.walletHeading]}>
      <View style={s.avatar} />
      <Label size={24} weight={600} numberOfLines={2} style={s.headingText}>{walletName}</Label>
      <Button label="Transaction history" style={s.iconButton} onPress={onHistory}><Icon name="wallet-clock" style={ui.mirror} /></Button>
    </View>
    <Tabs values={['Dashboard', 'Coins']} active={tab} onChange={setTab} />
    {all ? <View style={s.coinDivider}><Separator name="wallet-divider" /></View> : <>
      <View style={s.balance}><Label size={12} color={colors.light}>Total Balance</Label><Balance amount="$400." fraction="903" /></View>
      <Chart period={period} />
      <Periods ranges={data.ranges} active={period} onChange={setPeriod} />
      <View style={s.promotion}>
        <Separator />
        <View style={s.banner}>
          <Label size={12} color="#fff" style={{ flex: 1 }}>Stake Your Sol For Cash On Unboard Solana Marketplace</Label>
          <Icon name="stake" width={52} height={69} contentFit="cover" />
        </View>
        <Icon name="pages" width={38} height={6} style={{ alignSelf: 'center' }} />
      </View>
    </>}
    <View style={s.coins}>{(all ? data.walletAssets : data.dashboardAssets).map(asset =>
      <CoinRow key={asset.symbol} asset={asset} subtitle={data.balances[asset.symbol]}
        onPress={['SOL', 'ETH'].includes(asset.symbol) ? () => onCoin(asset.symbol) : undefined} />
    )}</View>
  </ScrollView>;
}

export function Explore({ tab, setTab, onCoin }) {
  const assets = tab === 'Trending' ? [...data.assets].sort((a, b) => Number(b.rising) - Number(a.rising))
    : tab === 'Top Assets' ? data.assets.slice(0, 5) : data.assets;
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
    <Label size={24} weight={600} style={s.centerHeading}>Explore</Label>
    <Tabs values={['Watchlist', 'Top Assets', 'Trending']} active={tab} onChange={setTab} />
    <View style={[s.coins, { marginTop: 19 }]}>{assets.map(asset =>
      <CoinRow key={asset.symbol} asset={asset} subtitle={asset.symbol} market
        onPress={asset.symbol === 'SOL' ? () => onCoin('SOL') : undefined} />
    )}</View>
  </ScrollView>;
}

export function Settings({ walletName, onOption }) {
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
    <View style={s.profileHead}>
      <View style={s.avatar} />
      <Label size={24} weight={600} color="#000" style={{ marginTop: 8, textAlign: 'center' }}>{walletName}</Label>
      <Label size={12} color={colors.muted}>Y3xie48k9od04nf04w0s30g906</Label>
    </View>
    <View style={s.settingsRows}>
      {settingsRows.map(([label, icon, color]) => <Button key={label} label={label} onPress={() => onOption(label)} style={[ui.row, { gap: 12 }]}>
        <View style={[s.settingsBadge, { backgroundColor: color }]}><Icon name={icon} size={label === 'Rai' ? 19 : 24} /></View>
        <Label weight={600} color="#000">{label}</Label>
      </Button>)}
      <Separator name="profile-divider" />
      {['Support', 'Follow Us', 'Terms And Conditions'].map(label =>
        <Button key={label} label={label} onPress={() => onOption(label)}><Label weight={600} color="#000">{label}</Label></Button>
      )}
      <Separator name="profile-divider" />
      <Button label="Delete Account" onPress={() => onOption('Delete Account')}><Label color={colors.fall} weight={600}>Delete Account</Label></Button>
    </View>
  </ScrollView>;
}

export function Solana({ onBack, onExplore, onOption }) {
  const [period, setPeriod] = useState('1H');
  const scroll = useRef(null);
  const historyOffset = useRef(0);
  return <>
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingTop: 18 }]}>
      <View style={[ui.row, s.assetToolbar]}>
        <Button label="Back" style={s.iconButton} onPress={onBack}><Icon name="back" style={ui.mirror} /></Button>
        <Button label="Solana trade history" style={s.iconButton} onPress={() => scroll.current?.scrollTo({ y: historyOffset.current, animated: false })}>
          <Icon name="wallet-clock" style={ui.mirror} />
        </Button>
      </View>
      <View style={[ui.row, s.assetHeading]}><CoinIcon icon="solana-detail" color="#000" size={44} />
        <View><Label size={24} weight={600}>Solana</Label><Label size={12} color={colors.muted}>{data.solanaAddress}</Label></View>
      </View>
      <View style={[s.balance, { marginTop: 16 }]}><Label size={12} color={colors.light}>Price</Label><Balance amount="$128." fraction="50" /></View>
      <Chart solana period={period} />
      <Periods ranges={data.ranges} active={period} onChange={setPeriod} />
      <View style={s.assetDetails}>
        <View style={{ gap: 8 }}>
          {[['Volume 24h', '$23.66B'], ['Mint Address', data.solanaAddress]].map(([label, value]) =>
            <View key={label} style={[ui.row, s.between]}><Label size={12} color={colors.muted}>{label}</Label><Label size={12} color={colors.muted}>{value}</Label></View>
          )}
          <Button label="See More" onPress={() => onOption('Solana')} style={[ui.row, { alignSelf: 'center', gap: 4 }]}>
            <Label size={12}>See More</Label><Icon name="asset-more" size={12} style={{ transform: [{ rotate: '45deg' }] }} />
          </Button>
        </View>
        <Separator name="asset-divider" />
        <View><Label color={colors.light} size={12}>Your Balance</Label><Label size={24} weight={600}>100 <Label size={24} color={colors.hint}>SOL</Label></Label>
          <Label size={14} weight={600}>$12800.05</Label></View>
        <Separator name="asset-divider" />
      </View>
      <View onLayout={event => { historyOffset.current = event.nativeEvent.layout.y; }} style={s.assetHistory}>
        {['22th | Jan | 2026', '25th | Jan | 2026'].map((date, index) => <View key={date} style={{ gap: 9 }}>
          <Label size={12} color={colors.light}>{date}</Label>
          {(index ? ['Sol-Eth', 'Sol-Usdt'] : ['Eth-Sol', 'Sol-Usdt']).map((name, row) => <CoinRow key={name}
            asset={{ name, icon: row || index ? 'solana-outline' : 'ethereum', color: '#222023', rising: !row && !index }}
            subtitle="Local Trading Pool" price={row || index ? '-20.02 SOL' : '+20.02 SOL'} change={index ? '$120' : row ? '-$120' : '+$120'} />)}
        </View>)}
      </View>
    </ScrollView>
    <View style={[s.assetFooter, ui.row]}>
      <Button label="Explore" onPress={onExplore} style={[ui.glass, ui.glassIcon]}><Icon name="asset-globe" size={28} /></Button>
      <View style={[ui.glass, ui.row, s.trade]}>
        {[['Buy', 'asset-buy'], ['Swap', 'asset-swap']].map(([label, icon]) =>
          <Button key={label} label={label} style={[ui.row, s.tradeAction]} onPress={() => onOption(label)}>
            <Icon name={icon} size={20} /><Label weight={600}>{label}</Label>
          </Button>
        )}
      </View>
      <Button label="Reactions" onPress={() => onOption('Reactions')} style={[ui.glass, ui.glassIcon]}><Icon name="asset-emoji" size={30} /></Button>
    </View>
  </>;
}

export function History({ transfers, onBack }) {
  return <ScrollView contentContainerStyle={[s.content, ui.gutter]}>
    <Button label="Back" onPress={onBack} style={s.iconButton}><Icon name="back" style={ui.mirror} /></Button>
    <Label size={24} weight={600} style={{ marginBottom: 20 }}>Transaction History</Label>
    {!transfers.length && <Label size={14} color={colors.muted}>No transfers yet.</Label>}
    {transfers.map((amount, index) => <View key={index} style={{ marginBottom: 18 }}>
      <CoinRow asset={{ name: 'Sent Ethereum', icon: 'ethereum', color: '#222023', rising: true }}
        subtitle="Mainoo.Eth" price={`${amount} ETH`} change="Completed" />
    </View>)}
  </ScrollView>;
}

const s = StyleSheet.create({
  content: { paddingTop: 32, paddingBottom: 100 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: avatar },
  walletHeading: { marginHorizontal: gutter, marginBottom: 24, gap: 8 },
  headingText: { flex: 1 },
  iconButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  balance: { marginHorizontal: gutter, marginTop: 12, gap: 2 },
  changeBadge: { gap: 1, borderRadius: 12, backgroundColor: colors.fall, paddingHorizontal: 3 },
  chart: { overflow: 'hidden', marginTop: 4, marginBottom: -3 },
  promotion: { marginTop: 28, marginHorizontal: gutter, gap: 10 },
  banner: { marginTop: 21, minHeight: 70, paddingHorizontal: 17, backgroundColor: '#161616', borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 18, paddingRight: 28, overflow: 'hidden' },
  coinDivider: { marginHorizontal: gutter, marginTop: 11 },
  coins: { marginHorizontal: gutter, marginTop: 24, gap: 18 },
  centerHeading: { textAlign: 'center', marginBottom: 28 },
  profileHead: { alignItems: 'center', gap: 4, marginHorizontal: gutter },
  settingsRows: { marginTop: 32, marginHorizontal: gutter, gap: 24 },
  settingsBadge: { width: 28, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  assetToolbar: { justifyContent: 'space-between', marginHorizontal: gutter - 6 },
  assetHeading: { gap: 6, marginHorizontal: gutter, marginTop: 8 },
  assetDetails: { marginHorizontal: gutter, marginTop: 27, gap: 23 },
  assetHistory: { marginHorizontal: gutter, marginTop: 23, gap: 18 },
  assetFooter: { position: 'absolute', left: 20, right: 20, bottom: 8, gap: 14, justifyContent: 'space-between' },
  trade: { height: 56, flex: 1, justifyContent: 'space-evenly' },
  tradeAction: { gap: 4, justifyContent: 'center', flex: 1, minHeight: 46 },
  between: { justifyContent: 'space-between' },
});
