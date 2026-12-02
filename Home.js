import { Pressable, ScrollView, Text, View } from 'react-native';
import { Card, s } from '../ui';
import { STATUS, STEPS } from '../constants';
import { T, st } from './Styles';

function StatusCard({ mine, onPress }) {
  const failed = !!mine.error;
  const sent = !!mine.id;
  const reached = Math.max(0, STATUS.indexOf(mine.status));

  const title = failed
    ? 'SOS NOT SENT'
    : sent
      ? `Status: ${STEPS[reached]}`
      : mine.sending
        ? 'Sending your request...'
        : 'Saved on this device';

  const sub = failed
    ? 'Tap to see what went wrong.'
    : sent
      ? `Reference ID: ${mine.id}`
      : 'Will send automatically when signal returns.';

  const bg = failed ? T.redSoft : sent ? T.greenSoft : T.yellowSoft;
  const color = failed ? T.red : sent ? T.green : T.yellowText;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="View SOS request status"
      style={({ pressed }) => [
        st.statusBox,
        { backgroundColor: bg },
        pressed && s.pressed,
      ]}
    >
      <Text style={[st.statusTag, { color }]}>YOUR SOS REQUEST</Text>
      <Text style={st.statusTitle}>{title}</Text>
      <Text style={[st.body, s.mt6]}>{sub}</Text>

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
    </Pressable>
  );
}

export default function Home({
  mine,
  user,
  onSignOut,
  onAccount,
  onSos,
  onShelters,
  onStatus
}) {
  const displayName = user?.user_metadata?.full_name || user?.email || 'Citizen';

  return (
    <ScrollView contentContainerStyle={s.pad}>
      <View style={st.homeHeader}>
        {user && (
          <View style={st.userBar}>
            <Text style={st.userLabel} numberOfLines={1}>{displayName}</Text>
            <Pressable onPress={onSignOut} hitSlop={8} accessibilityRole="button" style={st.signOutPill}>
              <Text style={st.signOutText}>Sign out</Text>
            </Pressable>
          </View>
        )}

        <Text style={st.eyebrow}>EMERGENCY RESPONSE</Text>
        <Text style={st.title}>LigtasKababayan</Text>
        <Text style={st.subtitle}>
          Your safety matters. Request rescue or find a nearby evacuation shelter.
        </Text>
      </View>

      {mine && <StatusCard mine={mine} onPress={onStatus} />}

      <Card style={s.cardCenter}>
        <Text style={s.h2}>Need rescue?</Text>
        <Text style={s.muted}>
          Request emergency assistance if you are affected by flooding.
        </Text>

        <View style={st.sosHalo}>
          <Pressable
            onPress={onSos}
            accessibilityRole="button"
            accessibilityLabel="Request emergency rescue"
            style={({ pressed }) => [
              st.sosButton,
              pressed && s.pressed,
            ]}
          >
            <Text style={st.sosText}>SOS</Text>
            <Text style={st.sosHint}>TAP FOR HELP</Text>
          </Pressable>
        </View>

        <Text style={st.tiny}>
          Use SOS only when emergency assistance is needed. Provide accurate details.
        </Text>
      </Card>

      <Pressable
        onPress={onShelters}
        accessibilityRole="button"
        style={({ pressed }) => [st.linkRow, pressed && s.pressed]}
      >
        <View style={st.linkContent}>
          <Text style={st.linkTitle}>Find an evacuation shelter</Text>
          <Text style={[st.small, s.mt6]}>
            View available shelters and safe locations.
          </Text>
        </View>
        <Text style={st.chevron}>›</Text>
      </Pressable>

      <View style={[st.note, st.noteYellow, s.mt12]}>
        <Text style={[st.noteTitle, { color: T.yellowText }]}>
          FLOOD SAFETY REMINDER
        </Text>
        <Text style={st.noteBody}>
          Avoid walking or driving through floodwater. Follow official evacuation instructions and move to higher ground when advised.
        </Text>
      </View>
    </ScrollView>
  );
}