import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { animate } from 'framer-motion';

export const ReducedMotion = createContext(false);
export const slideDuration = 0.1;

export function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduced(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduced;
}

// Framer Motion supplies the timing and values. React Native applies them to native views.
export function playMotion(from, to, { duration = slideDuration, ease = 'easeInOut', delay = 0, update, complete, reduced } = {}) {
  if (reduced) {
    update(to);
    complete?.();
    return () => {};
  }
  const playback = animate(from, to, { type: 'tween', duration, ease, delay, onUpdate: update, onComplete: complete });
  return () => playback.stop();
}

export function useMotionProgress({ from = 0, to = 1, duration = slideDuration, ease = 'easeInOut', delay = 0, replay } = {}) {
  const reduced = useContext(ReducedMotion);
  const value = useRef(new Animated.Value(reduced ? to : from)).current;
  useEffect(() => {
    value.setValue(reduced ? to : from);
    return playMotion(from, to, { duration, ease, delay, reduced, update: next => value.setValue(next) });
  }, [value, from, to, duration, ease, delay, reduced, replay]);
  return value;
}

export function useGlide(target) {
  const reduced = useContext(ReducedMotion);
  const position = useRef(target);
  const value = useRef(new Animated.Value(target)).current;
  useEffect(() => {
    if (position.current === target) return;
    return playMotion(position.current, target, { reduced, update: next => {
      position.current = next;
      value.setValue(next);
    } });
  }, [value, target, reduced]);
  return value;
}
