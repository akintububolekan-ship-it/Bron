const app = document.querySelector('#app');
const confirmationPill = document.querySelector('.confirmation-pill');
const confirmationStatus = document.querySelector('#confirmation-status');
const amountResizeObserver = new ResizeObserver(([{ target }]) => fitAmount(target));

const frames = {
  'wallet-dashboard': { figmaNode: '25:58838', screen: 'wallet', tab: 'dashboard' },
  'wallet-coins': { figmaNode: '29:18647', screen: 'wallet', tab: 'coins' },
  'wallet-actions': { figmaNode: '356:18563', screen: 'wallet', tab: 'dashboard', quickActions: true },
  explore: { figmaNode: '72:15131', screen: 'explore' },
  'explore-actions': { screen: 'explore', quickActions: true },
  'wallet-settings': { figmaNode: '35:9179', screen: 'profile' },
  solana: { figmaNode: '30:7976', screen: 'asset' },
  'wallet-pending': { id: '32516', screen: 'wallet', pending: true },
  'wallet-complete': { id: '32854', screen: 'wallet' },
  'send-usd': { id: '30188', screen: 'entry', unit: 'usd', amount: '0' },
  'send-usd-entered': { id: '30263', screen: 'entry', unit: 'usd', amount: '900' },
  'send-eth': { id: '30338', screen: 'entry', unit: 'eth', amount: '0' },
  'send-eth-entered': { id: '30413', screen: 'entry', unit: 'eth', amount: '40.23480' },
  'send-eth-max': { id: '30706', screen: 'entry', unit: 'eth', amount: '300' },
  'review': { id: '30488', screen: 'review', unit: 'eth', amount: '40.23480' },
  'speed-standard': { id: '30953', screen: 'review', unit: 'usd', amount: '2295', speed: 0, overlay: true },
  'speed-fast': { id: '31557', screen: 'review', unit: 'eth', amount: '40.23480', speed: 1, overlay: true },
  'speed-fast-selected': { id: '31737', screen: 'review', unit: 'eth', amount: '40.23480', speed: 1, overlay: true },
  'speed-priority': { id: '31917', screen: 'review', unit: 'eth', amount: '40.23480', speed: 2, overlay: true },
  'success': { id: '32327', screen: 'success', received: '40.2049' },
  'transaction-history': { screen: 'transactions' },
};

const speeds = [
  { name: 'Standard', eta: '8min', fee: 0.92, icon: 'standard' },
  { name: 'Fast', eta: '4min', fee: 1.85, icon: 'fast' },
  { name: 'Priority', eta: '50sec', fee: 2.72, icon: 'priority' },
];
const presets = ['0.1', '0.2', '0.5', '0.8', '1.0', '1.5'];
const startRoute = 'send-usd';
const maxFractionDigits = 5;
const walletBalanceUsd = 5034.0245;
const maximum = { usd: (Math.floor(walletBalanceUsd * 100) / 100).toFixed(2), eth: '300' };
const sampleRate = walletBalanceUsd / Number(maximum.eth);
const state = {
  tab: 'dashboard', period: '1H', settings: false, sendUnit: 'usd',
  walletName: 'Bran’s Wallet', notifications: true, exploreTab: 'Watchlist', assetPeriod: '1H',
};
const ranges = ['1H', '1W', '1M', '1Y'];
const walletSections = ['wallet', 'explore', 'profile'];
const walletSectionRoutes = { dashboard: 'wallet-dashboard', settings: 'wallet-settings', explore: 'explore' };
const walletSlideTiming = { duration: 100, easing: 'ease-in-out' };
const solanaAddress = 'Xmdj......6lsUcvHOjcdP';
const completedTransfers = [];
let frame;
let confirmationTimer;

function icon(name, className = '', extension = 'svg') {
  return `<img class="${className}" src="assets/${name}.${extension}" alt="" draggable="false">`;
}

function readFrame() {
  clearConfirmation();
  const requestedRoute = location.hash.slice(1);
  const name = Object.hasOwn(frames, requestedRoute) ? requestedRoute : startRoute;
  if (name !== requestedRoute) history.replaceState(null, '', `#${name}`);
  frame = { speed: 0, ...frames[name], ...history.state?.transfer, name };
  state.settings = false;
  render();
}

function navigate(name, transfer = {}, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({ transfer }, '', `#${name}`);
  readFrame();
}

function sendRoute(unit, amount) {
  if (unit === 'eth' && amount === maximum.eth) return 'send-eth-max';
  return `send-${unit}${Number(amount) ? '-entered' : ''}`;
}

function fitAmount(output) {
  const availableWidth = output.clientWidth - 1;
  if (availableWidth <= 0) return;

  const digitCount = output.querySelector('.amount-digits').textContent.replace(/\D/g, '').length;
  const startingScale = Math.min(1, 9.5 / Math.max(1, digitCount));
  output.style.setProperty('--amount-scale', startingScale);

  const textWidth = output.querySelector('.amount-main').offsetWidth;
  if (textWidth > availableWidth) {
    output.style.setProperty('--amount-scale', startingScale * availableWidth / textWidth);
  }
}

