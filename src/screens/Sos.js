import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, FadeBar } from '../ui';
import { LEVELS } from '../constants';
import { T, st } from './Styles';

export default function Sos({ loc, onBack, onSend }) {
  const [level, setLevel] = useState(0);

  const sheetHeader = (
    <View style={{ marginBottom: 6 }}>
      <Text style={{ fontSize: 19, fontWeight: '800', color: '#202124' }}>
        How high is the floodwater?
      </Text>
      <Text style={{ fontSize: 13, color: '#5F6368', marginTop: 2 }}>
        Drag down to view map · Select water level below
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      {/* Top Floating Back Pill */}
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
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#202124' }}>
              Request Emergency Rescue
            </Text>
            <Text style={{ fontSize: 12, color: '#5F6368' }} numberOfLines={1}>
              {loc?.label || (loc ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : 'No pin selected')}
            </Text>
          </View>
        </View>
      </FadeBar>

      {/* Swipeable Bottom Sheet for Floodwater Level */}
      <BottomSheet header={sheetHeader} expandedRatio={0.72} collapsedHeight={145} startExpanded>
        {({ isExpanded }) => (
          <>
            <ScrollView
              scrollEnabled={isExpanded}
              showsVerticalScrollIndicator={false}
              style={{ flex: 1, marginBottom: 10 }}
            >
              {LEVELS.map((item, index) => {
                const selected = level === item.k;

                return (
                  <Pressable
                    key={item.k}
                    onPress={() => setLevel(item.k)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      st.gmapsLevelRow,
                      selected && st.gmapsLevelRowOn,
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <View style={[st.levelNum, selected && st.levelNumOn]}>
                      <Text
                        style={{
                          color: selected ? T.white : T.navy,
                          fontSize: 15,
                          fontWeight: '900',
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#202124', fontSize: 15, fontWeight: '700' }}>
                        {item.n}
                      </Text>
                      <Text style={{ color: selected ? T.red : '#5F6368', fontSize: 12, marginTop: 2 }}>
                        {item.d}
                      </Text>
                    </View>

                    <View style={[st.radio, selected && st.radioOn]}>
                      {selected && <View style={st.radioDot} />}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              disabled={!level || !loc}
              onPress={() => onSend(level, loc)}
              accessibilityRole="button"
              accessibilityLabel="Send emergency rescue request"
              style={({ pressed }) => [
                st.gmapsSosPill,
                { width: '100%', paddingVertical: 15, flex: 0 },
                (!level || !loc) && { backgroundColor: '#DADCE0' },
                pressed && { opacity: 0.88 },
              ]}
            >
              <Ionicons name="send" size={18} color="#FFFFFF" />
              <Text style={[st.gmapsSosPillText, { fontSize: 16 }]}>
                {!loc ? 'Select location on map first' : !level ? 'Choose water level above' : 'SEND SOS NOW'}
              </Text>
            </Pressable>
          </>
        )}
      </BottomSheet>
    </View>
  );
}