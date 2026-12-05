import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, FadeBar, useLang, useTheme } from '../ui';
import { getShelters } from '../api';
import { st } from './Styles';

export default function Shelters({ onBack }) {
  const { dark, c } = useTheme();
  const { t } = useLang();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getShelters();
      setList(data || []);
    } catch {
      setError('Could not load evacuation shelters. Check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = list.filter((item) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.barangay || '').toLowerCase().includes(q)
    );
  });

  const openCount = list.filter((s) => s.occupied < s.capacity).length;
  const totalSlots = list.reduce(
    (sum, s) => sum + Math.max(0, s.capacity - s.occupied),
    0
  );

  const sheetHeader = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ fontSize: 19, fontWeight: '800', color: c.tx, letterSpacing: -0.3 }}>
          {t.evacShelters}
        </Text>
        <Text style={{ fontSize: 12, color: c.mut, marginTop: 2 }}>
          {t.liveCenterCap}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: c.priSoft,
          borderWidth: 1,
          borderColor: c.bd,
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: c.pri, fontSize: 11.5, fontWeight: '800' }}>
          {openCount} Open · {totalSlots} Slots
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      <FadeBar style={st.gmapsTopArea}>
        <View
          style={[
            st.gmapsNavPill,
            {
              backgroundColor: dark ? 'rgba(17, 26, 46, 0.96)' : 'rgba(255, 255, 255, 0.98)',
              borderColor: c.bd,
            },
          ]}
        >
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={[st.gmapsBackCircle, { backgroundColor: c.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Back to map"
          >
            <Ionicons name="arrow-back" size={20} color={c.tx} />
          </Pressable>

          <TextInput
            style={[st.gmapsSearchInput, { color: c.tx, marginLeft: 11 }]}
            placeholder={t.filterShelters}
            placeholderTextColor={c.mut}
            value={filter}
            onChangeText={setFilter}
            accessibilityLabel={t.filterShelters}
          />

          {filter.length > 0 && (
            <Pressable onPress={() => setFilter('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="close-circle" size={18} color={c.mut} />
            </Pressable>
          )}

          <Pressable
            onPress={load}
            hitSlop={8}
            style={{ paddingHorizontal: 8 }}
            accessibilityLabel="Refresh shelters"
          >
            <Ionicons name="refresh" size={20} color={c.pri} />
          </Pressable>
        </View>
      </FadeBar>

      <BottomSheet header={sheetHeader} expandedRatio={0.76} collapsedHeight={118} startExpanded>
        {({ isExpanded }) =>
          loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={c.pri} />
              <Text style={{ color: c.mut, fontSize: 13, marginTop: 10, fontWeight: '600' }}>
                {t.loadingCenters}
              </Text>
            </View>
          ) : error ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
              <Ionicons name="cloud-offline-outline" size={34} color={c.sos} />
              <Text style={{ color: c.tx, fontSize: 14, textAlign: 'center', marginTop: 8 }}>
                {error}
              </Text>
              <Pressable
                onPress={load}
                style={[st.gmapsSecPill, { backgroundColor: c.priSoft, borderColor: c.bd, marginTop: 14, flex: 0, paddingHorizontal: 22 }]}
              >
                <Ionicons name="refresh" size={16} color={c.pri} />
                <Text style={[st.gmapsSecPillText, { color: c.pri }]}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              scrollEnabled={isExpanded}
              style={{ flex: 1, marginTop: 8 }}
              contentContainerStyle={{ paddingBottom: 24 }}
              showsVerticalScrollIndicator={false}
            >
              {filtered.length === 0 ? (
                <Text style={{ color: c.mut, textAlign: 'center', paddingVertical: 28 }}>
                  {t.noSheltersMatch}
                </Text>
              ) : (
                filtered.map((item) => {
                  const cap = Math.max(1, item.capacity || 0);
                  const occ = Math.max(0, item.occupied || 0);
                  const full = occ >= item.capacity;
                  const pct = Math.min(100, Math.round((occ / cap) * 100));
                  const remaining = Math.max(0, (item.capacity || 0) - occ);

                  return (
                    <View
                      key={item.id}
                      style={{
                        backgroundColor: c.surface,
                        borderWidth: 1.2,
                        borderColor: full ? c.sosRing : c.bd,
                        borderRadius: 18,
                        padding: 15,
                        marginBottom: 11,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={{ fontSize: 16, fontWeight: '800', color: c.tx, letterSpacing: -0.2 }}>
                            {item.name}
                          </Text>
                          {!!item.barangay && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                              <Ionicons name="location-outline" size={14} color={c.mut} />
                              <Text style={{ fontSize: 12.5, color: c.mut, marginLeft: 4, fontWeight: '500' }}>
                                Brgy. {item.barangay}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View
                          style={[
                            st.pill,
                            { backgroundColor: full ? c.sosSoft : c.okSoft },
                          ]}
                        >
                          <Text
                            style={[
                              st.pillText,
                              { color: full ? c.sos : c.ok },
                            ]}
                          >
                            {full ? t.full : `${remaining} ${t.left}`}
                          </Text>
                        </View>
                      </View>

                      <View style={[st.bar, { backgroundColor: dark ? '#23324D' : '#E2E8F0', marginTop: 12, marginBottom: 7 }]}>
                        <View
                          style={[
                            st.barFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: full ? c.sos : pct > 80 ? c.warning : c.ok,
                            },
                          ]}
                        />
                      </View>

                      <View style={st.between}>
                        <Text style={{ fontSize: 12.5, color: c.mut, fontWeight: '500' }}>
                          {t.occupied}: {occ} / {item.capacity}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '800',
                            color: full ? c.sos : c.ok,
                          }}
                        >
                          {pct}% {t.fullPct}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )
        }
      </BottomSheet>
    </View>
  );
}