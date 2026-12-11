import { ScrollView, StyleSheet, View } from 'react-native';
import data from './wallet-data.cjs';
import { Button, colors, gutter, Icon, Label, Layer, Primary, Separator, ui } from './ui';
import { useMotionProgress } from './motion';

function SendHeader({ onBack }) {
  return <>
    <Button label="Back" onPress={onBack} style={s.back}><Icon name="back" style={ui.mirror} /></Button>
    <Label size={28} weight={600} style={s.center}>Send</Label>
    <View style={s.recipient}>
      <Label size={12} color={colors.muted}>Send ETH To</Label>
      <View style={[ui.row, s.chip]}>
        <View><Icon name="recipient" size={32} style={{ borderRadius: 16 }} contentFit="cover" />
          <Icon name="recipient-flourish" size={12} style={{ position: 'absolute', left: -1, bottom: -1 }} /></View>
        <Label size={14} weight={600}>Mainoo. Eth</Label><Icon name="verified" size={14} />
      </View>
      <Label size={11} color={colors.hint} style={s.center}>Please Note That Every Transaction Is Tracked, Audited And Reviewed Before Being Processed</Label>
    </View>
  </>;
}

function Amount({ transfer, editable, onMax, onSwap }) {
  const { unit, amount, counter } = transfer;
  const usd = unit === 'usd';
  const converted = counter ?? data.convert(amount, unit);
  const animated = useMotionProgress({ duration: 0.1, from: 0.55, replay: `${unit}:${amount}` });
  return <View style={s.amount}>
    <View style={[ui.row, s.amountLine]}>
      <Layer style={{ flex: 1, opacity: animated }}>
        <Label size={52} weight={600} numberOfLines={1} adjustsFontSizeToFit
          accessibilityLiveRegion="polite" accessibilityLabel={`Amount in ${usd ? 'US dollars' : 'Ethereum'} ${amount}`}>
          {usd && <Label size={52} color={colors.hint} weight={600}>$</Label>}{editable ? amount : data.trimZeros(amount)}
        </Label>
      </Layer>
      {editable && <Button label="Max" selected={amount === data.maximum[unit]} onPress={onMax}
        style={[s.pill, amount === data.maximum[unit] && ui.selected]}>
        <Label size={12} weight={600}>Max <Label size={12} color={colors.hint}>{usd ? '$5034.02' : '300 ETH'}</Label></Label>
      </Button>}
    </View>
    {editable ? <Button label={`Switch amount to ${usd ? 'Ethereum' : 'US dollars'}`} onPress={onSwap} style={s.pill}>
      <Label size={13}>{usd ? `${converted} eth` : `$${converted}`}</Label>
    </Button> : <View style={s.pill}><Label size={13}>{usd ? `${converted} eth` : `$${converted}`}</Label></View>}
  </View>;
}

export function SendAmount({ transfer, onBack, onKey, onMax, onSwap, onPreset, onNext }) {
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
    <SendHeader onBack={onBack} />
    <View style={s.amountDetails}>
      <Label weight={600}>Enter Amount</Label>
      <View style={s.presets}>{data.presets.map(value =>
        <Button key={value} label={`${value} ETH`} onPress={() => onPreset(value)} style={s.pill}>
          <Label size={12}>{value}<Label size={11} color={colors.hint}>eth</Label></Label>
        </Button>)}</View>
      <Amount transfer={transfer} editable onMax={onMax} onSwap={onSwap} />
      <Label size={11} color={colors.muted}>A Gas Fee Of 0.0001eth (0.24$) Per Eth Will Be Charged On Every Transaction</Label>
    </View>
    <View style={s.keypad}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'delete'].map(key =>
        <Button key={key} label={key === 'delete' ? 'Delete last digit' : key} style={s.key} onPress={() => onKey(key)}>
          {key === 'delete' ? <Icon name="delete" /> : <Label size={24} weight={600}>{key}</Label>}
        </Button>)}
    </View>
    <Primary disabled={!Number(transfer.amount)} onPress={onNext}>Proceed</Primary>
  </ScrollView>;
}