function animateRemovedDigit(digits) {
  const text = digits.lastElementChild?.firstChild ?? digits.lastChild;
  const range = document.createRange();
  range.setStart(text, text.length - 1);
  range.setEnd(text, text.length);
  const { left, top, width, height } = range.getBoundingClientRect();
  const style = getComputedStyle(digits);

  const sampleSize = 2;
  const particleSize = 1;
  const particleOffset = (sampleSize - particleSize) / 2;
  const columns = Math.ceil(width / sampleSize);
  const rows = Math.ceil(height / sampleSize);
  const mask = document.createElement('canvas');
  mask.width = columns * sampleSize;
  mask.height = rows * sampleSize;
  const context = mask.getContext('2d', { willReadFrequently: true });
  if (!context || !mask.width || !mask.height) return;

  const glyph = text.data.at(-1);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent } = context.measureText(glyph);
  context.fillText(glyph, 0, (height + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2);
  const { data } = context.getImageData(0, 0, mask.width, mask.height);
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const debris = document.createElement('span');
  debris.className = 'removed-digit';
  debris.setAttribute('aria-hidden', 'true');
  Object.assign(debris.style, {
    left: `${left}px`,
    top: `${top}px`,
    color: style.color,
  });

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * sampleSize;
      const y = row * sampleSize;
      const threshold = (bayer[row % 4][column % 4] + 0.5) / 16;
      const sample = ((y + 1) * mask.width + x + 1) * 4 + 3;
      if (data[sample] / 255 <= threshold) continue;

      const variation = ((column * 37 + row * 53 + column * row * 11) % 101) / 100;
      const distanceFromCenter = (2 * x + sampleSize) / width - 1;
      const particle = document.createElement('span');
      Object.assign(particle.style, {
        left: `${x + particleOffset}px`,
        top: `${y + particleOffset}px`,
        width: `${particleSize}px`,
        height: `${particleSize}px`,
      });
      particle.style.setProperty('--particle-drift', `${distanceFromCenter * 28 + (variation - 0.5) * 26}px`);
      particle.style.setProperty('--particle-lift', `${-(10 + variation * 25 + (1 - y / height) * 9)}px`);
      particle.style.setProperty('--particle-curve', `${(threshold - 0.5) * 10}px`);
      particle.style.setProperty('--particle-opacity', 1 - threshold * 0.45);
      particle.style.setProperty('--particle-stagger', threshold * 0.2);
      debris.append(particle);
    }
  }
  if (!debris.childElementCount) return;
  const removeDebris = () => debris.remove();
  debris.addEventListener('animationend', removeDebris, { once: true });
  debris.addEventListener('animationcancel', removeDebris, { once: true });
  app.append(debris);
}

function editAmount(unit, amount, key = '') {
  const name = sendRoute(unit, amount);
  if (unit !== frame.unit) {
    navigate(name, { unit, amount }, true);
    return;
  }

  const amountValue = app.querySelector('.amount-value');
  const digits = amountValue.querySelector('.amount-digits');
  for (const animation of amountValue.getAnimations({ subtree: true })) {
    if (animation.animationName === 'amount-digit-in' || animation.id === 'amount-unit-swap') {
      animation.finish();
    }
  }
  app.querySelector('.removed-digit')?.remove();
  const animateDelete = key === 'delete' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealZero = animateDelete && frame.amount.length === 1;
  if (animateDelete) animateRemovedDigit(digits);

  history.replaceState({ transfer: { unit, amount } }, '', `#${name}`);
  frame = { ...frames[name], name, unit, amount, speed: 0 };
  app.dataset.figmaNode = `80:${frame.id}`;

  if (key && key !== 'delete') {
    const digit = document.createElement('span');
    digit.className = 'amount-digit-enter';
    digit.textContent = key;
    digits.replaceChildren(amount.slice(0, -1), digit);
  } else {
    digits.textContent = amount;
  }
  digits.classList.toggle('amount-reset-in', revealZero);
  fitAmount(amountValue.querySelector('.amount-number'));
  amountValue.querySelector('.amount-counterpart').innerHTML = convertedAmount();
  app.querySelector('.max').classList.toggle('max--set', amount === maximum[unit]);
  app.querySelector('[data-action="proceed"]').setAttribute('aria-disabled', String(!Number(amount)));
}

function convert(value, from) {
  const amount = Number(value);
  if (!amount) return '0';
  if (from === 'usd' && amount === 900) return '80.340';
  if (from === 'eth' && amount === 40.2348) return '600.5240';
  if (value === maximum[from]) return maximum[from === 'eth' ? 'usd' : 'eth'];
  return (from === 'eth' ? amount * sampleRate : amount / sampleRate).toFixed(from === 'eth' ? 4 : 3);
}

function trimTrailingZeros(amount) {
  return amount.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

function amountInOtherUnit() {
  return frame.counterAmount ?? trimTrailingZeros(convert(frame.amount, frame.unit));
}

function moveAmount(element, from) {
  const to = element.getBoundingClientRect();
  const x = from.left - to.left;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  const scale = from.height / to.height;
  element.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }],
    { id: 'amount-unit-swap', duration: 100, easing: 'ease-in-out' }
  );
}

function swapAmountUnit() {
  const unit = frame.unit === 'eth' ? 'usd' : 'eth';
  const amount = amountInOtherUnit();
  const transfer = { unit, amount, counterAmount: frame.amount };
  const name = sendRoute(unit, amount);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    navigate(name, transfer, true);
    return;
  }

  const oldMain = app.querySelector('.amount-main').getBoundingClientRect();
  const oldCounterpart = app.querySelector('.amount-counterpart').getBoundingClientRect();
  navigate(name, transfer, true);
  moveAmount(app.querySelector('.amount-main'), oldCounterpart);
  moveAmount(app.querySelector('.amount-counterpart'), oldMain);
}

function recipient() {
  return `<section class="recipient" aria-label="Recipient">
    <span class="recipient-label">Send ETH To</span>
    <div class="recipient-chip">
      <span class="recipient-avatar">
        ${icon('recipient', 'recipient-photo', 'png')}
        ${icon('recipient-flourish', 'recipient-flourish')}
      </span>
      <strong>Mainoo. Eth</strong>${icon('verified')}
    </div>
    <p>Please Note That Every Transaction Is Tracked, Audited And Reviewed Before Being Processed</p>
  </section>`;
}

function sendHeading(showBack) {
  return `<header class="send-heading">
    ${showBack ? `<button class="back" data-action="back" aria-label="Back">${icon('back')}</button>` : ''}
    <h1>Send</h1>
  </header>${recipient()}`;
}

function convertedAmount() {
  const usd = frame.unit === 'usd';
  return `${usd ? '' : '<span class="unit">$</span>'}${trimTrailingZeros(amountInOtherUnit())}${usd ? '<span class="unit">eth</span>' : ''}`;
}

