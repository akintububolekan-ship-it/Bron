import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Modal, Platform, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { BlurTargetView, BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import data from './wallet-data.cjs';
import { Dashboard, Explore, History, Settings, Solana } from './screens';
import { Review, SendAmount, SpeedChoices, Success } from './transfer';
import { Button, colors, Geist, Icon, Label, Layer, previewWidth, Primary, ui, useWalletWidth } from './ui';
import { playMotion, ReducedMotion, useGlide, useMotionProgress, useReducedMotionPreference } from './motion';

const sectionNames = ['Wallet dashboard', 'Explore', 'Wallet settings'];
const optionItems = [
  ['Send', 'wallet-send', '#91dcbd', '#bbebd6'],
  ['Receive', 'wallet-receive', '#ff9199', '#f9ccce'],
  ['Swap', 'wallet-swap', '#e9d782', '#f3eac0'],
];
const font = { Geist: require('../assets/geist.ttf') };
const hiddenFromAccessibility = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

function BottomNav({ active, onSelect, ghost }) {
  const x = useGlide(active * 52);
  const icons = [
    active === 0 ? 'wallet' : 'nav-card-explore',
    active === 1 ? 'nav-explore-active' : 'wallet-globe',
    active === 2 ? 'nav-settings-active' : 'settings',
  ];
  return <View style={[styles.nav, !ghost && ui.glass, ghost && styles.ghostNav]}>
    {!ghost && <Layer pointerEvents="none" style={[ui.selected, styles.navHighlight, { transform: [{ translateX: x }] }]} />}
    {sectionNames.map((name, index) =>
      <Button key={name} label={name} selected={active === index} onPress={() => onSelect(index)} style={styles.navButton}>
        {!ghost && <Icon name={icons[index]} size={28} style={index === 0 && active !== 0 && ui.mirror} />}
      </Button>)}
  </View>;
}

function PlusButton({ close, onPress }) {
  return <Button label={close ? 'Close wallet actions' : 'Open wallet actions'} onPress={onPress} style={styles.plus}>
    <Icon name="action" size={56} style={ui.mirror} />
    <View style={styles.plusCenter}><Icon name="action-center" size={12.5}
      style={!close && { transform: [{ rotate: '-45deg' }] }} /></View>
  </Button>;
}

function QuickActions({ target, closing, section, notice, onOption, onClose, onClosed, onSelect }) {
  const reduced = useContext(ReducedMotion);
  const positions = useRef(optionItems.map(() => 0)).current;
  const values = useRef(optionItems.map(() => new Animated.Value(reduced ? 1 : 0))).current;
  useEffect(() => {
    const stops = values.map((value, index) => playMotion(positions[index], closing ? 0 : 1, {
      duration: closing ? 0.06 : 0.1,
      delay: closing ? index * 0.02 : (2 - index) * 0.05,
      ease: closing ? 'easeInOut' : 'easeOut',
      reduced,
      update: next => { positions[index] = next; value.setValue(next); },
      complete: closing && index === optionItems.length - 1 ? onClosed : undefined,
    }));
    return () => stops.forEach(stop => stop());
  }, [closing, onClosed, positions, reduced, values]);

  return <View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
    <BlurView intensity={46} tint="light" blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus"
      pointerEvents="none" style={StyleSheet.absoluteFill} />
    <Pressable accessibilityRole="button" accessibilityLabel="Dismiss wallet actions" onPress={onClose} style={styles.scrim} />
    <View style={styles.bottom} pointerEvents="box-none">
      <BottomNav active={section} onSelect={onSelect} ghost />
    </View>
    <View style={styles.actionMenu} pointerEvents="box-none">
      {notice && <Label size={12} accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Label>}
      <View style={styles.optionList}>
        {optionItems.map(([name, icon, borderColor, backgroundColor], index) =>
          <Layer key={name} style={{
            opacity: values[index],
            transform: [{ translateY: values[index].interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
          }}>
            <Button label={name} disabled={closing} onPress={() => onOption(name)} style={[ui.row, { gap: 4 }]}>
              <View style={[styles.optionIcon, { borderColor, backgroundColor }]}>
                <Icon name={icon} size={18} style={name === 'Receive' && { transform: [{ rotate: '90deg' }] }} />
              </View>
              <Label size={14} weight={600} color="#000">{name}</Label>
            </Button>
          </Layer>)}
      </View>
      <PlusButton close onPress={onClose} />
    </View>
  </View>;
}

function Sheet({ title, onClose, children }) {
  const progress = useMotionProgress({ duration: 0.18, ease: 'easeOut' });
  return <Modal transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
    <View style={styles.sheetBackdrop}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss dialog" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Layer accessibilityViewIsModal style={[styles.sheet, {
        opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }]}>
        <Label size={20} weight={600}>{title}</Label>
        {children}
        <Button label="Close" onPress={onClose} style={{ paddingVertical: 6 }}><Label size={14} weight={600}>Close</Label></Button>
      </Layer>
    </View>
  </Modal>;
}

