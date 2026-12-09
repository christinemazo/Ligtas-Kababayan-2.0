import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BottomSheet, Btn, ExecutiveModal, FadeBar, s, useLang, useTheme } from '../ui';
import { LANGUAGES, LEVELS_BY_LANG, STATUS, STEPS_BY_LANG } from '../constants';
import { PrivacyNoticeModal, usePrivacy } from '../PrivacyNotice';
import { T, st } from './Styles';

const VIEWBOX = '124.40,12.30,124.85,11.85';
const UA = { 'User-Agent': 'LigtasKababayan/0.2 (school project)' };
const NOMINATIM = 'https://nominatim.openstreetmap.org';

const shortName = (p) =>
  (p.display_name || '').split(', ').slice(0, 4).join(', ');

const metres = (a, b) =>
  Math.hypot(
    (a.lat - b.lat) * 111000,
    (a.lng - b.lng) * 111000 * Math.cos((a.lat * Math.PI) / 180)
  );

async function reverseName(l) {
  const url =
    `${NOMINATIM}/reverse?format=jsonv2&addressdetails=1&zoom=18` +
    `&accept-language=en&lat=${l.lat}&lon=${l.lng}`;

  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error('reverse failed');

  const data = await res.json();
  const a = data.address || {};

  const candidates = [
    a.quarter,
    a.village,
    a.neighbourhood,
    a.hamlet,
    a.suburb,
  ].filter(Boolean);

  const brgy =
    candidates.find((x) => x.toLowerCase() !== 'city proper') ||
    candidates[0] ||
    '';

  const street = a.road || '';
  const city = a.city || a.town || a.municipality || '';
  const area = a.county || a.state_district || a.state || '';

  const name = [street, brgy, city, area]
    .filter((part, idx, arr) => part && arr.indexOf(part) === idx)
    .join(', ');

  if (!name) throw new Error('no name');
  return name;
}

