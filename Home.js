import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BottomSheet, Btn, FadeBar, s } from '../ui';
import { STATUS, STEPS } from '../constants';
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

  // Prioritize specific barangay tags before broader district tags like "City Proper"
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
  const [confirming, setConfirming] = useState(false);
  const failed = !!mine.error;
  const sent = !!mine.id;
  const reached = Math.max(0, STATUS.indexOf(mine.status));
  const isReceivedByAdmin = sent && !mine.sending && !failed && reached >= 1;

  const title = failed
    ? 'SOS Not Sent'
    : sent
      ? `Active SOS · ${STEPS[reached]}`
      : mine.sending
        ? 'Sending SOS...'
        : 'SOS Queued Offline';

  const sub = failed
    ? 'Tap for details'
    : sent
      ? `Ref: ${mine.id}`
      : 'Waiting for connection';

  const bg = failed ? T.redSoft : sent ? T.greenSoft : T.yellowSoft;
  const accent = failed ? T.red : sent ? T.green : T.yellowText;

  const confirmRescuePress = () => {
    if (!isReceivedByAdmin) return;

    Alert.alert(
      'Confirm Rescue',
      'Are you sure you have been rescued and are now safe? This will close your active SOS request.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, I am safe',
          onPress: async () => {
            setConfirming(true);
            try {
              await onRescued?.();
            } finally {
              setConfirming(false);
            }
          },
        },
      ]
    );
  };

  return (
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
          <Text style={st.gmapsStatusSub}>{sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={accent} />
      </View>

      {sent && (
        <View style={st.miniStepsRow}>
          {STEPS.map((step, i) => (
            <View key={step} style={st.miniStepCol}>
              <View style={[st.miniStepBar, i <= reached && st.miniStepBarDone]} />
              <Text style={[st.tiny, st.miniStepText]}>{step}</Text>
            </View>
          ))}
        </View>
      )}

      {!failed && mine.status !== 'done' && (
        <View style={{ marginTop: 10 }}>
          <Btn
            small
            title={
              confirming
                ? 'Confirming...'
                : isReceivedByAdmin
                  ? 'I have been rescued'
                  : 'Waiting for admin to receive SOS'
            }
            onPress={confirmRescuePress}
            disabled={confirming || !isReceivedByAdmin}
            style={{
              backgroundColor: isReceivedByAdmin ? T.green : '#9AA0A6',
              borderRadius: 20,
              minHeight: 36,
            }}
          />
        </View>
      )}
    </Pressable>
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
  const displayName = user?.user_metadata?.full_name || user?.email || 'Citizen';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'C';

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

  const confirmAccountMenu = () => {
    Alert.alert(
      displayName,
      user?.email || 'Signed in citizen',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: onSignOut },
      ]
    );
  };

  const locationText = !loc
    ? 'Locating your GPS...'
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
        <View style={st.gmapsPlacePinBadge}>
          <Ionicons name="pin" size={18} color="#EA4335" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.gmapsPlaceTitle} numberOfLines={1}>
            {locationText}
          </Text>
          <Text style={st.gmapsPlaceSub}>
            {loc
              ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)} · Swipe down for full map`
              : 'Waiting for GPS coordinates...'}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={useGps}
        accessibilityRole="button"
        accessibilityLabel="Center on my GPS location"
        style={[st.gmapsBackCircle, { backgroundColor: '#E8F0FE', marginLeft: 8 }]}
      >
        <Ionicons name="locate" size={20} color="#1A73E8" />
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      {/* TOP GOOGLE MAPS FLOATING SEARCH BAR & FILTER CHIPS */}
      <FadeBar style={st.gmapsTopArea}>
        <View style={st.gmapsSearchPill}>
          <Ionicons name="location-sharp" size={20} color="#EA4335" style={{ marginRight: 8 }} />

          <TextInput
            style={st.gmapsSearchInput}
            placeholder="Search here or tap map pin"
            placeholderTextColor="#5F6368"
            value={query}
            onChangeText={setQuery}
            onFocus={() => setEditing(true)}
            onBlur={() => setEditing(false)}
            selectTextOnFocus
            returnKeyType="search"
            onSubmitEditing={search}
            accessibilityLabel="Search address or landmark"
          />

          {query.length > 0 && editing && (
            <Pressable onPress={() => setQuery('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="close-circle" size={18} color="#80868B" />
            </Pressable>
          )}

          <Pressable onPress={search} hitSlop={8} style={{ paddingHorizontal: 6 }}>
            <Ionicons name="search" size={20} color="#3C4043" />
          </Pressable>

          {/* Profile Avatar Circle */}
          <Pressable
            onPress={confirmAccountMenu}
            accessibilityRole="button"
            accessibilityLabel="Account options"
            style={st.gmapsAvatar}
          >
            <Text style={st.gmapsAvatarText}>{initial}</Text>
          </Pressable>
        </View>

        {/* Quick Action Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.gmapsChipRow}
        >
          <Pressable onPress={onShelters} style={st.gmapsChip}>
            <Ionicons name="home" size={15} color="#1A73E8" />
            <Text style={st.gmapsChipText}>Evacuation Shelters</Text>
          </Pressable>

          <Pressable onPress={useGps} style={st.gmapsChip}>
            <Ionicons name="navigate" size={15} color="#1A73E8" />
            <Text style={st.gmapsChipText}>My Location</Text>
          </Pressable>

          {mine && (
            <Pressable onPress={onStatus} style={[st.gmapsChip, { borderColor: T.green }]}>
              <Ionicons name="pulse" size={15} color={T.green} />
              <Text style={[st.gmapsChipText, { color: T.green }]}>SOS Status</Text>
            </Pressable>
          )}
        </ScrollView>

        {/* Search Dropdown */}
        {(results.length > 0 || !!msg || searching) && (
          <View style={st.gmapsDropdown}>
            {searching && (
              <Text style={{ padding: 14, color: '#5F6368', fontSize: 14 }}>
                Searching locations...
              </Text>
            )}

            {results.map((p, i) => (
              <Pressable
                key={p.place_id}
                onPress={() => pick(p)}
                style={[
                  st.gmapsDropdownRow,
                  { borderBottomWidth: i < results.length - 1 ? 1 : 0 },
                ]}
              >
                <Ionicons name="time-outline" size={18} color="#5F6368" style={{ marginRight: 10 }} />
                <Text style={{ flex: 1, color: '#202124', fontSize: 14 }} numberOfLines={2}>
                  {shortName(p)}
                </Text>
              </Pressable>
            ))}

            {!!msg && (
              <Text style={{ padding: 14, color: '#5F6368', fontSize: 13 }}>{msg}</Text>
            )}
          </View>
        )}

        {denied && (
          <View style={st.gmapsWarnPill}>
            <Ionicons name="warning" size={16} color="#B06000" style={{ marginRight: 6 }} />
            <Text style={{ color: '#3C4043', fontSize: 12, flex: 1 }}>
              GPS is off. Tap anywhere on the map to drop your rescue pin.
            </Text>
          </View>
        )}
      </FadeBar>

      {/* SWIPEABLE GOOGLE MAPS BOTTOM SHEET */}
      <BottomSheet
        header={sheetHeader}
        expandedRatio={mine ? 0.50 : 0.36}
        collapsedHeight={155}
        startExpanded
      >
        {({ isExpanded }) => (
          <>
            {/* Primary Google Maps Action Pills: Request SOS + Shelters */}
            <View style={st.gmapsActionRow}>
              <Pressable
                onPress={onSos}
                accessibilityRole="button"
                accessibilityLabel="Request emergency rescue"
                style={({ pressed }) => [st.gmapsSosPill, pressed && { opacity: 0.88 }]}
              >
                <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
                <Text style={st.gmapsSosPillText}>Request SOS</Text>
              </Pressable>

              <Pressable
                onPress={onShelters}
                accessibilityRole="button"
                accessibilityLabel="Find an evacuation shelter"
                style={({ pressed }) => [st.gmapsSecPill, pressed && { opacity: 0.85 }]}
              >
                <Ionicons name="business" size={18} color="#1A73E8" />
                <Text style={st.gmapsSecPillText}>Shelters</Text>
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

              <View style={st.gmapsSafetyStrip}>
                <Ionicons name="shield-checkmark" size={16} color="#137333" style={{ marginRight: 8 }} />
                <Text style={st.gmapsSafetyText}>
                  Avoid moving floodwater. Drag the red pin on the map to your exact rooftop or street before sending SOS.
                </Text>
              </View>
            </ScrollView>
          </>
        )}
      </BottomSheet>
    </View>
  );
}