import { createContext, useContext } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import artwork from './artwork';

export const colors = { paper: '#f0f0f0', ink: '#001226', muted: '#5b5b5b', light: '#acacac', hint: '#7e8a9b', rise: '#00b86a', fall: '#fe3543' };
export const gutter = 24;
export const previewWidth = 430;
export const Geist = createContext(false);

export function useWalletWidth() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.min(width, previewWidth) : width;
}

export function Label({ children, size = 16, weight = 500, color = colors.ink, style, ...props }) {
  const geist = useContext(Geist);
  return <Text {...props} style={[
    { fontSize: size, lineHeight: Math.ceil(size * 1.28), color, letterSpacing: -size * 0.012, fontWeight: String(weight) },
    geist && { fontFamily: 'Geist', fontWeight: 'normal', fontVariationSettings: `'wght' ${weight}` },
    style,
  ]}>{children}</Text>;
}

export function Icon({ name, size = 24, width = size, height = size, style, contentFit = 'contain' }) {
  return <Image accessible={false} source={artwork[name]} contentFit={contentFit} style={[{ width, height }, style]} />;
}

export function Button({ children, label, selected, style, disabled, onPress, ...props }) {
  return <Pressable {...props} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [style, pressed && !disabled && ui.pressed]}>{children}</Pressable>;
}

export function Primary({ children, icon, disabled, onPress }) {
  return <Button label={children} disabled={disabled} onPress={onPress} style={[ui.primary, disabled && ui.primaryDisabled]}>
    {icon && <Icon name={icon} size={20} />}
    <Label color="#fff" weight={600}>{children}</Label>
  </Button>;
}

export function Separator({ name = 'wallet-divider' }) {
  return <View style={ui.separator}><Icon name={name} width={342.5} height={1} contentFit="fill" /></View>;
}

export function Periods({ ranges, active, onChange }) {
  return <View style={[ui.glass, ui.periods]} accessibilityLabel="Chart time range">
    {ranges.map(range => <Button key={range} label={range} selected={active === range} onPress={() => onChange(range)}
      style={[ui.period, active === range && ui.selected]}>
      <Label size={14} color={active === range ? colors.ink : colors.light}>{range}</Label>
    </Button>)}
  </View>;
}

export function Tabs({ values, active, onChange }) {
  return <View style={ui.tabs}>{values.map(value =>
    <Button key={value} label={value} selected={active === value} onPress={() => onChange(value)} style={ui.tab}>
      <Label weight={600} color={active === value ? colors.ink : colors.light}>{value}</Label>
      {active === value && <Icon name="tab-line" width={27.5} height={2} style={ui.tabLine} />}
    </Button>)}</View>;
}

export function CoinIcon({ icon, color, size = 42 }) {
  return <View style={[ui.coinIcon, { backgroundColor: color, width: size, height: size }]}>
    <Icon name={icon} size={24} style={icon === 'ethereum' && ui.mirror} />
  </View>;
}

export function CoinRow({ asset, subtitle, price = '17.65$', change, onPress, market }) {
  const contents = <>
    <CoinIcon icon={asset.icon} color={asset.color} />
    <View style={ui.coinName}>
      <Label weight={600}>{asset.name}</Label>
      <Label size={12} color={colors.muted}>{subtitle}</Label>
    </View>
    <View style={ui.coinValue}>
      <Label size={14} weight={market ? 600 : 500} color={market ? colors.ink : colors.muted}>{price}</Label>
      <Label size={12} color={asset.rising ? colors.rise : colors.fall}>{change ?? (asset.rising ? '+2.75%' : '-2.75%')}</Label>
    </View>
  </>;
  return onPress ? <Button label={asset.name} onPress={onPress} style={ui.coinRow}>{contents}</Button>
    : <View style={ui.coinRow}>{contents}</View>;
}

export function GlassButton({ name, label, onPress }) {
  return <Button label={label} onPress={onPress} style={[ui.glass, ui.glassIcon]}><Icon name={name} size={28} /></Button>;
}

export const Layer = Animated.View;
export const ui = StyleSheet.create({
  pressed: { opacity: 0.72 },
  row: { flexDirection: 'row', alignItems: 'center' },
  page: { flex: 1, backgroundColor: colors.paper },
  gutter: { paddingHorizontal: gutter },
  glass: { borderRadius: 34, borderWidth: 1, borderColor: '#ffffff90', backgroundColor: '#ddddddc7', boxShadow: '0px 4px 6px #a8a8a83c' },
  glassIcon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: '#f5f5f5aa', borderWidth: 1, borderColor: '#ffffff90', borderRadius: 30 },
  primary: { minHeight: 54, backgroundColor: colors.ink, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryDisabled: { backgroundColor: '#a3a7aa' },
  separator: { height: 1, overflow: 'hidden', alignItems: 'center' },
  periods: { flexDirection: 'row', alignSelf: 'center', paddingHorizontal: 5, width: 175, height: 28, alignItems: 'center', justifyContent: 'space-between' },
  period: { borderRadius: 34, minWidth: 28, minHeight: 22, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: gutter },
  tab: { minHeight: 28, alignItems: 'center' },
  tabLine: { position: 'absolute', top: 22 },
  coinIcon: { borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42 },
  coinName: { flex: 1, gap: 2 },
  coinValue: { alignItems: 'flex-end', gap: 2 },
  mirror: { transform: [{ scaleX: -1 }] },
});