function amountDisplay(editable) {
  const usd = frame.unit === 'usd';
  const atMax = frame.amount === maximum[frame.unit];
  const currency = usd ? '<span class="currency-sign">$</span>' : '';
  const caret = editable ? '<span class="amount-caret" aria-hidden="true"></span>' : '';
  const digits = editable ? frame.amount : trimTrailingZeros(frame.amount);
  const amount = `${currency}<span class="amount-digits">${digits}</span>${caret}`;
  const conversion = `<span class="amount-counterpart">${convertedAmount()}</span>`;
  return `<div class="amount-value">
    <div class="amount-line">
      <output class="amount-number" aria-label="Amount in ${usd ? 'US dollars' : 'Ethereum'}"${editable ? ' aria-live="polite"' : ''}><span class="amount-main">${amount}</span></output>
      ${editable ? `<button class="max ${atMax ? 'max--set' : ''}" data-action="max">Max <span>${usd ? `$${maximum.usd}` : `${maximum.eth} ETH`}</span></button>` : ''}
    </div>
    ${editable
      ? `<button class="conversion pill" data-action="unit" aria-label="Switch amount to ${usd ? 'Ethereum' : 'US dollars'}">${conversion}</button>`
      : `<span class="conversion pill">${conversion}</span>`}
  </div>`;
}

function entry() {
  return `<main class="send entry">
    ${sendHeading(false)}
    <section class="entry-details" aria-label="Transfer amount">
      <h2>Enter Amount</h2>
      <div class="presets" aria-label="Preset Ethereum amounts">
        ${presets.map(value => `<button data-action="preset" data-value="${value}" class="pill" aria-label="${value} ETH">${value}<span class="unit">eth</span></button>`).join('')}
      </div>
      ${amountDisplay(true)}
      <p class="gas-note">A <span>Gas Fee</span> Of <span>0.0001eth (0.24$) Per Eth</span> Will Be Charged On Every Transaction</p>
    </section>
    <div class="keypad" aria-label="Amount keypad">
      ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'delete'].map(value =>
        `<button data-action="key" data-value="${value}" ${value === 'delete' ? 'aria-label="Delete last digit"' : ''}>${value === 'delete' ? icon('delete') : value}</button>`
      ).join('')}
    </div>
    <button class="primary" data-action="proceed" aria-disabled="${!Number(frame.amount)}">Proceed</button>
  </main>`;
}

function feeButton(detached = false) {
  return `<button class="fee pill ${detached ? 'fee--detached' : ''}" data-action="speed" aria-label="Transaction speed and gas fee" aria-expanded="${Boolean(frame.overlay)}">
    -$${speeds[frame.speed].fee.toFixed(2)}${icon('fee-settings')}
  </button>`;
}

function speedPicker() {
  return `<div class="speed-scrim" data-action="close-speed"></div>
    ${feeButton(true)}
    <section class="speed-picker" role="dialog" aria-modal="true" aria-labelledby="speed-title" tabindex="-1">
      <svg class="speed-icon-filter" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="inactive-speed-icon" color-interpolation-filters="sRGB">
          <feFlood flood-color="currentColor" result="tint" />
          <feComposite in="tint" in2="SourceAlpha" operator="in" />
        </filter>
      </svg>
      <h2 id="speed-title">Transaction Speed</h2>
      <div role="group" aria-label="Available speeds">
        ${speeds.map(({ name, eta, icon: asset }, index) => {
          const standardArtwork = frame.name === 'speed-standard' && index === 2;
          return `<button data-action="select-speed" data-value="${index}" aria-pressed="${frame.speed === index}">
            ${standardArtwork ? icon('priority-standard', '', 'png') : icon(asset)}
            <span>${name}</span><small>Est. ${eta}</small>
          </button>`;
        }).join('')}
      </div>
      <p><span>Note:</span> Gas Fee Increase With Transaction Higher Speed</p>
    </section>`;
}

function review() {
  const overlay = frame.overlay;
  const designAmount = Number(frame.amount) === 40.2348 || frame.name === 'speed-standard';
  const dollars = Number(frame.unit === 'usd' ? frame.amount : amountInOtherUnit());
  const total = trimTrailingZeros(designAmount ? '601.1240' : (dollars + speeds[frame.speed].fee).toFixed(4));
  return `<main class="send review ${overlay ? 'review--overlay' : ''}">
    <div class="review-content" ${overlay ? 'inert' : ''}>
      ${sendHeading(true)}
      <section class="review-details" aria-label="Review transfer">
        <h2>Amount</h2>
        ${amountDisplay(false)}
        ${icon('divider', 'divider')}
        <dl class="fees">
          <div><dt>Payment Method</dt><dd>Wallet</dd></div>
          <div><dt>Route</dt><dd>ETH Whirlpool</dd></div>
          <div class="gas-row"><dt>Gas Fee</dt><dd>${overlay ? '' : feeButton()}</dd></div>
          <div><dt>Platform Fee</dt><dd class="positive">Sponsored</dd></div>
        </dl>
        ${icon('divider', 'divider')}
        <dl class="total"><div><dt>Total Fee</dt><dd>$${total}</dd></div></dl>
      </section>
      <p class="security-note">Transactions Are Securely Guarded By Bron’s Smart Token Controls And Bitcoin Blockchain ${icon('key')}</p>
      <button class="primary" data-action="confirm">${icon('scan')}Confirm</button>
    </div>
    ${overlay ? speedPicker() : ''}
  </main>`;
}

function success() {
  return `<main class="success">
    <button class="success-mark" data-action="new-transfer" aria-label="Start a new transfer">${icon('success')}</button>
    <h1>Transaction Successful</h1>
    <p>${frame.received} Eth Has Been Sent To Mainoo.Eth</p>
    <div class="success-actions">
      <button class="primary" data-action="new-transfer">Send Another Transfer</button>
      <button class="text-button" data-action="return-home">Return to Homescreen</button>
    </div>
  </main>`;
}

function transactionHistory() {
  const transfers = completedTransfers.length || frame.fromWallet ? completedTransfers : [frame.received ?? frames.success.received];
  return `<main class="send transaction-history">
    <header class="send-heading">
      <button class="back" data-action="back" aria-label="${frame.fromWallet ? 'Back to wallet' : 'Back to transaction confirmation'}">${icon('back')}</button>
      <h1>Transaction History</h1>
    </header>
    ${transfers.length ? `<ul class="history-list">
      ${transfers.map(amount => `<li>
        <div><strong>Sent Ethereum</strong><span>Mainoo.Eth</span></div>
        <div><strong>${amount} ETH</strong><span class="positive">Completed</span></div>
      </li>`).join('')}
    </ul>` : '<p class="history-empty">No completed transfers yet.</p>'}
  </main>`;
}