function StatusBanner({ mine, onPress, onRescued }) {
  const { dark, c } = useTheme();
  const { lang, t } = useLang();
  const steps = STEPS_BY_LANG[lang] || STEPS_BY_LANG.en;
  const levels = LEVELS_BY_LANG[lang] || LEVELS_BY_LANG.en;
  const [confirming, setConfirming] = useState(false);
  const [rescueModalOpen, setRescueModalOpen] = useState(false);

  const failed = !!mine.error;
  const sent = !!mine.id;
  const reached = Math.max(0, STATUS.indexOf(mine.status));
  const isReceivedByAdmin = sent && !mine.sending && !failed && reached >= 1;
  const citizenMarkedSafe = !!mine.citizen_safe_at;

  const title = failed
    ? 'SOS Not Sent'
    : sent
      ? isReceivedByAdmin
        ? t.rescuerOnTheWay
        : `Active SOS · ${steps[reached]}`
      : mine.sending
        ? 'Sending SOS...'
        : 'SOS Queued Offline';

  const sub = failed
    ? 'Tap for details'
    : sent
      ? `Ref: ${mine.id}${
          citizenMarkedSafe
            ? ' · Safe reported (awaiting admin)'
            : isReceivedByAdmin
              ? ' · Responders acknowledged'
              : ''
        }`
      : 'Waiting for connection';

  const bg = failed ? c.sosSoft : sent ? c.okSoft : c.warnSoft;
  const accent = failed ? c.sos : sent ? c.ok : c.warn;

  const waterItem = levels.find((item) => Number(item.k) === Number(mine.level));
  const waterLabel = waterItem ? waterItem.n : mine.level ? `Level ${mine.level}` : '';
  const peopleCount = String(mine.head ?? '').trim();
  const vulList = Array.isArray(mine.vul) ? mine.vul.filter(Boolean) : [];
  const fullName = String(mine.name ?? '').trim();
  const phoneNum = String(mine.phone ?? '').trim();
  const instructions = String(mine.desc ?? mine.descr ?? '').trim();
  const contactLine = [fullName, phoneNum].filter(Boolean).join(' · ');

  const hasReportSummary =
    !failed &&
    Boolean(waterLabel || peopleCount || vulList.length > 0 || contactLine || instructions);

  const runConfirmRescue = async () => {
    setRescueModalOpen(false);
    setConfirming(true);
    try {
      await onRescued?.();
    } finally {
      setConfirming(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          st.gmapsStatusCard,
          { backgroundColor: bg, borderColor: accent },
          pressed && s.pressed,
        ]}
      >
        <View style={st.gmapsStatusTop}>
          <View style={{ flex: 1 }}>
            <Text style={[st.gmapsStatusTitle, { color: accent }]}>{title}</Text>
            <Text style={[st.gmapsStatusSub, { color: c.tx }]}>{sub}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={accent} />
        </View>

        {sent && (
          <View style={st.miniStepsRow}>
            {steps.map((step, i) => (
              <View key={step} style={st.miniStepCol}>
                <View
                  style={[
                    st.miniStepBar,
                    { backgroundColor: dark ? '#23324D' : '#CBD5E1' },
                    i <= reached && { backgroundColor: c.ok },
                  ]}
                />
                <Text style={[st.tiny, st.miniStepText, { color: c.mut }]}>{step}</Text>
              </View>
            ))}
          </View>
        )}

        {citizenMarkedSafe && !failed && mine.status !== 'done' && (
          <View
            style={{
              marginTop: 10,
              paddingVertical: 7,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: c.priSoft,
              borderWidth: 1,
              borderColor: c.bd,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Ionicons name="notifications-outline" size={14} color={c.pri} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: c.pri }}>
              Admin notified that you are safe · Waiting for admin confirmation
            </Text>
          </View>
        )}

        {!failed && mine.status !== 'done' && (
          <View style={{ marginTop: 12 }}>
            <Btn
              small
              title={
                confirming
                  ? 'Notifying admin...'
                  : citizenMarkedSafe
                    ? 'Safe Reported · Awaiting Admin'
                    : isReceivedByAdmin
                      ? t.iHaveBeenRescued
                      : t.waitingAdminReceive
              }
              onPress={() => isReceivedByAdmin && !citizenMarkedSafe && setRescueModalOpen(true)}
              disabled={confirming || !isReceivedByAdmin || citizenMarkedSafe}
              style={{
                backgroundColor:
                  isReceivedByAdmin && !citizenMarkedSafe
                    ? c.ok
                    : dark
                      ? '#334155'
                      : T.disabled,
                borderRadius: 999,
                minHeight: 38,
              }}
            />
          </View>
        )}

        {hasReportSummary && (
          <View
            style={{
              marginTop: 12,
              paddingTop: 11,
              borderTopWidth: 1,
              borderTopColor: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)',
              gap: 7,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.7, color: accent }}>
                YOUR REPORT DETAILS
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: c.mut }}>
                Tap to edit
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {!!waterLabel && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: c.sosSoft,
                    borderWidth: 1,
                    borderColor: c.sosRing,
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Ionicons name="water" size={12} color={c.sos} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: c.sos }}>
                    {waterLabel}
                  </Text>
                </View>
              )}

              {!!peopleCount && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: dark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.85)',
                    borderWidth: 1,
                    borderColor: c.bd,
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Ionicons name="people" size={12} color={c.tx} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: c.tx }}>
                    {peopleCount} {Number(peopleCount) === 1 ? 'person' : 'people'}
                  </Text>
                </View>
              )}

              {vulList.map((tag) => (
                <View
                  key={tag}
                  style={{
                    backgroundColor: c.warnSoft,
                    borderWidth: 1,
                    borderColor: c.warning,
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: c.warn }}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>

            {!!contactLine && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="call-outline" size={14} color={c.mut} />
                <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: c.tx }}>
                  {contactLine}
                </Text>
              </View>
            )}

            {!!instructions && (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                <Ionicons name="document-text-outline" size={14} color={c.mut} style={{ marginTop: 2 }} />
                <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 17, color: c.tx }}>
                  {instructions}
                </Text>
              </View>
            )}
          </View>
        )}
      </Pressable>

      <ExecutiveModal
        visible={rescueModalOpen}
        onClose={() => setRescueModalOpen(false)}
        icon="checkmark-circle"
        tone="ok"
        badge="SAFETY CONFIRMATION"
        title={t.confirmRescueTitle}
        subtitle={t.confirmRescueBody}
        actions={[
          { label: t.cancel, kind: 'sec', onPress: () => setRescueModalOpen(false) },
          { label: t.yesIAmSafe, kind: 'ok', onPress: runConfirmRescue },
        ]}
      />
    </>
  );
}

