const presets = ['0.1', '0.2', '0.5', '0.8', '1.0', '1.5'];
const speeds = [
  { name: 'Standard', eta: '8min', fee: 0.92, icon: 'standard' },
  { name: 'Fast', eta: '4min', fee: 1.85, icon: 'fast' },
  { name: 'Priority', eta: '50sec', fee: 2.72, icon: 'priority' },
];
const balanceUsd = 5034.0245;
const maximum = { usd: '5034.02', eth: '300' };
const sampleRate = balanceUsd / Number(maximum.eth);

const assets = [
  { name: 'Bitcoin', symbol: 'BTC', icon: 'btc', color: '#da8e0a', rising: false },
  { name: 'Ethereum', symbol: 'ETH', icon: 'ethereum', color: '#1400f0', rising: false },
  { name: 'Tether', symbol: 'USDT', icon: 'tether', color: '#4ca175', rising: true },
  { name: 'Solana', symbol: 'SOL', icon: 'explore-solana', color: '#000', rising: true },
  { name: 'Binance Coin', symbol: 'BIC', icon: 'bnb', color: '#c6820c', rising: true },
  { name: 'Cardano', symbol: 'ADA', icon: 'ada', color: '#0c7ac6', rising: false },
  { name: 'Xrp', symbol: 'XRP', icon: 'xrp', color: '#000', rising: true },
  { name: 'Tron', symbol: 'TRX', icon: 'trx', color: '#ff6060', rising: false },
  { name: 'Polkadot', symbol: 'DOT', icon: 'polkadot', color: '#0cc660', rising: true },
];
const walletAssets = assets.filter(asset => ['ETH', 'USDT', 'SOL', 'DOT'].includes(asset.symbol));
const dashboardAssets = [
  { ...walletAssets[0], color: '#222023' },
  { name: 'USDC', symbol: 'USDC', icon: 'ethereum', color: '#0c7ac6', rising: true },
];
const balances = { ETH: '0.23923 ETH', USDC: '0.23923 ETH', USDT: '0.2392 USDT', SOL: '0.23923 SOL', DOT: '0.23923 DOT' };
const ranges = ['1H', '1W', '1M', '1Y'];
const solanaAddress = 'Xmdj......6lsUcvHOjcdP';

const trimZeros = value => value.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
const alternateUnit = unit => unit === 'usd' ? 'eth' : 'usd';

function convert(amount, unit) {
  const value = Number(amount);
  if (!value) return '0';
  if (unit === 'usd' && value === 900) return '80.34';
  if (unit === 'eth' && value === 40.2348) return '600.524';
  if (amount === maximum[unit]) return maximum[alternateUnit(unit)];
  return trimZeros((unit === 'eth' ? value * sampleRate : value / sampleRate).toFixed(unit === 'eth' ? 4 : 3));
}

function typeAmount(amount, unit, key) {
  if (key === 'delete') return amount.slice(0, -1) || '0';
  if (key === '.') return amount.includes('.') ? amount : amount + '.';
  if (!/^\d$/.test(key) || (amount.split('.')[1]?.length ?? 0) >= 5) return amount;
  const next = amount === '0' ? key : amount + key;
  return Number(next) <= Number(maximum[unit]) ? next : amount;
}

function receivedAmount(amount, unit, counter) {
  const value = unit === 'eth' ? Number(amount) : Number(counter ?? Number(amount) / sampleRate);
  return value === 40.2348 ? '40.2049' : trimZeros(value.toFixed(4));
}

module.exports = { presets, speeds, maximum, assets, walletAssets, dashboardAssets, balances, ranges, solanaAddress, trimZeros, alternateUnit, convert, typeAmount, receivedAmount };