function coinList(showAll, legacy) {
  const ethereum = ['Ethereum', '0.23923 ETH', 'ethereum', 'ethereum'];
  const coins = showAll && !legacy
    ? [ethereum, ['Tether', '0.2392 USDT', 'tether', 'tether'], ['Solana', '0.23923 SOL', 'solana', 'solana'], ['Polkadot', '0.23923 DOT', 'polkadot', 'polkadot']]
    : [ethereum, ['USDC', '0.23923 ETH', 'usdc', 'ethereum']];
  return `<ul class="coins" aria-label="Coins">${coins.map(([name, amount, style, asset]) => {
    const content = `
      <span class="coin-icon ${style}">${icon(asset)}</span>
      <span class="coin-name"><strong>${name}</strong><small>${amount}</small></span>
      <span class="coin-value">17.65$<small class="${name === 'Ethereum' ? 'negative">-2.75%' : 'positive">+2.75%'}</small></span>`;
    if (legacy || name === 'Ethereum') {
      return `<li><button class="coin-row" data-action="start-eth" aria-label="Send Ethereum">${content}</button></li>`;
    }
    return `<li>${name === 'Solana'
      ? `<button class="coin-row" data-action="open-solana">${content}</button>`
      : `<div class="coin-row">${content}</div>`}</li>`;
  }).join('')}</ul>`;
}

function walletAction(action, label, expanded = '') {
  return `<button class="wallet-action" data-action="${action}" aria-label="${label}" ${expanded}>
    ${icon('action')}${icon('action-center', 'action-center')}
  </button>`;
}

function walletActions() {
  return `<div class="wallet-action-scrim" data-action="close-wallet-actions" aria-hidden="true"></div>
    <section class="wallet-action-dialog" role="dialog" aria-modal="true" aria-label="Wallet actions">
      <div class="wallet-action-options">
        <button data-action="send-from-wallet"><span class="wallet-option-icon send-icon">${icon('wallet-send')}</span>Send</button>
        <button data-action="wallet-action-notice" data-value="Receive"><span class="wallet-option-icon receive-icon">${icon('wallet-receive')}</span>Receive</button>
        <button data-action="wallet-action-notice" data-value="Swap"><span class="wallet-option-icon swap-icon">${icon('wallet-swap')}</span>Swap</button>
        <p class="wallet-action-notice" role="status"></p>
      </div>
      ${walletAction('close-wallet-actions', 'Close wallet actions')}
    </section>`;
}

function closeWalletActions(section) {
  const dialog = app.querySelector('.wallet-action-dialog');
  if (dialog.dataset.closing) return;
  dialog.dataset.closing = 'true';

  const origin = frame.screen === 'explore' ? 'explore' : `wallet-${frame.tab}`;
  const destination = walletSectionRoutes[section];
  const dismiss = () => {
    if (!dialog.isConnected) return;
    if (destination && destination !== origin) navigate(destination, {}, true);
    else if (frame.openedFromWallet) history.back();
    else navigate(origin, {}, true);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dismiss();
    return;
  }

  const buttons = [...dialog.querySelectorAll('.wallet-action-options button')];
  const startingStyles = buttons.map(button => {
    const { opacity, transform } = getComputedStyle(button);
    return { opacity, transform };
  });
  dialog.classList.remove('wallet-action-dialog--enter');
  const stagger = 20;
  const duration = walletSlideTiming.duration - stagger * (buttons.length - 1);
  const exits = buttons.map((button, index) => button.animate([
    startingStyles[index],
    { opacity: 0, transform: 'translateY(var(--wallet-option-offset))' },
  ], { ...walletSlideTiming, duration, delay: index * stagger, fill: 'both' }).finished);
  Promise.allSettled(exits).then(dismiss);
}

function walletFooter(view, legacy = false, showAll = false) {
  const profile = view === 'profile';
  const exploring = view === 'explore';
  const onWallet = view === 'wallet';
  const walletIcon = onWallet ? 'wallet' : 'nav-card-explore';
  const exploreIcon = exploring ? 'nav-explore-active' : 'wallet-globe';
  const highlight = legacy ? '' : '<span class="wallet-nav-highlight" aria-hidden="true"></span>';
  return `<footer class="wallet-footer">
    <nav class="wallet-nav ${legacy ? '' : 'wallet-nav--sections'}" aria-label="Wallet navigation">
      <button data-action="${onWallet ? 'tab' : 'open-section'}" data-value="dashboard" aria-label="Wallet dashboard" aria-pressed="${onWallet && (!legacy || !showAll)}">${onWallet ? highlight : ''}${icon(walletIcon, onWallet ? '' : 'nav-reflected')}</button>
      ${legacy
        ? `<button data-action="tab" data-value="coins" aria-label="View coins" aria-pressed="${showAll}">${icon('globe')}</button>`
        : `<button data-action="open-section" data-value="explore" aria-label="Explore" aria-pressed="${exploring}">${exploring ? highlight : ''}${icon(exploreIcon)}</button>`}
      <button data-action="${legacy ? 'settings' : 'open-section'}" data-value="settings" aria-label="Wallet settings" ${legacy ? `aria-expanded="${state.settings}"` : `aria-pressed="${profile}"`}>${profile ? highlight : ''}${icon(profile ? 'nav-settings-active' : 'settings', profile ? 'wallet-nav-settings-icon' : '')}</button>
    </nav>
    ${legacy
      ? walletAction('start', 'Send Ethereum')
      : profile || frame.quickActions ? '' : walletAction('open-wallet-actions', 'Open wallet actions', 'aria-haspopup="dialog"')}
    ${legacy && state.settings ? `<section class="wallet-settings" aria-label="Wallet settings">
      <h2>Send amount currency</h2>
      <button data-action="preference" data-value="usd" aria-pressed="${state.sendUnit === 'usd'}">USD</button>
      <button data-action="preference" data-value="eth" aria-pressed="${state.sendUnit === 'eth'}">ETH</button>
    </section>` : ''}
  </footer>`;
}

function wallet() {
  const legacy = !frame.figmaNode;
  const tab = frame.tab ?? state.tab;
  const showAll = tab === 'coins';
  const clock = legacy ? frame.pending ? 'clock-pending' : 'clock-complete' : 'wallet-clock';
  return `<main class="wallet ${legacy ? 'wallet--legacy' : ''} ${showAll ? 'wallet--coins' : ''}">
    <div class="wallet-content" ${frame.quickActions ? 'inert' : ''}>
    <div class="wallet-scroll">
      <header class="wallet-heading">
        <span class="wallet-avatar"></span><h1 data-wallet-name></h1>
        <button data-action="activity" class="activity" aria-label="${legacy ? frame.pending ? 'Pending transaction' : 'Completed transaction' : 'Transaction history'}">
          ${icon(clock)}
        </button>
      </header>
      <nav class="wallet-tabs" aria-label="Wallet views">
        <button data-action="tab" data-value="dashboard" aria-pressed="${!showAll}">Dashboard</button>
        <button data-action="tab" data-value="coins" aria-pressed="${showAll}">Coins</button>
      </nav>
      ${!showAll ? `<section class="portfolio" aria-label="Wallet balance">
        <p>Total Balance</p>
        <div class="balance"><strong>$400.<span>903</span></strong>
          <small>-2%${icon('balance-arrow')}</small>
        </div>
        <div class="chart" role="img" aria-label="Portfolio balance trend over ${state.period}">
          <div class="chart-artwork">
            ${icon(legacy ? 'chart' : 'wallet-chart', 'chart-line')}${icon('chart-dot', 'chart-dot')}
            ${icon(legacy ? 'chart-marker-line' : 'wallet-chart-marker-line', 'chart-marker-line')}${icon('chart-marker', 'chart-marker')}
            <span class="chart-label">$600.90</span>
          </div>
        </div>
        <div class="periods" aria-label="Chart time range">
          ${ranges.map(period =>
            `<button data-action="period" data-value="${period}" aria-pressed="${state.period === period}">${period}</button>`
          ).join('')}
        </div>
        <div class="wallet-separator">
          ${icon(legacy ? 'divider' : 'wallet-divider', 'divider')}
          ${frame.pending ? `<button class="wallet-action" data-action="start" aria-label="Send Ethereum">${icon('action')}${icon('action-center', 'action-center')}</button>` : ''}
        </div>
        <div class="promotion">
          <div class="banner"><p>Stake Your Sol For Cash On Unboard Solana Marketplace</p>${icon('stake', '', 'png')}</div>
          ${icon('pages', 'pages')}
        </div>
      </section>` : legacy ? '' : `<div class="wallet-separator">${icon('coins-divider', 'divider')}</div>`}
      ${coinList(showAll, legacy)}
    </div>
    ${walletFooter('wallet', legacy, showAll)}
    </div>
    ${frame.quickActions ? walletActions() : ''}
  </main>`;
}

const exploreCoins = [
  ['Bitcoin', 'BTC', 'btc', false],
  ['Ethereum', 'ETH', 'ethereum', false],
  ['Tether', 'USDT', 'tether', true],
  ['Solana', 'SOL', 'explore-solana', true],
  ['Binance Coin', 'BIC', 'bnb', true],
  ['Cardano', 'ADA', 'ada', false],
  ['Xrp', 'XRP', 'xrp', true],
  ['Tron', 'TRX', 'trx', false],
  ['Polkadot', 'DOT', 'polkadot', true],
];

function explore() {
  const coins = [...exploreCoins];
  if (state.exploreTab === 'Top Assets') coins.splice(5);
  if (state.exploreTab === 'Trending') coins.sort((a, b) => Number(b[3]) - Number(a[3]));
  return `<main class="wallet explore">
    <div class="wallet-content" ${frame.quickActions ? 'inert' : ''}>
      <div class="wallet-scroll">
        <h1>Explore</h1>
        <nav class="wallet-tabs" aria-label="Explore views">
          ${['Watchlist', 'Top Assets', 'Trending'].map(tab =>
            `<button data-action="explore-tab" data-value="${tab}" aria-pressed="${state.exploreTab === tab}">${tab}</button>`
          ).join('')}
        </nav>
        <ul class="coins" aria-label="${state.exploreTab}">
          ${coins.map(([name, symbol, asset, up]) => {
            const content = `
              <span class="coin-icon explore-${symbol.toLowerCase()}">${icon(asset, symbol === 'ETH' ? 'nav-reflected' : '')}</span>
              <span class="coin-name"><strong>${name}</strong><small>${symbol}</small></span>
              <span class="coin-value">17.65$<small class="${up ? 'positive">+2.75%' : 'negative">-2.75%'}</small></span>`;
            return `<li>${symbol === 'SOL'
              ? `<button class="coin-row" data-action="open-solana">${content}</button>`
              : `<div class="coin-row">${content}</div>`}</li>`;
          }).join('')}
        </ul>
      </div>
      ${walletFooter('explore')}
    </div>
    ${frame.quickActions ? walletActions() : ''}
  </main>`;
}

const profileOptions = [
  ['Edit Wallet', 'profile-language', 'edit'],
  ['Notifications', 'profile-notifications', 'notifications'],
  ['Contacts', 'profile-contacts', 'contacts'],
  ['Rai', 'profile-rai', 'rai'],
  ['Taxes', 'profile-taxes', 'taxes'],
  ['App Language', 'profile-language', 'language'],
];

function profile() {
  return `<main class="wallet profile">
    <div class="wallet-scroll">
      <header class="profile-heading">
        <span class="wallet-avatar"></span>
        <h1 data-wallet-name></h1>
        <p>Y3xie48k9od04nf04w0s30g906</p>
      </header>
      <div class="profile-options">
        <ul>
          ${profileOptions.map(([name, asset, style]) => `<li>
            <button data-action="profile-option" data-value="${name}">
              <span class="profile-icon profile-icon--${style}">${icon(asset)}</span>${name}
            </button>
          </li>`).join('')}
        </ul>
        ${icon('profile-divider', 'divider')}
        <ul>
          ${['Support', 'Follow Us', 'Terms And Conditions'].map(name =>
            `<li><button data-action="profile-option" data-value="${name}">${name}</button></li>`
          ).join('')}
        </ul>
        ${icon('profile-divider', 'divider')}
        <button class="negative" data-action="profile-option" data-value="Delete Account">Delete Account</button>
      </div>
    </div>
    ${walletFooter('profile')}
    ${screenDialog()}
  </main>`;
}

function assetHistory() {
  const trades = [
    ['22th | Jan | 2026', [['Eth-Sol', '+20.02 SOL', '+$120', 'ethereum'], ['Sol-Usdt', '-20.02 SOL', '-$120', 'solana-outline']]],
    ['25th | Jan | 2026', [['Sol-Eth', '-20.02 SOL', '$120', 'solana-outline'], ['Sol-Usdt', '-20.02 SOL', '$120', 'solana-outline']]],
  ];
  return `<section class="asset-history" aria-label="Solana trade history" tabindex="-1">
    ${trades.map(([date, rows]) => `<section>
      <h2>${date}</h2>
      <ul>
        ${rows.map(([name, amount, dollars, asset]) => `<li class="coin-row">
          <span class="coin-icon ${asset}">${icon(asset)}</span>
          <span class="coin-name"><strong>${name}</strong><small>Local Trading Pool</small></span>
          <span class="coin-value ${amount.startsWith('+') ? 'positive' : 'negative'}">${amount}<small>${dollars}</small></span>
        </li>`).join('')}
      </ul>
    </section>`).join('')}
  </section>`;
}

function asset() {
  return `<main class="wallet asset">
    <div class="wallet-scroll">
      <div class="asset-toolbar">
        <button data-action="asset-back" aria-label="Back">${icon('back', 'nav-reflected')}</button>
        <button data-action="asset-history" aria-label="Solana trade history">${icon('wallet-clock', 'nav-reflected')}</button>
      </div>
      <header class="asset-heading">
        <span class="coin-icon solana">${icon('solana-detail')}</span>
        <div><h1>Solana</h1><p>${solanaAddress}</p></div>
      </header>
      <section aria-label="Solana price">
        <div class="asset-price">
          <p>Price</p>
          <div class="balance"><strong>$128.<span>50</span></strong><small>-2% ${icon('balance-arrow')}</small></div>
        </div>
        <div class="chart asset-chart" role="img" aria-label="Solana price trend over ${state.assetPeriod}">
          ${icon('asset-chart-fill', 'asset-chart-fill')}
          ${icon('asset-chart-stroke', 'asset-chart-stroke')}
          ${icon('asset-marker-line', 'asset-marker-line')}
          <div class="asset-marker">
            ${icon('asset-marker')}
            <span>${icon('asset-marker-icon')}$200.90</span>
          </div>
          ${icon('chart-dot', 'asset-chart-dot')}
        </div>
        <div class="periods" aria-label="Solana chart time range">
          ${ranges.map(period => `<button data-action="asset-period" data-value="${period}" aria-pressed="${state.assetPeriod === period}">${period}</button>`).join('')}
        </div>
      </section>
      <div class="asset-details">
        <div class="asset-metrics">
          <dl>
            <div><dt>Volume 24h</dt><dd>$23.66B</dd></div>
            <div><dt>Mint Address</dt><dd>${solanaAddress}</dd></div>
          </dl>
          <button data-action="asset-more">See More ${icon('asset-more')}</button>
        </div>
        ${icon('asset-divider', 'divider')}
        <section class="asset-balance" aria-label="Your Solana balance">
          <p>Your Balance</p>
          <strong>100 <span>SOL</span></strong>
          <small>$12800.05</small>
        </section>
        ${icon('asset-divider', 'divider')}
        ${assetHistory()}
      </div>
    </div>
    <footer class="wallet-footer asset-footer">
      <button class="asset-footer-icon" data-action="open-section" data-value="explore" aria-label="Explore">${icon('asset-globe')}</button>
      <div class="asset-trade">
        <button data-action="asset-notice" data-value="Buy">${icon('asset-buy', 'nav-reflected')}Buy</button>
        <button data-action="asset-notice" data-value="Swap">${icon('asset-swap')}Swap</button>
      </div>
      <button class="asset-footer-icon" data-action="asset-notice" data-value="Reactions" aria-label="Reactions">${icon('asset-emoji', 'nav-reflected')}</button>
    </footer>
    ${screenDialog()}
  </main>`;
}

function screenDialog() {
  return `<dialog class="wallet-dialog" aria-labelledby="wallet-dialog-title">
    <form method="dialog">
      <h2 id="wallet-dialog-title"></h2>
      <div class="wallet-dialog-content"></div>
      <div class="wallet-dialog-controls">
        <button value="save" class="primary" hidden>Save</button>
        <button value="cancel" formnovalidate>Close</button>
      </div>
    </form>
  </dialog>`;
}

function openScreenDialog(title, content, save) {
  const dialog = app.querySelector('.wallet-dialog');
  const form = dialog.querySelector('form');
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('.wallet-dialog-content').innerHTML = content;
  form.querySelector('[value="save"]').hidden = !save;
  form.onsubmit = event => {
    if (event.submitter?.value !== 'save' || !save) return;
    save(new FormData(form));
  };
  dialog.showModal();
  return form;
}

function openProfileOption(title) {
  if (title === 'Edit Wallet') {
    const form = openScreenDialog(title, `
      <label>Wallet name <input name="name" maxlength="30" required></label>
      <label>Send amount currency <select name="currency"><option value="usd">USD</option><option value="eth">ETH</option></select></label>`, data => {
      state.walletName = data.get('name').trim() || state.walletName;
      state.sendUnit = data.get('currency');
      app.querySelector('[data-wallet-name]').textContent = state.walletName;
    });
    form.elements.name.value = state.walletName;
    form.elements.currency.value = state.sendUnit;
  } else if (title === 'Notifications') {
    openScreenDialog(title,
      `<label><input name="enabled" type="checkbox" ${state.notifications ? 'checked' : ''}> Enable notifications</label>`,
      data => { state.notifications = data.has('enabled'); });
  } else {
    openScreenDialog(title, '<p>This option is unavailable in this demo.</p>');
  }
}

function slideWalletSection(screen, previous, direction) {
  const highlight = screen.querySelector('.wallet-nav-highlight');
  const target = highlight.getBoundingClientRect();
  const start = previous.highlight;
  highlight.animate([
    { transform: `translate(${start.x - target.x}px, ${start.y - target.y}px) scale(${start.width / target.width}, ${start.height / target.height})` },
    { transform: 'none' },
  ], walletSlideTiming);

  const incoming = screen.querySelector('.wallet-scroll');
  const outgoing = document.createElement('div');
  outgoing.className = `wallet-section-leaving ${previous.classes}`;
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  for (const animation of previous.scroll.getAnimations()) animation.cancel();
  outgoing.append(previous.scroll);
  screen.append(outgoing);
  previous.scroll.scrollTop = previous.scrollTop;
  incoming.animate([
    { transform: `translateX(${direction * 100}%)` },
    { transform: 'none' },
  ], walletSlideTiming);
  const leave = outgoing.animate([
    { transform: 'none' },
    { transform: `translateX(${direction * -100}%)` },
  ], walletSlideTiming);
  leave.finished.then(() => outgoing.remove(), () => outgoing.remove());
}

function render() {
  const previous = document.activeElement;
  const action = previous?.dataset.action;
  const value = previous?.dataset.value;
  const previousRoot = app.firstElementChild;
  const previousScreen = previousRoot?.dataset.screen;
  const hadSpeedPicker = Boolean(app.querySelector('.speed-picker'));
  const hadWalletActions = Boolean(app.querySelector('.wallet-action-dialog'));
  const hadChart = Boolean(app.querySelector('.chart-artwork'));
  const previousScroll = app.querySelector('.wallet-scroll');
  const walletScroll = previousScroll?.scrollTop;
  const previousHighlight = app.querySelector('.wallet-nav-highlight')?.getBoundingClientRect();
  if (frame.figmaNode) app.dataset.figmaNode = frame.figmaNode;
  else if (frame.id) app.dataset.figmaNode = `80:${frame.id}`;
  else delete app.dataset.figmaNode;
  app.innerHTML = { wallet, entry, review, success, transactions: transactionHistory, explore, profile, asset }[frame.screen]();
  const screen = app.firstElementChild;
  screen.dataset.screen = frame.screen;
  const walletName = screen.querySelector('[data-wallet-name]');
  if (walletName) walletName.textContent = state.walletName;
  if (frame.name === 'wallet-dashboard' && !hadChart) {
    screen.querySelector('.chart-artwork').classList.add('chart-artwork--enter');
  }
  amountResizeObserver.disconnect();
  const output = screen.querySelector('.amount-number');
  if (output) {
    fitAmount(output);
    amountResizeObserver.observe(output);
  }
  const dialog = app.querySelector('.speed-picker');
  const quickActions = app.querySelector('.wallet-action-dialog');
  if (quickActions || (hadWalletActions && previousScreen === frame.screen)) {
    const scroll = screen.querySelector('.wallet-scroll');
    if (scroll && walletScroll) scroll.scrollTop = walletScroll;
  }
  const direction = Math.sign(walletSections.indexOf(frame.screen) - walletSections.indexOf(previousScreen));
  if (direction && previousHighlight && screen.querySelector('.wallet-nav-highlight')
    && !quickActions && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const classes = [...previousRoot.classList].filter(name => name !== 'screen-enter').join(' ');
    slideWalletSection(screen, { highlight: previousHighlight, scroll: previousScroll, scrollTop: walletScroll, classes }, direction);
  } else if (previousScreen && previousScreen !== frame.screen) {
    screen.classList.add('screen-enter');
  } else if (previousScreen === 'review' && hadSpeedPicker !== Boolean(dialog)) {
    screen.classList.add(dialog ? 'speed-enter' : 'speed-dismiss');
  }
  if (dialog) {
    dialog.focus({ preventScroll: true });
  } else if (quickActions) {
    if (previousScreen === frame.screen && !hadWalletActions) {
      quickActions.classList.add('wallet-action-dialog--enter');
    }
    quickActions.querySelector('button').focus({ preventScroll: true });
  } else if (hadWalletActions) {
    const focusTarget = previousScreen === frame.screen
      ? screen.querySelector('[data-action="open-wallet-actions"]')
      : screen.querySelector('.wallet-nav [aria-pressed="true"]');
    focusTarget?.focus({ preventScroll: true });
  } else if (action && previous.tagName === 'BUTTON') {
    const equivalent = [...app.querySelectorAll('button[data-action]')].find(button =>
      button.dataset.action === action && button.dataset.value === value);
    equivalent?.focus({ preventScroll: true });
  }
}

function typeAmount(key) {
  let amount = frame.amount;
  if (key === 'delete') {
    if (amount === '0') return;
    amount = amount.slice(0, -1) || '0';
  }
  else if (key === '.') {
    if (amount.includes('.')) return;
    amount += '.';
  } else {
    if ((amount.split('.')[1]?.length ?? 0) >= maxFractionDigits) return;
    amount = amount === '0' ? key : amount + key;
  }
  if (key === 'delete' || Number(amount) <= Number(maximum[frame.unit])) {
    editAmount(frame.unit, amount, key);
  }
}

function currentTransfer() {
  const { unit, amount, speed, counterAmount } = frame;
  return { unit, amount, speed, counterAmount };
}

function closeSpeed() {
  navigate('review', { ...currentTransfer(), overlay: false }, true);
  app.querySelector('.fee')?.focus({ preventScroll: true });
}

function clearConfirmation() {
  if (confirmationTimer === undefined) return;
  window.clearTimeout(confirmationTimer);
  confirmationTimer = undefined;
  confirmationPill.hidden = true;
  confirmationStatus.textContent = '';
}

function showConfirmationPhase(phase) {
  const verified = phase === 'verified';
  confirmationPill.dataset.phase = phase;
  confirmationPill.querySelector('.confirmation-label').textContent = verified ? 'Verified' : 'Verifying';
  confirmationStatus.textContent = verified ? 'Transaction verification complete.' : 'Verifying transaction.';
}

function confirmTransfer() {
  if (confirmationTimer !== undefined || frame.screen !== 'review' || frame.overlay) return;

  const value = frame.unit === 'eth' ? Number(frame.amount) : Number(frame.counterAmount ?? Number(frame.amount) / sampleRate);
  const received = value === 40.2348 ? '40.2049' : trimTrailingZeros(value.toFixed(4));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  app.querySelector('[data-action="confirm"]').disabled = true;
  confirmationPill.hidden = false;
  showConfirmationPhase('scanning');

  confirmationTimer = window.setTimeout(() => {
    showConfirmationPhase('verified');
    confirmationTimer = window.setTimeout(() => {
      completedTransfers.unshift(received);
      navigate('success', { received });
    }, reducedMotion ? 220 : 370);
  }, reducedMotion ? 180 : 700);
}

const actions = {
  start: () => navigate(`send-${state.sendUnit}`),
  'start-eth': () => navigate('send-eth'),
  'new-transfer': () => navigate('send-usd'),
  'return-home': () => navigate('wallet-dashboard'),
  activity: () => {
    if (frame.figmaNode) navigate('transaction-history', { fromWallet: true });
    else navigate(frame.pending ? 'review' : 'success');
  },
  back: () => {
    if (frame.screen === 'transactions') {
      if (!frame.fromWallet && frame.received === undefined) navigate('success', {}, true);
      else history.back();
    } else if (frame.screen === 'review') {
      navigate(sendRoute(frame.unit, frame.amount), currentTransfer());
    }
  },
  key: typeAmount,
  max: () => editAmount(frame.unit, maximum[frame.unit]),
  preset: value => editAmount('eth', value),
  unit: swapAmountUnit,
  proceed: () => { if (Number(frame.amount) > 0) navigate('review', currentTransfer()); },
  speed: () => frame.overlay ? closeSpeed() : navigate(['speed-standard', 'speed-fast', 'speed-priority'][frame.speed], currentTransfer()),
  'select-speed': value => {
    const speed = Number(value);
    if (speed === frame.speed) closeSpeed();
    else navigate(['speed-standard', 'speed-fast-selected', 'speed-priority'][speed], { ...currentTransfer(), speed }, true);
  },
  'close-speed': closeSpeed,
  confirm: confirmTransfer,
  tab: value => {
    if (frame.figmaNode && frame.tab !== value) navigate(`wallet-${value}`);
    else {
      state.tab = value;
      state.settings = false;
      render();
    }
  },
  'open-section': value => {
    const route = walletSectionRoutes[value];
    if (frame.name !== route) navigate(route);
  },
  'explore-tab': value => { state.exploreTab = value; render(); },
  'profile-option': openProfileOption,
  'open-solana': () => navigate('solana', { assetOrigin: frame.name }),
  'asset-back': () => {
    if (frame.assetOrigin) history.back();
    else navigate('explore', {}, true);
  },
  'asset-history': () => {
    const historySection = app.querySelector('.asset-history');
    historySection.focus({ preventScroll: true });
    historySection.scrollIntoView({ block: 'start' });
  },
  'asset-period': value => {
    state.assetPeriod = value;
    app.querySelector('.asset-chart').setAttribute('aria-label', `Solana price trend over ${value}`);
    for (const button of app.querySelectorAll('[data-action="asset-period"]')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === value));
    }
  },
  'asset-more': () => openScreenDialog('Solana', `<dl class="wallet-dialog-metrics">
    <div><dt>Network</dt><dd>Solana</dd></div>
    <div><dt>Volume 24h</dt><dd>$23.66B</dd></div>
    <div><dt>Mint Address</dt><dd>${solanaAddress}</dd></div>
  </dl>`),
  'asset-notice': value => openScreenDialog(value, '<p>This action is unavailable in this demo.</p>'),
  'open-wallet-actions': () => navigate(
    frame.screen === 'explore' ? 'explore-actions' : 'wallet-actions',
    { tab: frame.tab, openedFromWallet: true }
  ),
  'close-wallet-actions': closeWalletActions,
  'send-from-wallet': () => navigate(`send-${state.sendUnit}`, {}, true),
  'wallet-action-notice': value => {
    app.querySelector('.wallet-action-notice').textContent = `${value} is unavailable in this demo.`;
  },
  period: value => { state.period = value; render(); },
  settings: () => { state.settings = !state.settings; render(); },
  preference: value => { state.sendUnit = value; state.settings = false; render(); },
};

app.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.closest('.wallet-action-dialog[data-closing]')) return;
  if (control.classList.contains('wallet-action-scrim')) {
    // The modal keeps the backdrop inert. Only bottom navigation has a destination on backdrop clicks.
    const section = [...app.querySelectorAll('.wallet-nav--sections button')].find(button => {
      const { left, right, top, bottom } = button.getBoundingClientRect();
      return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    });
    closeWalletActions(section?.dataset.value);
    return;
  }
  actions[control.dataset.action](control.dataset.value);
});
document.addEventListener('keydown', event => {
  if (frame.quickActions && event.key === 'Escape') {
    event.preventDefault();
    actions['close-wallet-actions']();
    return;
  }
  if (frame.quickActions && event.key === 'Tab') {
    const buttons = [...app.querySelectorAll('.wallet-action-dialog button')];
    const first = buttons[0];
    const last = buttons.at(-1);
    if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
    return;
  }
  if (frame.overlay && event.key === 'Escape') {
    closeSpeed();
    return;
  }
  if (frame.overlay && event.key === 'Tab') {
    const options = [...app.querySelectorAll('.speed-picker button')];
    const index = options.indexOf(document.activeElement);
    if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === options.length - 1)) {
      event.preventDefault();
      options[event.shiftKey ? options.length - 1 : 0].focus();
    }
    return;
  }
  if (frame.screen !== 'entry' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (/^[0-9.]$/.test(event.key) || ['Backspace', 'Delete'].includes(event.key)) {
    event.preventDefault();
    typeAmount(event.key.length === 1 ? event.key : 'delete');
  }
});
window.addEventListener('popstate', readFrame);
readFrame();
document.fonts.ready.then(() => {
  const output = app.querySelector('.amount-number');
  if (output) fitAmount(output);
});