function EditWallet({ name, currency, save }) {
  const [draft, setDraft] = useState(name);
  const [unit, setUnit] = useState(currency);
  return <>
    <Label size={14}>Wallet name</Label>
    <TextInput accessibilityLabel="Wallet name" value={draft} onChangeText={setDraft} maxLength={30}
      selectionColor={colors.ink} style={styles.input} />
    <Label size={14}>Send amount currency</Label>
    <View style={[ui.row, { gap: 8 }]}>
      {['usd', 'eth'].map(value => <Button key={value} label={value.toUpperCase()} selected={unit === value}
        onPress={() => setUnit(value)} style={[styles.currency, unit === value && ui.selected]}>
        <Label size={14}>{value.toUpperCase()}</Label>
      </Button>)}
    </View>
    <Primary disabled={!draft.trim()} onPress={() => save(draft.trim(), unit)}>Save</Primary>
  </>;
}

function WalletApp() {
  const reduced = useContext(ReducedMotion);
  const width = useWalletWidth();
  const blurTarget = useRef(null);
  const [section, setSection] = useState(0);
  const [slide, setSlide] = useState(null);
  const slideValue = useRef(new Animated.Value(1)).current;
  const stopSlide = useRef(null);
  const stopConfirm = useRef(null);
  const nextSection = useRef(null);
  const [screen, setScreen] = useState('wallet');
  const [walletTab, setWalletTab] = useState('Dashboard');
  const [exploreTab, setExploreTab] = useState('Watchlist');
  const [period, setPeriod] = useState('1H');
  const [menu, setMenu] = useState(null);
  const [notice, setNotice] = useState('');
  const [sheet, setSheet] = useState(null);
  const [walletName, setWalletName] = useState('Bran’s Wallet');
  const [currency, setCurrency] = useState('usd');
  const [notifications, setNotifications] = useState(true);
  const [transfer, setTransfer] = useState({ unit: 'usd', amount: '0' });
  const [speed, setSpeed] = useState(0);
  const [confirming, setConfirming] = useState(null);
  const [transfers, setTransfers] = useState([]);
  const [received, setReceived] = useState(null);

  useEffect(() => () => { stopSlide.current?.(); stopConfirm.current?.(); }, []);

  const selectSection = useCallback(index => {
    if (index === section) {
      if (index === 0) setWalletTab('Dashboard');
      return;
    }
    stopSlide.current?.();
    setSection(index);
    if (reduced) {
      setSlide(null);
      return;
    }
    slideValue.setValue(0);
    setSlide({ previous: section, direction: Math.sign(index - section) });
    stopSlide.current = playMotion(0, 1, {
      update: value => slideValue.setValue(value),
      complete: () => setSlide(null),
    });
  }, [section, reduced, slideValue]);

  const closeMenu = useCallback((index = null) => {
    if (menu !== 'open') return;
    nextSection.current = index;
    setMenu('closing');
  }, [menu]);

  const menuClosed = useCallback(() => {
    const next = nextSection.current;
    nextSection.current = null;
    setMenu(null);
    setNotice('');
    if (next !== null) selectSection(next);
  }, [selectSection]);

  function startSend(unit = currency) {
    setMenu(null);
    setNotice('');
    setSpeed(0);
    setTransfer({ unit, amount: '0' });
    setScreen('send');
  }

  function cancelConfirmation() {
    stopConfirm.current?.();
    stopConfirm.current = null;
    setConfirming(null);
  }

  const back = useCallback(() => {
    if (sheet) setSheet(null);
    else if (menu) closeMenu();
    else if (screen === 'review') { cancelConfirmation(); setScreen('send'); }
    else if (screen !== 'wallet') setScreen('wallet');
    else if (section !== 0) selectSection(0);
    else if (walletTab === 'Coins') setWalletTab('Dashboard');
    else return false;
    return true;
  }, [sheet, menu, closeMenu, screen, section, selectSection, walletTab]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', back);
    return () => subscription.remove();
  }, [back]);

  function confirm() {
    if (stopConfirm.current || !Number(transfer.amount)) return;
    const amount = data.receivedAmount(transfer.amount, transfer.unit, transfer.counter);
    setConfirming('Verifying');
    stopConfirm.current = playMotion(0, 1, {
      duration: 0.7, update: () => {}, complete: () => {
        setConfirming('Verified');
        stopConfirm.current = playMotion(0, 1, {
          duration: 0.37, update: () => {}, complete: () => {
            stopConfirm.current = null;
            setConfirming(null);
            setReceived(amount);
            setTransfers(previous => [amount, ...previous]);
            setScreen('success');
          },
        });
      },
    });
  }

  function openCoin(symbol) {
    if (symbol === 'SOL') setScreen('solana');
    else if (symbol === 'ETH') startSend('eth');
  }

  function changeAmount(key) {
    setTransfer(current => {
      const amount = data.typeAmount(current.amount, current.unit, key);
      return amount === current.amount ? current : { unit: current.unit, amount };
    });
  }

  function openMenu() { nextSection.current = null; setNotice(''); setMenu('open'); }

  function sectionBody(index) {
    if (index === 0) return <Dashboard walletName={walletName} tab={walletTab} setTab={setWalletTab} period={period} setPeriod={setPeriod}
      onCoin={openCoin} onHistory={() => setScreen('history')} />;
    if (index === 1) return <Explore tab={exploreTab} setTab={setExploreTab} onCoin={openCoin} />;
    return <Settings walletName={walletName} onOption={setSheet} />;
  }

  const visibleSections = slide ? [slide.previous, section] : [section];
  return <SafeAreaView style={[ui.page, Platform.OS === 'web' && styles.webPreview]} edges={['top', 'bottom', 'left', 'right']}>
    <StatusBar style="dark" />
    {screen === 'wallet' && <>
      <BlurTargetView ref={blurTarget} style={styles.walletFrame} pointerEvents={menu ? 'none' : 'auto'}
        {...(menu ? hiddenFromAccessibility : {})}>
        {visibleSections.map(index => {
          const incoming = index === section;
          const offset = !slide ? 0 : slideValue.interpolate({ inputRange: [0, 1], outputRange: incoming
            ? [slide.direction * width, 0] : [0, -slide.direction * width] });
          return <Layer key={index} style={[StyleSheet.absoluteFill, ui.page, { transform: [{ translateX: offset }] }]}
            pointerEvents={incoming ? 'auto' : 'none'} {...(!incoming ? hiddenFromAccessibility : {})}>
            {sectionBody(index)}
          </Layer>;
        })}
        <View style={styles.bottom} pointerEvents="box-none">
          <BottomNav active={section} onSelect={selectSection} />
          {section !== 2 && !menu && <PlusButton onPress={openMenu} />}
        </View>
      </BlurTargetView>
      {menu && <QuickActions target={blurTarget} closing={menu === 'closing'} section={section} notice={notice}
        onClose={() => closeMenu()} onClosed={menuClosed} onSelect={closeMenu}
        onOption={name => name === 'Send' ? startSend() : setNotice(`${name} is unavailable in this demo.`)} />}
    </>}
    {screen === 'solana' && <Solana onBack={back} onExplore={() => { selectSection(1); setScreen('wallet'); }} onOption={setSheet} />}
    {screen === 'history' && <History transfers={transfers} onBack={back} />}
    {screen === 'send' && <SendAmount transfer={transfer} onBack={back} onKey={changeAmount}
      onMax={() => setTransfer({ unit: transfer.unit, amount: data.maximum[transfer.unit] })}
      onPreset={amount => setTransfer({ unit: 'eth', amount })}
      onSwap={() => setTransfer({ unit: data.alternateUnit(transfer.unit), amount: transfer.counter ?? data.convert(transfer.amount, transfer.unit), counter: transfer.amount })}
      onNext={() => setScreen('review')} />}
    {screen === 'review' && <Review transfer={transfer} speed={speed} confirming={confirming} onBack={back}
      onSpeed={() => setSheet('Transaction Speed')} onConfirm={confirm} />}
    {screen === 'success' && <Success amount={received} onNew={() => startSend()} onHome={() => { selectSection(0); setWalletTab('Dashboard'); setScreen('wallet'); }} />}
    {sheet && <Sheet key={sheet} title={sheet} onClose={() => setSheet(null)}>
      {sheet === 'Edit Wallet' ? <EditWallet name={walletName} currency={currency} save={(name, unit) => {
        setWalletName(name); setCurrency(unit); setSheet(null);
      }} /> : sheet === 'Notifications' ? <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <Label size={14}>Enable notifications</Label><Switch accessibilityLabel="Enable notifications" value={notifications} onValueChange={setNotifications} />
      </View> : sheet === 'Solana' ? <>
        <Label size={14}>Network: Solana</Label><Label size={14}>Volume 24h: $23.66B</Label><Label size={14}>Mint Address: {data.solanaAddress}</Label>
      </> : sheet === 'Transaction Speed' ? <SpeedChoices active={speed} onSelect={value => { setSpeed(value); setSheet(null); }} />
        : <Label size={14}>This option is unavailable in this demo.</Label>}
    </Sheet>}
  </SafeAreaView>;
}