export default function Home({
  mine,
  user,
  onSignOut,
  loc,
  setLoc,
  pinnedManual,
  setPinnedManual,
  onSos,
  onShelters,
  onStatus,
  onRescued,
}) {
  const { dark, c, toggleDark } = useTheme();
  const { lang, setLang, t } = useLang();
  const pv = usePrivacy();
  const privacyTitle = t.privacyNotice || pv?.title || 'Privacy Notice';

  const displayName = user?.user_metadata?.full_name || user?.email || 'Citizen';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'C';

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [denied, setDenied] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [msg, setMsg] = useState('');

  const pinnedRef = useRef(false);
  pinnedRef.current = pinnedManual;
  const lastGeo = useRef(null);
  const watcher = useRef(null);
  const alive = useRef(true);

  const track = useCallback(async () => {
    watcher.current?.remove();
    watcher.current = null;
    setPinnedManual(false);
    pinnedRef.current = false;
    lastGeo.current = null;

    try {
      const saved = await AsyncStorage.getItem('lk_loc');
      if (alive.current) {
        setLoc(saved ? { ...JSON.parse(saved), src: 'last known' } : null);
      }
    } catch {
      if (alive.current) setLoc(null);
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!alive.current) return;

      if (status !== 'granted') {
        setDenied(true);
        return;
      }

      setDenied(false);

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 3,
          timeInterval: 3000,
        },
        (p) => {
          if (pinnedRef.current) return;

          const l = {
            lat: p.coords.latitude,
            lng: p.coords.longitude,
            acc: Math.round(p.coords.accuracy ?? 0),
            src: 'gps',
          };

          AsyncStorage.setItem('lk_loc', JSON.stringify(l)).catch(() => {});
          setLoc(l);
        }
      );

      if (alive.current) watcher.current = sub;
      else sub.remove();
    } catch {
      if (alive.current) setDenied(true);
    }
  }, [setLoc, setPinnedManual]);

  useEffect(() => {
    alive.current = true;
    track();

    return () => {
      alive.current = false;
      watcher.current?.remove();
    };
  }, [track]);

  useEffect(() => {
    if (!loc || editing) return;
    if (lastGeo.current && metres(lastGeo.current, loc) < 25) return;

    const timer = setTimeout(async () => {
      lastGeo.current = { lat: loc.lat, lng: loc.lng };

      try {
        const name = await reverseName(loc);
        if (alive.current) setQuery(name);
      } catch {
        if (alive.current) {
          setQuery(`${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`);
        }
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [loc?.lat, loc?.lng, editing]);

  const search = async () => {
    const q = query.trim();
    if (q.length < 3 || searching) return;

    Keyboard.dismiss();
    setSearching(true);
    setResults([]);
    setMsg('');

    try {
      const url =
        `${NOMINATIM}/search?format=jsonv2&limit=5&countrycodes=ph` +
        `&accept-language=en&viewbox=${VIEWBOX}` +
        `&q=${encodeURIComponent(q)}`;

      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error('search failed');

      const list = await res.json();
      if (!alive.current) return;

      if (list.length === 0) {
        setMsg('No match found. Try a barangay, road, or landmark.');
      }

      setResults(list);
    } catch {
      if (alive.current) {
        setMsg('Address search needs internet. Tap the map to place a pin.');
      }
    } finally {
      if (alive.current) setSearching(false);
    }
  };

  const pick = (p) => {
    const label = shortName(p);
    const spot = { lat: Number(p.lat), lng: Number(p.lon) };

    setPinnedManual(true);
    pinnedRef.current = true;
    lastGeo.current = spot;
    setResults([]);
    setMsg('');
    setQuery(label);
    setLoc({ ...spot, src: 'pin', label, pan: true });
    Keyboard.dismiss();
    setEditing(false);
  };

  const useGps = () => {
    Keyboard.dismiss();
    setResults([]);
    setMsg('');
    setEditing(false);
    track();
  };

  const locationText = !loc
    ? t.locatingGps
    : loc.label ||
      (!editing && query
        ? query
        : loc.src === 'gps'
          ? 'Current GPS location'
          : loc.src === 'pin'
            ? 'Dropped pin on map'
            : 'Last known location');

  const sheetHeader = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
      <View style={[st.gmapsPlaceHeader, { flex: 1, marginBottom: 0 }]}>
        <View style={[st.gmapsPlacePinBadge, { backgroundColor: c.sosSoft, borderColor: c.sosRing }]}>
          <Ionicons name="location" size={20} color={c.sos} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.gmapsPlaceTitle, { color: c.tx }]} numberOfLines={1}>
            {locationText}
          </Text>
          <Text style={[st.gmapsPlaceSub, { color: c.mut }]}>
            {loc
              ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)} · ${t.swipeDownMap}`
              : t.waitingCoords}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={useGps}
        accessibilityRole="button"
        accessibilityLabel={t.recenterGps}
        style={[st.gmapsBackCircle, { backgroundColor: c.priSoft, marginLeft: 8 }]}
      >
        <Ionicons name="locate" size={20} color={c.pri} />
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      <FadeBar style={st.gmapsTopArea}>
        <View
          style={[
            st.gmapsSearchPill,
            {
              backgroundColor: dark ? 'rgba(17, 26, 46, 0.96)' : 'rgba(255, 255, 255, 0.98)',
              borderColor: c.bd,
            },
          ]}
        >
          <Ionicons name="search" size={19} color={c.mut} style={{ marginRight: 9 }} />

          <TextInput
            style={[st.gmapsSearchInput, { color: c.tx }]}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={c.mut}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setEditing(true)}
            onBlur={() => setEditing(false)}
            selectTextOnFocus
            returnKeyType="search"
            onSubmitEditing={search}
            accessibilityLabel={t.searchPlaceholder}
          />

          {query.length > 0 && editing && (
            <Pressable onPress={() => setQuery('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="close-circle" size={18} color={c.mut} />
            </Pressable>
          )}

          <Pressable
            onPress={() => setAccountModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Account, theme, and language options"
            style={[
              st.gmapsAvatar,
              {
                backgroundColor: dark ? '#1E3A5F' : T.navy,
                borderColor: dark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(16, 42, 67, 0.15)',
              },
            ]}
          >
            <Text style={st.gmapsAvatarText}>{initial}</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.gmapsChipRow}
        >
          <Pressable
            onPress={useGps}
            style={[
              st.gmapsChip,
              {
                backgroundColor: dark ? 'rgba(17, 26, 46, 0.96)' : 'rgba(255, 255, 255, 0.97)',
                borderColor: c.bd,
              },
            ]}
          >
            <Ionicons name="navigate" size={15} color={c.water} />
            <Text style={[st.gmapsChipText, { color: c.tx }]}>{t.recenterGps}</Text>
          </Pressable>

          {mine && (
            <Pressable
              onPress={onStatus}
              style={[st.gmapsChip, { borderColor: c.ok, backgroundColor: c.okSoft }]}
            >
              <Ionicons name="pulse" size={15} color={c.ok} />
              <Text style={[st.gmapsChipText, { color: c.ok }]}>{t.liveSosStatus}</Text>
            </Pressable>
          )}
        </ScrollView>

        {(results.length > 0 || !!msg || searching) && (
          <View style={[st.gmapsDropdown, { backgroundColor: c.card, borderColor: c.bd }]}>
            {searching && (
              <Text style={{ padding: 14, color: c.mut, fontSize: 14 }}>
                Searching locations...
              </Text>
            )}

            {results.map((p, i) => (
              <Pressable
                key={p.place_id}
                onPress={() => pick(p)}
                style={[
                  st.gmapsDropdownRow,
                  { borderBottomColor: c.bd, borderBottomWidth: i < results.length - 1 ? 1 : 0 },
                ]}
              >
                <Ionicons name="location-outline" size={18} color={c.mut} style={{ marginRight: 10 }} />
                <Text style={{ flex: 1, color: c.tx, fontSize: 14 }} numberOfLines={2}>
                  {shortName(p)}
                </Text>
              </Pressable>
            ))}

            {!!msg && (
              <Text style={{ padding: 14, color: c.mut, fontSize: 13 }}>{msg}</Text>
            )}
          </View>
        )}

        {denied && (
          <View style={[st.gmapsWarnPill, { backgroundColor: c.warnSoft, borderColor: c.warning }]}>
            <Ionicons name="warning" size={16} color={c.warn} style={{ marginRight: 7 }} />
            <Text style={{ color: c.tx, fontSize: 12, flex: 1, fontWeight: '500' }}>
              {t.gpsOffWarn}
            </Text>
          </View>
        )}
      </FadeBar>

      <BottomSheet
        header={sheetHeader}
        expandedRatio={mine ? 0.62 : 0.37}
        collapsedHeight={158}
        startExpanded
      >
        {({ isExpanded }) => (
          <>
            <View style={st.gmapsActionRow}>
              <Pressable
                onPress={onSos}
                accessibilityRole="button"
                accessibilityLabel={t.requestSos}
                style={({ pressed }) => [
                  st.gmapsSosPill,
                  { backgroundColor: c.sos, shadowColor: c.sos },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <Ionicons name="alert-circle" size={21} color={T.white} />
                <Text style={st.gmapsSosPillText}>{t.requestSos}</Text>
              </Pressable>

              <Pressable
                onPress={onShelters}
                accessibilityRole="button"
                accessibilityLabel={t.shelters}
                style={({ pressed }) => [
                  st.gmapsSecPill,
                  { backgroundColor: c.priSoft, borderColor: c.bd },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="business" size={18} color={c.pri} />
                <Text style={[st.gmapsSecPillText, { color: c.pri }]}>{t.shelters}</Text>
              </Pressable>
            </View>

            <ScrollView
              scrollEnabled={isExpanded}
              showsVerticalScrollIndicator={false}
              style={{ marginTop: 12 }}
            >
              {mine && (
                <StatusBanner mine={mine} onPress={onStatus} onRescued={onRescued} />
              )}

              <View style={[st.gmapsSafetyStrip, { backgroundColor: c.surface, borderColor: c.bd }]}>
                <Ionicons name="shield-checkmark" size={17} color={c.ok} style={{ marginRight: 9 }} />
                <Text style={[st.gmapsSafetyText, { color: c.mut }]}>
                  {t.safetyTip}
                </Text>
              </View>
            </ScrollView>
          </>
        )}
      </BottomSheet>

      <ExecutiveModal
        visible={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        icon="person-circle"
        tone="pri"
        badge="CITIZEN PROFILE"
        title={displayName}
        subtitle={user?.email || 'Verified Citizen Account'}
        actions={[
          {
            label: t.close,
            kind: 'sec',
            onPress: () => setAccountModalOpen(false),
          },
          {
            label: t.signOut,
            kind: 'sos',
            onPress: () => {
              setAccountModalOpen(false);
              onSignOut();
            },
          },
        ]}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.bd,
            borderRadius: 16,
            padding: 14,
            marginTop: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name={dark ? 'moon' : 'sunny'} size={19} color={dark ? '#FBBF24' : T.navy} />
            <View>
              <Text style={{ fontSize: 14, fontWeight: '800', color: c.tx }}>
                {t.appearanceMode}
              </Text>
              <Text style={{ fontSize: 12, color: c.mut }}>
                {dark ? 'Dark Theme' : 'Daylight Light Theme'}
              </Text>
            </View>
          </View>
          <Switch
            value={dark}
            onValueChange={toggleDark}
            trackColor={{ false: dark ? '#334155' : T.disabled, true: c.pri }}
            thumbColor={T.white}
            accessibilityLabel={t.appearanceMode}
          />
        </View>

        <View
          style={{
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.bd,
            borderRadius: 16,
            padding: 14,
            marginTop: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Ionicons name="language" size={18} color={c.pri} />
            <Text style={{ fontSize: 14, fontWeight: '800', color: c.tx }}>
              {t.selectLanguage}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {LANGUAGES.map((item) => {
              const active = lang === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => setLang(item.code)}
                  style={{
                    paddingVertical: 7,
                    paddingHorizontal: 13,
                    borderRadius: 999,
                    backgroundColor: active ? c.pri : c.card,
                    borderWidth: 1,
                    borderColor: active ? c.pri : c.bd,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '800',
                      color: active ? (dark ? '#0B1220' : '#FFFFFF') : c.tx,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          onPress={() => {
            setAccountModalOpen(false);
            setPrivacyOpen(true);
          }}
          accessibilityRole="button"
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: c.bd,
              borderRadius: 16,
              padding: 14,
              marginTop: 12,
            },
            pressed && s.pressed,
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <Ionicons name="shield-checkmark-outline" size={19} color={c.pri} />
            <Text style={{ fontSize: 14, fontWeight: '800', color: c.tx }}>
              {privacyTitle}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.mut} />
        </Pressable>
      </ExecutiveModal>

      <PrivacyNoticeModal visible={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </View>
  );
}