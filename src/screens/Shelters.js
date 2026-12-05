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
import { BottomSheet, FadeBar } from '../ui';
import { getShelters } from '../api';
import { T, st } from './Styles';

export default function Shelters({ onBack }) {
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
        <Text style={{ fontSize: 19, fontWeight: '800', color: T.navy, letterSpacing: -0.3 }}>
          Evacuation Shelters
        </Text>
        <Text style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
          Live safe center capacity · Drag down for map
        </Text>
      </View>

      <View
        style={{
          backgroundColor: T.navySoft,
          borderWidth: 1,
          borderColor: 'rgba(16, 42, 67, 0.12)',
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: T.navy, fontSize: 11.5, fontWeight: '800' }}>
          {openCount} Open · {totalSlots} Slots
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      {/* Top Floating Search & Back Pill */}
      <FadeBar style={st.gmapsTopArea}>
        <View style={st.gmapsNavPill}>
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={st.gmapsBackCircle}
            accessibilityRole="button"
            accessibilityLabel="Back to map"
          >
            <Ionicons name="arrow-back" size={20} color={T.navy} />
          </Pressable>

          <TextInput
            style={[st.gmapsSearchInput, { marginLeft: 11 }]}
            placeholder="Filter shelters or barangay..."
            placeholderTextColor={T.muted}
            value={filter}
            onChangeText={setFilter}
            accessibilityLabel="Filter evacuation shelters"
          />

          {filter.length > 0 && (
            <Pressable onPress={() => setFilter('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="close-circle" size={18} color={T.muted} />
            </Pressable>
          )}

          <Pressable
            onPress={load}
            hitSlop={8}
            style={{ paddingHorizontal: 8 }}
            accessibilityLabel="Refresh shelters"
          >
            <Ionicons name="refresh" size={20} color={T.navy} />
          </Pressable>
        </View>
      </FadeBar>

      {/* Swipeable Bottom Sheet for Shelters */}
      <BottomSheet header={sheetHeader} expandedRatio={0.76} collapsedHeight={118} startExpanded>
        {({ isExpanded }) =>
          loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={T.navy} />
              <Text style={{ color: T.muted, fontSize: 13, marginTop: 10, fontWeight: '600' }}>
                Loading evacuation centers...
              </Text>
            </View>
          ) : error ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
              <Ionicons name="cloud-offline-outline" size={34} color={T.red} />
              <Text style={{ color: T.text, fontSize: 14, textAlign: 'center', marginTop: 8 }}>
                {error}
              </Text>
              <Pressable
                onPress={load}
                style={[st.gmapsSecPill, { marginTop: 14, flex: 0, paddingHorizontal: 22 }]}
              >
                <Ionicons name="refresh" size={16} color={T.navy} />
                <Text style={st.gmapsSecPillText}>Try again</Text>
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
                <Text style={{ color: T.muted, textAlign: 'center', paddingVertical: 28 }}>
                  No evacuation shelters match your search.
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
                        backgroundColor: T.background,
                        borderWidth: 1.2,
                        borderColor: full ? 'rgba(198, 40, 40, 0.2)' : T.border,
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
                          <Text style={{ fontSize: 16, fontWeight: '800', color: T.navy, letterSpacing: -0.2 }}>
                            {item.name}
                          </Text>
                          {!!item.barangay && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                              <Ionicons name="location-outline" size={14} color={T.muted} />
                              <Text style={{ fontSize: 12.5, color: T.muted, marginLeft: 4, fontWeight: '500' }}>
                                Brgy. {item.barangay}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View
                          style={[
                            st.pill,
                            { backgroundColor: full ? T.redSoft : T.greenSoft },
                          ]}
                        >
                          <Text
                            style={[
                              st.pillText,
                              { color: full ? T.red : T.green },
                            ]}
                          >
                            {full ? 'FULL' : `${remaining} LEFT`}
                          </Text>
                        </View>
                      </View>

                      {/* Capacity Progress Bar */}
                      <View style={[st.bar, { marginTop: 12, marginBottom: 7 }]}>
                        <View
                          style={[
                            st.barFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: full ? T.red : pct > 80 ? T.yellow : T.green,
                            },
                          ]}
                        />
                      </View>

                      <View style={st.between}>
                        <Text style={{ fontSize: 12.5, color: T.muted, fontWeight: '500' }}>
                          Occupied: {occ} / {item.capacity}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '800',
                            color: full ? T.red : T.green,
                          }}
                        >
                          {pct}% full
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