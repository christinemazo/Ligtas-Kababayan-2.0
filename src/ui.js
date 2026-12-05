import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { STRINGS } from './constants';

const SCREEN_H = Dimensions.get('window').height;

export const LIGHT_C = {
  bg: '#F8FAFC',
  card: '#FFFFFF',
  surface: '#F1F5F9',
  tx: '#0F172A',
  mut: '#64748B',
  bd: '#E2E8F0',

  pri: '#102A43',
  priSoft: '#EBF1F6',
  sos: '#C62828',
  sosRing: 'rgba(198,40,40,0.16)',
  sosSoft: '#FDECEC',
  sosGlow: 'rgba(198,40,40,0.25)',

  water: '#168AAD',
  waterSoft: '#E4F5FB',
  mapBg: '#DCECF3',

  chip: '#F1F5F9',
  ok: '#198754',
  okSoft: '#E6F4EA',
  warn: '#9A5B00',
  warnSoft: '#FEF7E0',
  warning: '#F9AB00',

  navyDark: '#071B2D',
  redDark: '#941B1B',
  white: '#FFFFFF',
  handle: '#CBD5E1',
  backdrop: 'rgba(15, 23, 42, 0.56)',
};

export const DARK_C = {
  bg: '#0B1220',
  card: '#111A2E',
  surface: '#18243E',
  tx: '#F8FAFC',
  mut: '#94A3B8',
  bd: '#23324D',

  pri: '#38BDF8',
  priSoft: 'rgba(56, 189, 248, 0.14)',
  sos: '#EF4444',
  sosRing: 'rgba(239,68,68,0.20)',
  sosSoft: 'rgba(239, 68, 68, 0.15)',
  sosGlow: 'rgba(239,68,68,0.32)',

  water: '#38BDF8',
  waterSoft: 'rgba(56, 189, 248, 0.14)',
  mapBg: '#090F1A',

  chip: '#18243E',
  ok: '#22C55E',
  okSoft: 'rgba(34, 197, 94, 0.15)',
  warn: '#FBBF24',
  warnSoft: 'rgba(251, 191, 36, 0.15)',
  warning: '#FBBF24',

  navyDark: '#060B14',
  redDark: '#991B1B',
  white: '#FFFFFF',
  handle: '#334155',
  backdrop: 'rgba(2, 6, 23, 0.76)',
};

export const C = LIGHT_C;

const ThemeCtx = createContext({
  dark: false,
  c: LIGHT_C,
  toggleDark: () => {},
});

export function ThemeProvider({ dark, toggleDark, children }) {
  const c = dark ? DARK_C : LIGHT_C;
  return (
    <ThemeCtx.Provider value={{ dark, c, toggleDark }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export const useTheme = () => useContext(ThemeCtx);

const LangCtx = createContext({
  lang: 'en',
  setLang: () => {},
  t: STRINGS.en,
});

export function LanguageProvider({ lang, setLang, children }) {
  const t = STRINGS[lang] || STRINGS.en;
  return (
    <LangCtx.Provider value={{ lang, setLang, t }}>
      {children}
    </LangCtx.Provider>
  );
}

export const useLang = () => useContext(LangCtx);

export const s = StyleSheet.create({
  h2: {
    fontSize: 22,
    fontWeight: '800',
    color: C.tx,
    marginVertical: 6,
    letterSpacing: -0.4,
  },
  h3: {
    fontSize: 18,
    fontWeight: '700',
    color: C.tx,
    marginVertical: 7,
  },
  muted: {
    color: C.mut,
    marginVertical: 4,
    fontSize: 14,
    lineHeight: 21,
  },
  label: {
    fontWeight: '700',
    fontSize: 13.5,
    color: C.tx,
    marginTop: 14,
    marginBottom: 5,
  },
  code: {
    fontWeight: '800',
    color: C.sos,
    fontSize: 17,
  },
  bold: {
    fontWeight: '700',
    color: C.tx,
  },
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  pad: {
    padding: 18,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mb10: { marginBottom: 10 },

  input: {
    borderWidth: 1.2,
    borderColor: C.bd,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginTop: 4,
    color: C.tx,
    backgroundColor: C.card,
  },
  textarea: {
    height: 100,
    textAlignVertical: 'top',
  },

  card: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.bd,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
  },
  cardCenter: {
    alignItems: 'center',
  },

  note: {
    borderLeftWidth: 4.5,
    borderLeftColor: C.water,
    backgroundColor: C.waterSoft,
    padding: 13,
    borderRadius: 12,
    marginVertical: 9,
  },
  noteText: {
    color: C.tx,
    fontSize: 13.5,
    lineHeight: 20,
  },

  btn: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    backgroundColor: C.pri,
  },
  btnSmall: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    minHeight: 40,
  },
  btnSos: {
    paddingVertical: 18,
    borderRadius: 14,
    minHeight: 60,
  },
  btnText: {
    fontWeight: '800',
    fontSize: 15.5,
    color: C.white,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  btnTextSmall: {
    fontSize: 13.5,
  },
  btnTextSos: {
    fontSize: 19,
    letterSpacing: 0.5,
  },
  btnTextSec: {
    color: C.tx,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.84,
  },

  chip: {
    borderWidth: 1.3,
    borderColor: C.bd,
    backgroundColor: C.card,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  chipOn: {
    borderColor: C.pri,
    backgroundColor: C.priSoft,
  },
  chipText: {
    color: C.tx,
    fontSize: 13.5,
    fontWeight: '600',
  },
  chipTextOn: {
    fontWeight: '800',
    color: C.pri,
  },

  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  bannerWrap: {
    paddingHorizontal: 14,
    paddingTop: 6,
    backgroundColor: 'transparent',
  },
  toast: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    elevation: 12,
    maxWidth: '92%',
  },
  toastText: {
    color: C.white,
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
  },

  mapRoot: {
    flex: 1,
    backgroundColor: C.mapBg,
  },
  web: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mapOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: C.mapBg,
  },
  mapOverlayText: {
    textAlign: 'center',
    color: C.tx,
    fontSize: 14,
  },

  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: 18,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
  },
  sheetDragZone: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 6,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingBottom: 10,
  },
  sheetHandle: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: C.handle,
  },
  sheetContent: {
    flex: 1,
  },
});

