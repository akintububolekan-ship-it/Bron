const assert = require('node:assert/strict');
const { test } = require('node:test');
const { convert, maximum, receivedAmount, typeAmount } = require('./wallet-data.cjs');

test('the keypad respects precision, balance, and decimal boundaries', () => {
  assert.equal(typeAmount('0', 'usd', '4'), '4');
  assert.equal(typeAmount('1.', 'eth', '.'), '1.');
  assert.equal(typeAmount('0.12345', 'eth', '6'), '0.12345');
  assert.equal(typeAmount('300', 'eth', '1'), '300');
  assert.equal(typeAmount('7', 'usd', 'delete'), '0');
  assert.equal(typeAmount('7', 'usd', 'invalid'), '7');
});

test('sample conversions and received amounts match the original transfer flow', () => {
  assert.equal(convert('900', 'usd'), '80.34');
  assert.equal(convert('40.23480', 'eth'), '600.524');
  assert.equal(convert(maximum.usd, 'usd'), maximum.eth);
  assert.equal(convert(maximum.eth, 'eth'), maximum.usd);
  assert.equal(receivedAmount('40.23480', 'eth'), '40.2049');
  assert.equal(receivedAmount('0.1', 'eth'), '0.1');
});

test('Framer Motion animates scalar values with a requestAnimationFrame host', async () => {
  global.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 4);
  global.cancelAnimationFrame = clearTimeout;
  try {
    const { animate } = require('framer-motion');
    const samples = [];
    const animation = animate(0, 1, { duration: 0.06, ease: 'easeInOut', onUpdate: value => samples.push(value) });
    await animation;
    assert(samples.some(value => value > 0 && value < 1));
    assert.equal(samples.at(-1), 1);
  } finally {
    delete global.requestAnimationFrame;
    delete global.cancelAnimationFrame;
  }
});
