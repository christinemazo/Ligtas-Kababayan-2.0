import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, Btn, Chip, FadeBar, Note, s } from '../ui';
import { STATUS, STEPS, VULS, smsText } from '../constants';
import { T, st } from './Styles';

export default function Sent({ mine, onSave, onRescued, onTryAgain, onHome }) {
  const [head, setHead] = useState(mine.head || '');
  const [vul, setVul] = useState(mine.vul || []);
  const [name, setName] = useState(mine.name || '');
  const [phone, setPhone] = useState(mine.phone || '');
  const [desc, setDesc] = useState(mine.desc || '');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const toggleVul = (v) =>
    setVul((cur) =>
      cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]
    );

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ name, phone, head: head.trim(), vul, desc });
    } finally {
      setSaving(false);
    }
  };

  const sent = !!mine.id;
  const waiting = !sent && !mine.sending;
  const reached = STATUS.indexOf(mine.status);
  const isReceivedByAdmin = sent && !mine.sending && !mine.error && reached >= 1;
  const sms = smsText(mine);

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

  const openSms = () => {
    const body = encodeURIComponent(smsText(mine));
    const url = Platform.OS === 'ios' ? `sms:&body=${body}` : `sms:?body=${body}`;
    Linking.openURL(url).catch(() => {});
  };

  const statusTitle = mine.error
    ? 'SOS Not Sent'
    : sent
      ? isReceivedByAdmin
        ? 'Rescuer On The Way'
        : 'SOS Request Submitted'
      : mine.sending
        ? 'Sending Your Request...'
        : 'Saved Offline on Device';

  const sheetHeader = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text
          style={{
            fontSize: 18.5,
            fontWeight: '800',
            color: mine.error ? T.red : isReceivedByAdmin ? T.green : T.navy,
            letterSpacing: -0.3,
          }}
        >
          {statusTitle}
        </Text>
        <Text style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
          {sent ? `Reference ID: ${mine.id} · Drag down for map` : 'Drag down to view map'}
        </Text>
      </View>

      {sent && !mine.error && (
        <View
          style={{
            backgroundColor: isReceivedByAdmin ? T.greenSoft : T.blueSoft,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
          }}
        >
          <Text
            style={{
              color: isReceivedByAdmin ? T.green : T.blue,
              fontSize: 11,
              fontWeight: '800',
              letterSpacing: 0.5,
            }}
          >
            {isReceivedByAdmin ? 'ACKNOWLEDGED' : 'LIVE'}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      pointerEvents="box-none"
    >
      {/* Top Floating Back Pill */}
      <FadeBar style={st.gmapsTopArea}>
        <View style={st.gmapsNavPill}>
          <Pressable
            onPress={onHome}
            hitSlop={10}
            style={st.gmapsBackCircle}
            accessibilityRole="button"
            accessibilityLabel="Back to map"
          >
            <Ionicons name="arrow-back" size={20} color={T.navy} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: T.navy, letterSpacing: -0.2 }}>
              Active Rescue Status
            </Text>
            <Text style={{ fontSize: 12, color: T.muted, marginTop: 1 }}>
              Tap arrow to return to main map controls
            </Text>
          </View>
        </View>
      </FadeBar>

      {/* Swipeable Bottom Sheet for SOS Status & Rescued Confirmation */}
      <BottomSheet header={sheetHeader} expandedRatio={0.80} collapsedHeight={138} startExpanded>
        {({ isExpanded }) =>
          mine.error ? (
            <ScrollView scrollEnabled={isExpanded} showsVerticalScrollIndicator={false}>
              <View style={[st.statusBox, { backgroundColor: T.redSoft, borderWidth: 1, borderColor: 'rgba(198, 40, 40, 0.2)' }]}>
                <Text style={{ color: T.red, fontSize: 19, fontWeight: '800' }}>
                  SOS NOT SENT
                </Text>
                <Text style={[st.body, { marginTop: 8 }]}>
                  {mine.error === 'outside'
                    ? 'Your location is outside the barangays covered by this system.'
                    : mine.error === 'ongoing'
                      ? 'You already have a request that is still open, so a new one was not sent. Rescuers already have your location. Please wait for help.'
                      : 'The server could not accept this request.'}
                </Text>
              </View>

              <Text style={[st.body, { lineHeight: 22, marginBottom: 14 }]}>
                If you are in immediate danger, call 911 or your local emergency
                hotline immediately.
              </Text>

              {mine.error !== 'ongoing' && <Btn title="Try again" onPress={onTryAgain} />}
              <Btn kind="sec" title="Back to map" onPress={onHome} style={s.mt8} />
            </ScrollView>
          ) : (
            <ScrollView
              scrollEnabled={isExpanded}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 30 }}
            >
              {/* Rescuer On The Way Banner when Acknowledged */}
              {isReceivedByAdmin && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 11,
                    backgroundColor: T.greenSoft,
                    borderWidth: 1.2,
                    borderColor: T.green,
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 14,
                  }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: T.green,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="navigate" size={19} color={T.white} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: T.green, fontSize: 14.5, fontWeight: '800' }}>
                      Rescuer is on the way!
                    </Text>
                    <Text style={{ color: T.text, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>
                      Dispatchers have acknowledged your SOS. Stay visible and keep your phone nearby.
                    </Text>
                  </View>
                </View>
              )}

              {/* Citizen Rescue Confirmation Button (enabled only once received in admin) */}
              {mine.status !== 'done' && (
                <View style={{ marginBottom: 14 }}>
                  <Btn
                    title={
                      confirming
                        ? 'Confirming rescue...'
                        : isReceivedByAdmin
                          ? 'I Have Been Rescued'
                          : 'Waiting for Admin to Receive SOS'
                    }
                    onPress={confirmRescuePress}
                    disabled={confirming || !isReceivedByAdmin}
                    style={{
                      backgroundColor: isReceivedByAdmin ? T.green : T.disabled,
                      borderRadius: 999,
                      minHeight: 48,
                    }}
                  />
                  {!isReceivedByAdmin && (
                    <Text style={{ fontSize: 12, color: T.muted, textAlign: 'center', marginTop: 6 }}>
                      You can confirm rescue once dispatchers mark your SOS as received.
                    </Text>
                  )}
                </View>
              )}

              {/* Progress Steps */}
              <View
                style={{
                  backgroundColor: T.background,
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: T.border,
                  marginBottom: 14,
                }}
              >
                <Text style={[st.h3, { fontSize: 15.5, marginBottom: 14 }]}>
                  Response Progress
                </Text>

                {STEPS.map((step, index) => {
                  const done = sent && index <= reached;
                  const current = sent && index === reached;

                  return (
                    <View
                      key={step}
                      style={[
                        st.step,
                        { marginBottom: index === STEPS.length - 1 ? 0 : 12 },
                      ]}
                    >
                      <View style={[st.stepDot, done && st.stepDotDone]}>
                        <Text
                          style={{ color: done ? T.white : T.muted, fontWeight: '800', fontSize: 13 }}
                        >
                          {done ? '✓' : index + 1}
                        </Text>
                      </View>
                      <Text
                        style={[
                          st.stepText,
                          {
                            color: current ? T.green : done ? T.navy : T.muted,
                            fontWeight: current ? '800' : '700',
                          },
                        ]}
                      >
                        {step}
                      </Text>
                    </View>
                  );
                })}

                {waiting && (
                  <View style={{ marginTop: 14 }}>
                    <Note>
                      Waiting for a connection. The app will send your request when internet access returns.
                    </Note>
                    <View style={[st.smsBox, { marginTop: 10 }]}>
                      <Text selectable style={{ color: T.navy, lineHeight: 21 }}>
                        {sms}
                      </Text>
                    </View>
                    <Btn kind="sec" title="Open SMS" onPress={openSms} />
                  </View>
                )}
              </View>

              {/* Emergency Details Form */}
              <View
                style={{
                  backgroundColor: T.background,
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: T.border,
                }}
              >
                <Text style={[st.h2, { fontSize: 17 }]}>Emergency Details (Optional)</Text>
                <Text style={[st.small, { marginTop: 4, marginBottom: 14 }]}>
                  Add details to help responders locate and assist you faster.
                </Text>

                <Text style={s.label}>People with you</Text>
                <TextInput
                  style={s.input}
                  value={head}
                  onChangeText={(txt) => setHead(txt.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="Enter number of people (e.g., 4)"
                  placeholderTextColor={T.muted}
                  maxLength={3}
                />

                <Text style={s.label}>Anyone needing extra assistance?</Text>
                <View style={s.chips}>
                  {VULS.map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      on={vul.includes(item)}
                      onPress={() => toggleVul(item)}
                    />
                  ))}
                </View>

                <Text style={s.label}>Full name</Text>
                <TextInput
                  style={s.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={T.muted}
                  autoCapitalize="words"
                />

                <Text style={s.label}>Contact number</Text>
                <TextInput
                  style={s.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Enter your phone number"
                  placeholderTextColor={T.muted}
                />

                <Text style={s.label}>Nearby landmark or instructions</Text>
                <TextInput
                  style={[s.input, s.textarea, { minHeight: 90, textAlignVertical: 'top' }]}
                  value={desc}
                  onChangeText={setDesc}
                  multiline
                  placeholder="Describe a nearby landmark or other useful details"
                  placeholderTextColor={T.muted}
                />

                <Btn
                  title={saving ? 'Saving details...' : 'Save Emergency Details'}
                  onPress={save}
                  disabled={saving || !!mine.sending}
                  style={[s.mt12, { borderRadius: 999 }]}
                />
              </View>
            </ScrollView>
          )
        }
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}