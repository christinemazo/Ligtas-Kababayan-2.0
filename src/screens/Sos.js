import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, FadeBar, useLang, useTheme } from '../ui';
import { LEVELS_BY_LANG } from '../constants';
import { T, st } from './Styles';
import { usePrivacy } from '../PrivacyNotice';

export default function Sos({ loc, onBack, onSend }) {
  const { dark, c } = useTheme();
  const { lang, t } = useLang();
  const levels = LEVELS_BY_LANG[lang] || LEVELS_BY_LANG.en;
  const [level, setLevel] = useState(0);
  const pv = usePrivacy();

  const sheetHeader = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 19, fontWeight: '800', color: c.tx, letterSpacing: -0.3 }}>
          {t.howHighWater}
        </Text>
        <Text style={{ fontSize: 12.5, color: c.mut, marginTop: 2 }}>
          {t.selectSeverity}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: c.sosSoft,
          borderWidth: 1,
          borderColor: c.sosRing,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: c.sos, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 }}>
          SOS DISPATCH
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
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: c.tx, letterSpacing: -0.2 }}>
              {t.reqEmergencyRescue}
            </Text>
            <Text style={{ fontSize: 12, color: c.mut, marginTop: 1 }} numberOfLines={1}>
              {loc?.label || (loc ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : 'No pin selected')}
            </Text>
          </View>
        </View>
      </FadeBar>

      <BottomSheet header={sheetHeader} expandedRatio={0.74} collapsedHeight={148} startExpanded>
        {({ isExpanded }) => (
          <>
            <ScrollView
              scrollEnabled={isExpanded}
              showsVerticalScrollIndicator={false}
              style={{ flex: 1, marginBottom: 12 }}
            >
              {levels.map((item, index) => {
                const selected = level === item.k;

                return (
                  <Pressable
                    key={item.k}
                    onPress={() => setLevel(item.k)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      st.gmapsLevelRow,
                      { backgroundColor: c.surface, borderColor: c.bd },
                      selected && { backgroundColor: c.sosSoft, borderColor: c.sos, borderWidth: 1.5 },
                      { opacity: pressed ? 0.88 : 1 },
                    ]}
                  >
                    <View
                      style={[
                        st.levelNum,
                        { backgroundColor: c.priSoft },
                        selected && { backgroundColor: c.sos },
                      ]}
                    >
                      <Text
                        style={{
                          color: selected ? T.white : c.pri,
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
                          color: selected ? c.sos : c.tx,
                          fontSize: 15,
                          fontWeight: '800',
                          letterSpacing: -0.1,
                        }}
                      >
                        {item.n}
                      </Text>
                      <Text
                        style={{
                          color: selected ? c.sos : c.mut,
                          fontSize: 12.5,
                          marginTop: 2,
                          lineHeight: 17,
                        }}
                      >
                        {item.d}
                      </Text>
                    </View>

                    <View style={[st.radio, { borderColor: c.bd }, selected && { borderColor: c.sos }]}>
                      {selected && <View style={[st.radioDot, { backgroundColor: c.sos }]} />}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={{ fontSize: 11.5, lineHeight: 16, color: c.mut, marginBottom: 8 }}>{pv.sosNote}</Text>

            <Pressable
              disabled={!level || !loc}
              onPress={() => onSend(level, loc)}
              accessibilityRole="button"
              accessibilityLabel={t.sendSosNow}
              style={({ pressed }) => [
                st.gmapsSosPill,
                { width: '100%', flex: 0, backgroundColor: c.sos, shadowColor: c.sos },
                (!level || !loc) && {
                  backgroundColor: dark ? '#334155' : T.disabled,
                  shadowOpacity: 0,
                  elevation: 0,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons name="send" size={18} color={T.white} />
              <Text style={[st.gmapsSosPillText, { fontSize: 15.5, letterSpacing: 0.6 }]}>
                {!loc ? t.selectLocFirst : !level ? t.chooseWaterLevel : t.sendSosNow}
              </Text>
            </Pressable>
          </>
        )}
      </BottomSheet>
    </View>
  );
}