export const ui = s;

export function Btn({
  title,
  onPress,
  kind = 'pri',
  disabled,
  small,
  style,
}) {
  const { dark, c } = useTheme();
  const bg =
    kind === 'sos'
      ? c.sos
      : kind === 'sec'
        ? c.chip
        : dark
          ? '#1E3A5F'
          : '#102A43';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg },
        kind === 'sec' && { borderWidth: 1, borderColor: c.bd },
        small && s.btnSmall,
        kind === 'sos' && s.btnSos,
        disabled && s.disabled,
        pressed && s.pressed,
        style,
      ]}
    >
      <Text
        style={[
          s.btnText,
          small && s.btnTextSmall,
          kind === 'sos' && s.btnTextSos,
          kind === 'sec' && { color: c.tx },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export const Card = ({ children, style }) => {
  const { c } = useTheme();
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.bd }, style]}>
      {children}
    </View>
  );
};

export const Note = ({ children }) => {
  const { c } = useTheme();
  return (
    <View style={[s.note, { borderLeftColor: c.water, backgroundColor: c.waterSoft }]}>
      <Text style={[s.noteText, { color: c.tx }]}>
        {children}
      </Text>
    </View>
  );
};

export const Chip = ({ label, on, onPress }) => {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      style={[
        s.chip,
        { backgroundColor: c.card, borderColor: c.bd },
        on && { borderColor: c.pri, backgroundColor: c.priSoft },
      ]}
    >
      <Text style={[s.chipText, { color: c.tx }, on && { fontWeight: '800', color: c.pri }]}>
        {label}
      </Text>
    </Pressable>
  );
};