export default function App() {
  const [fontLoaded] = useFonts(font);
  const reduced = useReducedMotionPreference();
  return <SafeAreaProvider><Geist.Provider value={fontLoaded}>
    <ReducedMotion.Provider value={reduced}><WalletApp /></ReducedMotion.Provider>
  </Geist.Provider></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  webPreview: { alignSelf: 'center', width: '100%', maxWidth: previewWidth, overflow: 'hidden' },
  walletFrame: { flex: 1, overflow: 'hidden' },
  bottom: { position: 'absolute', left: 24, right: 21, bottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 173, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 11 },
  ghostNav: { borderWidth: 1, borderColor: 'transparent' },
  navHighlight: { position: 'absolute', left: 11, top: 8, width: 45, height: 39, boxShadow: '0px 3px 5px #a8a8a84d' },
  navButton: { width: 45, height: 46, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  plusCenter: { position: 'absolute', width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.ink },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: '#4e4e4e15' },
  actionMenu: { position: 'absolute', right: 21, bottom: 8, width: 134, alignItems: 'flex-end' },
  optionList: { alignSelf: 'stretch', paddingLeft: 2, gap: 12, marginBottom: 10 },
  optionIcon: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  notice: { padding: 8, borderRadius: 8, backgroundColor: colors.paper, marginBottom: 8 },
  sheetBackdrop: { flex: 1, backgroundColor: '#00122633', paddingHorizontal: 20, justifyContent: 'center' },
  sheet: { padding: 20, borderRadius: 20, backgroundColor: colors.paper, gap: 12 },
  input: { borderWidth: 1, borderColor: '#acacac', borderRadius: 8, padding: 8, backgroundColor: '#fff', color: colors.ink },
  currency: { paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#e3e3e3' },
});