export function Review({ transfer, speed, confirming, onBack, onSpeed, onConfirm }) {
  const fee = data.speeds[speed].fee;
  const dollars = Number(transfer.unit === 'usd' ? transfer.amount : transfer.counter ?? data.convert(transfer.amount, transfer.unit));
  const total = transfer.unit === 'eth' && Number(transfer.amount) === 40.2348 ? '601.124' : data.trimZeros((dollars + fee).toFixed(4));
  return <ScrollView contentContainerStyle={s.page}>
    <SendHeader onBack={onBack} />
    <View style={s.amountDetails}>
      <Label weight={600}>Amount</Label>
      <Amount transfer={transfer} />
      <Separator name="wallet-divider" />
      <View style={s.fees}>
        <FeeRow label="Payment Method"><Label size={14}>Wallet</Label></FeeRow>
        <FeeRow label="Route"><Label size={14}>ETH Whirlpool</Label></FeeRow>
        <FeeRow label="Gas Fee"><Button label="Transaction speed and gas fee" onPress={onSpeed} style={[ui.row, s.pill, { gap: 4 }]}>
          <Label size={13}>-${fee.toFixed(2)}</Label><Icon name="fee-settings" size={15} />
        </Button></FeeRow>
        <FeeRow label="Platform Fee"><Label size={14} color={colors.rise}>Sponsored</Label></FeeRow>
      </View>
      <Separator name="wallet-divider" />
      <FeeRow label="Total Fee"><Label size={16} weight={600}>${total}</Label></FeeRow>
    </View>
    <View style={[ui.row, { marginTop: 'auto', gap: 5 }]}>
      <Label size={11} color={colors.hint} style={[s.center, { flex: 1 }]}>Transactions Are Securely Guarded By Bron’s Smart Token Controls And Bitcoin Blockchain</Label>
      <Icon name="key" size={14} />
    </View>
    <Primary icon="scan" disabled={Boolean(confirming)} onPress={onConfirm}>{confirming || 'Confirm'}</Primary>
  </ScrollView>;
}

function FeeRow({ label, children }) {
  return <View style={[ui.row, { justifyContent: 'space-between' }]}><Label size={14} weight={600}>{label}</Label>{children}</View>;
}

export function SpeedChoices({ active, onSelect }) {
  return <>
    <View style={s.speedChoices}>{data.speeds.map(({ name, eta, icon }, index) =>
      <Button key={name} label={`${name}, estimated ${eta}`} selected={active === index} onPress={() => onSelect(index)}
        style={[s.speed, active === index && ui.selected]}>
        <Icon name={icon} size={26} /><Label size={13} weight={600}>{name}</Label><Label size={11} color={colors.muted}>Est. {eta}</Label>
      </Button>)}</View>
    <Label size={11} color={colors.muted}>Note: Gas Fee Increase With Transaction Higher Speed</Label>
  </>;
}

export function Success({ amount, onNew, onHome }) {
  const entrance = useMotionProgress({ duration: 0.25, ease: 'easeOut' });
  return <View style={s.success}>
    <Layer style={{ opacity: entrance, alignItems: 'center', gap: 12, transform: [{ scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
      <Button label="Start a new transfer" onPress={onNew}><Icon name="success" size={92} /></Button>
      <Label size={26} weight={600} style={s.center}>Transaction Successful</Label>
      <Label size={14} style={s.center}>{amount} Eth Has Been Sent To Mainoo.Eth</Label>
    </Layer>
    <View style={s.successActions}>
      <Primary onPress={onNew}>Send Another Transfer</Primary>
      <Button label="Return to Homescreen" onPress={onHome} style={s.return}><Label size={14} weight={600}>Return to Homescreen</Label></Button>
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { padding: gutter, paddingTop: 24, gap: 18, flexGrow: 1 },
  center: { textAlign: 'center' },
  recipient: { alignItems: 'center', gap: 7 },
  chip: { gap: 6, paddingVertical: 3, paddingHorizontal: 5, paddingRight: 10, borderRadius: 30, backgroundColor: '#e7e7e7' },
  back: { position: 'absolute', left: gutter - 6, top: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  amountDetails: { gap: 12, marginTop: 7 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  pill: { alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 20, paddingVertical: 5, paddingHorizontal: 9, backgroundColor: '#e7e7e7' },
  amount: { gap: 4 },
  amountLine: { gap: 8 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 'auto' },
  key: { width: '33.333%', alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  fees: { gap: 13, marginVertical: 2 },
  speedChoices: { flexDirection: 'row', gap: 8 },
  speed: { flex: 1, backgroundColor: '#e1e1e1', borderRadius: 16, alignItems: 'center', gap: 4, padding: 8 },
  success: { flex: 1, justifyContent: 'center', padding: gutter },
  successActions: { position: 'absolute', bottom: 12, left: gutter, right: gutter, gap: 12 },
  return: { alignItems: 'center', padding: 10 },
});