export function ExecutiveModal({
  visible,
  onClose,
  icon = 'information-circle',
  tone = 'pri',
  badge,
  title,
  subtitle,
  children,
  actions = [],
}) {
  const { dark, c } = useTheme();
  const accent =
    tone === 'ok'
      ? c.ok
      : tone === 'sos'
        ? c.sos
        : tone === 'warn'
          ? c.warn
          : dark
            ? '#38BDF8'
            : '#102A43';
  const soft =
    tone === 'ok'
      ? c.okSoft
      : tone === 'sos'
        ? c.sosSoft
        : tone === 'warn'
          ? c.warnSoft
          : c.priSoft;

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: c.backdrop,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 22,
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: c.card,
            borderRadius: 28,
            borderWidth: 1,
            borderColor: c.bd,
            padding: 22,
            elevation: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.3,
            shadowRadius: 24,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                backgroundColor: soft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={icon} size={24} color={accent} />
            </View>

            {!!badge && (
              <View
                style={{
                  backgroundColor: soft,
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  borderRadius: 999,
                }}
              >
                <Text style={{ color: accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>
                  {badge}
                </Text>
              </View>
            )}
          </View>

          <Text style={{ fontSize: 20, fontWeight: '800', color: c.tx, letterSpacing: -0.3 }}>
            {title}
          </Text>

          {!!subtitle && (
            <Text style={{ fontSize: 13.5, color: c.mut, lineHeight: 20, marginTop: 6 }}>
              {subtitle}
            </Text>
          )}

          {children}

          {actions.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              {actions.map((act) => {
                const isSec = act.kind === 'sec';
                const btnBg = isSec
                  ? c.surface
                  : act.kind === 'sos'
                    ? c.sos
                    : act.kind === 'ok'
                      ? c.ok
                      : dark
                        ? '#1E3A5F'
                        : '#102A43';
                return (
                  <Pressable
                    key={act.label}
                    onPress={act.onPress}
                    disabled={act.disabled}
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: btnBg,
                      borderWidth: isSec ? 1 : 0,
                      borderColor: c.bd,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: act.disabled ? 0.5 : pressed ? 0.86 : 1,
                    })}
                  >
                    <Text
                      style={{
                        color: isSec ? c.tx : '#FFFFFF',
                        fontSize: 14,
                        fontWeight: '800',
                        letterSpacing: 0.2,
                      }}
                    >
                      {act.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function FadeBar({ children, style }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(-8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(shift, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, shift]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        style,
        {
          opacity,
          transform: [{ translateY: shift }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function BottomSheet({
  header,
  children,
  expandedRatio = 0.72,
  collapsedHeight = 145,
  startExpanded = true,
}) {
  const { c } = useTheme();
  const expandedH = Math.round(SCREEN_H * expandedRatio);
  const maxDrop = Math.max(60, expandedH - collapsedHeight);

  const [isExpanded, setIsExpanded] = useState(startExpanded);
  const isExpandedRef = useRef(startExpanded);

  const translateY = useRef(
    new Animated.Value(startExpanded ? 0 : maxDrop)
  ).current;
  const dragStartY = useRef(startExpanded ? 0 : maxDrop);
  const maxDropRef = useRef(maxDrop);
  maxDropRef.current = maxDrop;

  useEffect(() => {
    const target = isExpandedRef.current ? 0 : maxDrop;
    translateY.setValue(target);
    dragStartY.current = target;
  }, [expandedH]);

  const snapTo = (target) => {
    const opening = target === 0;
    dragStartY.current = target;
    isExpandedRef.current = opening;
    setIsExpanded(opening);

    Animated.spring(translateY, {
      toValue: target,
      damping: 26,
      stiffness: 260,
      mass: 0.85,
      overshootClamping: true,
      useNativeDriver: true,
    }).start();
  };

  const headerPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 3 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        translateY.stopAnimation((val) => {
          dragStartY.current = val;
        });
      },
      onPanResponderMove: (_, g) => {
        const limit = maxDropRef.current;
        const next = Math.min(limit, Math.max(0, dragStartY.current + g.dy));
        translateY.setValue(next);
      },
      onPanResponderRelease: (_, g) => {
        const limit = maxDropRef.current;
        const finalY = dragStartY.current + g.dy;
        if (g.vy > 0.25) {
          snapTo(limit);
        } else if (g.vy < -0.25) {
          snapTo(0);
        } else if (finalY > limit * 0.45) {
          snapTo(limit);
        } else {
          snapTo(0);
        }
      },
    })
  ).current;

  const bodyPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        !isExpandedRef.current &&
        Math.abs(g.dy) > 4 &&
        Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        translateY.stopAnimation((val) => {
          dragStartY.current = val;
        });
      },
      onPanResponderMove: (_, g) => {
        const limit = maxDropRef.current;
        const next = Math.min(limit, Math.max(0, dragStartY.current + g.dy));
        translateY.setValue(next);
      },
      onPanResponderRelease: (_, g) => {
        const limit = maxDropRef.current;
        const finalY = dragStartY.current + g.dy;
        if (g.vy < -0.2 || finalY < limit * 0.7) {
          snapTo(0);
        } else {
          snapTo(limit);
        }
      },
    })
  ).current;

  const toggle = () => {
    const limit = maxDropRef.current;
    snapTo(isExpandedRef.current ? limit : 0);
  };

  return (
    <Animated.View
      style={[
        s.sheet,
        {
          height: expandedH,
          backgroundColor: c.card,
          borderTopWidth: 1,
          borderColor: c.bd,
          transform: [{ translateY }],
        },
      ]}
    >
      <View {...headerPan.panHandlers} style={s.sheetDragZone}>
        <Pressable
          onPress={toggle}
          hitSlop={14}
          style={s.sheetHandleWrap}
          accessibilityRole="button"
          accessibilityLabel="Tap or drag to resize sheet"
        >
          <View style={[s.sheetHandle, { backgroundColor: c.handle }]} />
        </Pressable>
        {header}
      </View>

      <View {...bodyPan.panHandlers} style={s.sheetContent}>
        {typeof children === 'function' ? children({ isExpanded }) : children}
      </View>
    </Animated.View>
  );
}