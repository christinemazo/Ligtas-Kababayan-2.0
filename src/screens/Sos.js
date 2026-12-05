import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, FadeBar } from '../ui';
import { LEVELS } from '../constants';
import { T, st } from './Styles';

export default function Sos({ loc, onBack, onSend }) {
  const [level, setLevel] = useState(0);

  const sheetHeader = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 19, fontWeight: '800', color: T.navy, letterSpacing: -0.3 }}>
          How high is the floodwater?
        </Text>
        <Text style={{ fontSize: 12.5, color: T.muted, marginTop: 2 }}>
          Select severity level below · Swipe down for full map
        </Text>
      </View>

      <View
        style={{
          backgroundColor: T.redSoft,
          borderWidth: 1,
          borderColor: 'rgba(198, 40, 40, 0.18)',
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: T.red, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 }}>
          SOS DISPATCH
        </Text>
      </View>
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
            <Ionicons name="arrow-back" size={20} color={T.navy} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: T.navy, letterSpacing: -0.2 }}>
              Request Emergency Rescue
            </Text>
            <Text style={{ fontSize: 12, color: T.muted, marginTop: 1 }} numberOfLines={1}>
              {loc?.label || (loc ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : 'No pin selected')}
            </Text>
          </View>
        </View>
      </FadeBar>

      {/* Swipeable Bottom Sheet for Floodwater Level */}
      <BottomSheet header={sheetHeader} expandedRatio={0.74} collapsedHeight={148} startExpanded>
        {({ isExpanded }) => (
          <>
            <ScrollView
              scrollEnabled={isExpanded}
              showsVerticalScrollIndicator={false}
              style={{ flex: 1, marginBottom: 12 }}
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
                      { opacity: pressed ? 0.88 : 1 },
                    ]}
                  >
                    <View style={[st.levelNum, selected && st.levelNumOn]}>
                      <Text
                        style={{
                          color: selected ? T.white : T.navy,
                          fontSize: 15,
                          fontWeight: '800',
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>

                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text
                        style={{
                          color: selected ? T.red : T.text,
                          fontSize: 15,
                          fontWeight: '800',
                          letterSpacing: -0.1,
                        }}
                      >
                        {item.n}
                      </Text>
                      <Text
                        style={{
                          color: selected ? T.red : T.muted,
                          fontSize: 12.5,
                          marginTop: 2,
                          lineHeight: 17,
                        }}
                      >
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
                { width: '100%', flex: 0 },
                (!level || !loc) && {
                  backgroundColor: T.disabled,
                  shadowOpacity: 0,
                  elevation: 0,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons name="send" size={18} color={T.white} />
              <Text style={[st.gmapsSosPillText, { fontSize: 15.5, letterSpacing: 0.6 }]}>
                {!loc ? 'SELECT LOCATION ON MAP FIRST' : !level ? 'CHOOSE WATER LEVEL ABOVE' : 'SEND SOS NOW'}
              </Text>
            </Pressable>
          </>
        )}
      </BottomSheet>
    </View>
  );
}