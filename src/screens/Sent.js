import { useState } from 'react';
import {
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
import { BottomSheet, Btn, Chip, ExecutiveModal, FadeBar, Note, s, useLang, useTheme } from '../ui';
import { STATUS, STEPS_BY_LANG, VULS, smsText } from '../constants';
import { T, st } from './Styles';
import { usePrivacy } from '../PrivacyNotice';

export default function Sent({ mine, onSave, onRescued, onTryAgain, onHome }) {
  const { dark, c } = useTheme();
  const { lang, t } = useLang();
  const steps = STEPS_BY_LANG[lang] || STEPS_BY_LANG.en;
  const pv = usePrivacy();

  const [head, setHead] = useState(mine.head || '');
  const [vul, setVul] = useState(mine.vul || []);
  const [name, setName] = useState(mine.name || '');
  const [phone, setPhone] = useState(mine.phone || '');
  const [desc, setDesc] = useState(mine.desc || '');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rescueModalOpen, setRescueModalOpen] = useState(false);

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
  const citizenMarkedSafe = !!mine.citizen_safe_at;
  const sms = smsText(mine);

  const runConfirmRescue = async () => {
    setRescueModalOpen(false);
    setConfirming(true);
    try {
      await onRescued?.();
    } finally {
      setConfirming(false);
    }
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
        ? t.rescuerOnTheWay
        : t.sosSubmitted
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
            color: mine.error ? c.sos : isReceivedByAdmin ? c.ok : c.tx,
            letterSpacing: -0.3,
          }}
        >
          {statusTitle}
        </Text>
        <Text style={{ fontSize: 12, color: c.mut, marginTop: 2 }}>
          {sent
            ? `Reference ID: ${mine.id}${citizenMarkedSafe ? ' · Safe reported (awaiting admin)' : ''} · ${t.swipeDownMap}`
            : t.swipeDownMap}
        </Text>
      </View>

      {sent && !mine.error && (
        <View
          style={{
            backgroundColor: citizenMarkedSafe || isReceivedByAdmin ? c.okSoft : c.priSoft,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
          }}
        >
          <Text
            style={{
              color: citizenMarkedSafe || isReceivedByAdmin ? c.ok : c.pri,
              fontSize: 11,
              fontWeight: '800',
              letterSpacing: 0.5,
            }}
          >
            {citizenMarkedSafe ? 'SAFE REPORTED' : isReceivedByAdmin ? 'ACKNOWLEDGED' : 'LIVE'}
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
            onPress={onHome}
            hitSlop={10}
            style={[st.gmapsBackCircle, { backgroundColor: c.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Back to map"
          >
            <Ionicons name="arrow-back" size={20} color={c.tx} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: c.tx, letterSpacing: -0.2 }}>
              {t.activeRescueStatus}
            </Text>
            <Text style={{ fontSize: 12, color: c.mut, marginTop: 1 }}>
              {t.tapArrowReturn}
            </Text>
          </View>
        </View>
      </FadeBar>

      <BottomSheet header={sheetHeader} expandedRatio={0.80} collapsedHeight={138} startExpanded>
        {({ isExpanded }) =>
          mine.error ? (
            <ScrollView scrollEnabled={isExpanded} showsVerticalScrollIndicator={false}>
              <View style={[st.statusBox, { backgroundColor: c.sosSoft, borderWidth: 1, borderColor: c.sosRing }]}>
                <Text style={{ color: c.sos, fontSize: 19, fontWeight: '800' }}>
                  SOS NOT SENT
                </Text>
                <Text style={[st.body, { color: c.tx, marginTop: 8 }]}>
                  {mine.error === 'outside'
                    ? 'Your location is outside the barangays covered by this system.'
                    : mine.error === 'ongoing'
                      ? 'You already have a request that is still open, so a new one was not sent. Rescuers already have your location. Please wait for help.'
                      : 'The server could not accept this request.'}
                </Text>
              </View>

              <Text style={[st.body, { color: c.tx, lineHeight: 22, marginBottom: 14 }]}>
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
              {isReceivedByAdmin && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 11,
                    backgroundColor: c.okSoft,
                    borderWidth: 1.2,
                    borderColor: c.ok,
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
                      backgroundColor: c.ok,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={citizenMarkedSafe ? 'notifications' : 'navigate'} size={19} color={T.white} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.ok, fontSize: 14.5, fontWeight: '800' }}>
                      {citizenMarkedSafe
                        ? 'Admin notified that you are safe · Waiting for admin confirmation'
                        : t.rescuerBannerTitle}
                    </Text>
                    <Text style={{ color: c.tx, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>
                      {citizenMarkedSafe
                        ? 'Your SOS stays open until an admin confirms and marks it Rescued.'
                        : t.rescuerBannerBody}
                    </Text>
                  </View>
                </View>
              )}

              {mine.status !== 'done' && (
                <View style={{ marginBottom: 14 }}>
                  <Btn
                    title={
                      confirming
                        ? 'Confirming rescue...'
                        : citizenMarkedSafe
                          ? 'Safe Reported · Awaiting Admin'
                          : isReceivedByAdmin
                            ? t.iHaveBeenRescued
                            : t.waitingAdminReceive
                    }
                    onPress={() => isReceivedByAdmin && !citizenMarkedSafe && setRescueModalOpen(true)}
                    disabled={confirming || !isReceivedByAdmin || citizenMarkedSafe}
                    style={{
                      backgroundColor: citizenMarkedSafe
                        ? dark
                          ? '#334155'
                          : T.disabled
                        : isReceivedByAdmin
                          ? c.ok
                          : dark
                            ? '#334155'
                            : T.disabled,
                      borderRadius: 999,
                      minHeight: 48,
                    }}
                  />
                  {!isReceivedByAdmin && (
                    <Text style={{ fontSize: 12, color: c.mut, textAlign: 'center', marginTop: 6 }}>
                      {t.confirmRescueHint}
                    </Text>
                  )}
                </View>
              )}

              <View
                style={{
                  backgroundColor: c.surface,
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: c.bd,
                  marginBottom: 14,
                }}
              >
                <Text style={[st.h3, { color: c.tx, fontSize: 15.5, marginBottom: 14 }]}>
                  {t.responseProgress}
                </Text>

                {steps.map((step, index) => {
                  const done = sent && index <= reached;
                  const current = sent && index === reached;

                  return (
                    <View
                      key={step}
                      style={[
                        st.step,
                        { marginBottom: index === steps.length - 1 ? 0 : 12 },
                      ]}
                    >
                      <View
                        style={[
                          st.stepDot,
                          { backgroundColor: dark ? '#23324D' : T.track },
                          done && { backgroundColor: c.ok },
                        ]}
                      >
                        <Text
                          style={{ color: done ? T.white : c.mut, fontWeight: '800', fontSize: 13 }}
                        >
                          {done ? '✓' : index + 1}
                        </Text>
                      </View>
                      <Text
                        style={[
                          st.stepText,
                          {
                            color: current ? c.ok : done ? c.tx : c.mut,
                            fontWeight: current ? '800' : '700',
                          },
                        ]}
                      >
                        {index === 2 && citizenMarkedSafe
                          ? `${step} · Safe Reported (Awaiting Admin)`
                          : step}
                      </Text>
                    </View>
                  );
                })}

                {waiting && (
                  <View style={{ marginTop: 14 }}>
                    <Note>
                      Waiting for a connection. The app will send your request when internet access returns.
                    </Note>
                    <View style={[st.smsBox, { backgroundColor: c.priSoft, marginTop: 10 }]}>
                      <Text selectable style={{ color: c.tx, lineHeight: 21 }}>
                        {sms}
                      </Text>
                    </View>
                    <Btn kind="sec" title="Open SMS" onPress={openSms} />
                  </View>
                )}
              </View>

              <View
                style={{
                  backgroundColor: c.surface,
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: c.bd,
                }}
              >
                <Text style={[st.h2, { color: c.tx, fontSize: 17 }]}>{t.emergencyDetailsOpt}</Text>
                <Text style={[st.small, { color: c.mut, marginTop: 4, marginBottom: 14 }]}>
                  {t.emergencyDetailsSub}
                </Text>

                <Text style={[s.label, { color: c.tx }]}>{t.peopleWithYou}</Text>
                <TextInput
                  style={[s.input, { backgroundColor: c.card, borderColor: c.bd, color: c.tx }]}
                  value={head}
                  onChangeText={(txt) => setHead(txt.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder={t.peoplePlaceholder}
                  placeholderTextColor={c.mut}
                  maxLength={3}
                />

                <Text style={[s.label, { color: c.tx }]}>{t.extraAssistance}</Text>
                <Text style={{ fontSize: 11.5, color: c.mut, marginBottom: 6 }}>{pv.sensitiveNote}</Text>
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

                <Text style={[s.label, { color: c.tx }]}>{t.fullName}</Text>
                <TextInput
                  style={[s.input, { backgroundColor: c.card, borderColor: c.bd, color: c.tx }]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={c.mut}
                  autoCapitalize="words"
                />

                <Text style={[s.label, { color: c.tx }]}>{t.contactNumber}</Text>
                <TextInput
                  style={[s.input, { backgroundColor: c.card, borderColor: c.bd, color: c.tx }]}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Enter your phone number"
                  placeholderTextColor={c.mut}
                />

                <Text style={[s.label, { color: c.tx }]}>{t.landmarkLabel}</Text>
                <TextInput
                  style={[
                    s.input,
                    s.textarea,
                    { backgroundColor: c.card, borderColor: c.bd, color: c.tx, minHeight: 90, textAlignVertical: 'top' },
                  ]}
                  value={desc}
                  onChangeText={setDesc}
                  multiline
                  placeholder={t.landmarkPlaceholder}
                  placeholderTextColor={c.mut}
                />

                <Btn
                  title={saving ? t.savingDetails : t.saveDetails}
                  onPress={save}
                  disabled={saving || !!mine.sending}
                  style={[s.mt12, { borderRadius: 999 }]}
                />
              </View>
            </ScrollView>
          )
        }
      </BottomSheet>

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
    </KeyboardAvoidingView>
  );
}