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
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 19, fontWeight: '800', color: '#202124' }}>
          Evacuation Shelters
        </Text>
        <Text style={{ fontSize: 12, color: '#5F6368', marginTop: 2 }}>
          Drag down to view map · Live safe center capacity
        </Text>
      </View>

      <View
        style={{
          backgroundColor: '#E8F0FE',
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 16,
        }}
      >
        <Text style={{ color: '#1A73E8', fontSize: 12, fontWeight: '700' }}>
          {openCount} Open · {totalSlots} Slots
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      {/* Top Floating Google Maps Search & Back Pill */}
      <FadeBar style={st.gmapsTopArea}>
        <View style={st.gmapsNavPill}>
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={st.gmapsBackCircle}
            accessibilityRole="button"
            accessibilityLabel="Back to map"
          >
            <Ionicons name="arrow-back" size={22} color="#202124" />
          </Pressable>

          <TextInput
            style={[st.gmapsSearchInput, { marginLeft: 10 }]}
            placeholder="Filter shelters or barangay..."
            placeholderTextColor="#5F6368"
            value={filter}
            onChangeText={setFilter}
            accessibilityLabel="Filter evacuation shelters"
          />

          {filter.length > 0 && (
            <Pressable onPress={() => setFilter('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="close-circle" size={18} color="#80868B" />
            </Pressable>
          )}

          <Pressable
            onPress={load}
            hitSlop={8}
            style={{ paddingHorizontal: 8 }}
            accessibilityLabel="Refresh shelters"
          >
            <Ionicons name="refresh" size={20} color="#1A73E8" />
          </Pressable>
        </View>
      </FadeBar>

      {/* Swipeable Google Maps Bottom Sheet for Shelters */}
      <BottomSheet header={sheetHeader} expandedRatio={0.75} collapsedHeight={115} startExpanded>
        {({ isExpanded }) =>
          loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#1A73E8" />
              <Text style={{ color: '#5F6368', fontSize: 13, marginTop: 10 }}>
                Loading evacuation centers...
              </Text>
            </View>
          ) : error ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Ionicons name="cloud-offline-outline" size={32} color="#D93025" />
              <Text style={{ color: '#3C4043', fontSize: 14, textAlign: 'center', marginTop: 8 }}>
                {error}
              </Text>
              <Pressable
                onPress={load}
                style={[st.gmapsSecPill, { marginTop: 12, flex: 0, paddingHorizontal: 20 }]}
              >
                <Ionicons name="refresh" size={16} color="#1A73E8" />
                <Text style={st.gmapsSecPillText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              scrollEnabled={isExpanded}
              style={{ flex: 1, marginTop: 8 }}
              contentContainerStyle={{ paddingBottom: 24 }}
              showsVerticalScrollIndicator
            >
              {filtered.length === 0 ? (
                <Text style={{ color: '#5F6368', textAlign: 'center', paddingVertical: 24 }}>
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
                        backgroundColor: '#F8F9FA',
                        borderWidth: 1,
                        borderColor: '#E8EAED',
                        borderRadius: 16,
                        padding: 14,
                        marginBottom: 10,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: '#202124' }}>
                            {item.name}
                          </Text>
                          {!!item.barangay && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                              <Ionicons name="location-outline" size={14} color="#5F6368" />
                              <Text style={{ fontSize: 12, color: '#5F6368', marginLeft: 3 }}>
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
                      <View style={[st.bar, { marginTop: 10, marginBottom: 6 }]}>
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
                        <Text style={{ fontSize: 12, color: '#5F6368' }}>
                          Occupied: {occ} / {item.capacity}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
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