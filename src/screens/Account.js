import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { sendResetCode, setNewPassword, signIn, signUp, verifyResetCode } from '../auth';
import { T, st } from './Styles';

const APP_LOGO = require('../../assets/AppIcon2.png');

// Clean interactive input row with left icon, focus highlight, and optional right element.
function IconInput({
  icon,
  value,
  onChangeText,
  placeholder,
  label,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoCorrect = false,
  maxLength,
  onSubmitEditing,
  right,
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[st.authInputBox, focused && st.authInputBoxFocus]}>
      <Ionicons
        name={icon}
        size={19}
        color={focused ? T.navy : T.muted}
        style={st.authInputLeftIcon}
      />
      <TextInput
        style={st.authInputControl}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={T.muted}
        accessibilityLabel={label}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        maxLength={maxLength}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmitEditing}
      />
      {right}
    </View>
  );
}

// Password input with focus highlight and eye visibility toggle.
function PasswordField({ value, onChangeText, placeholder, label, onSubmitEditing }) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[st.authInputBox, focused && st.authInputBoxFocus]}>
      <Ionicons
        name="lock-closed-outline"
        size={19}
        color={focused ? T.navy : T.muted}
        style={st.authInputLeftIcon}
      />
      <TextInput
        style={st.authInputControl}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={T.muted}
        accessibilityLabel={label}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmitEditing}
      />
      <Pressable
        onPress={() => setShow((v) => !v)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={show ? 'Hide password' : 'Show password'}
        style={st.authInputRightIcon}
      >
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={T.muted} />
      </Pressable>
    </View>
  );
}

const HERO_CONTENT = {
  in: {
    badge: 'CITIZEN ACCESS',
    line1: 'Welcome Back,',
    line2: 'Kababayan',
  },
  up: {
    badge: 'NEW REGISTRATION',
    line1: 'Create Your',
    line2: 'Citizen Account',
  },
  forgot: {
    badge: 'ACCOUNT RECOVERY',
    line1: 'Forgot Your',
    line2: 'Password?',
  },
  reset: {
    badge: 'SECURITY VERIFICATION',
    line1: 'Set a New',
    line2: 'Password',
  },
};

export default function Account({ onDone, onBack, initialMode = 'welcome' }) {
  const [mode, setMode] = useState(initialMode); // 'welcome' | 'in' | 'up' | 'forgot' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const creating = mode === 'up';
  const validEmail = (m) => /^\S+@\S+\.\S+$/.test(m);

  // Simple 0-3 password strength score for Sign Up feedback
  const passScore =
    password.length === 0
      ? 0
      : password.length < 6
        ? 1
        : password.length >= 10 && /[0-9]/.test(password)
          ? 3
          : 2;

  const goMode = (next) => {
    setMode(next);
    setError('');
    setInfo('');
    setPassword('');
    setConfirmPass('');
    setCode('');
    setVerified(false);
  };

  const submit = async () => {
    const mail = email.trim();
    if (creating && !name.trim()) return setError('Enter your full name.');
    if (!validEmail(mail)) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('The password needs at least 6 characters.');
    if (creating && password !== confirmPass) return setError('Passwords do not match.');

    setError('');
    setBusy(true);
    try {
      if (creating) await signUp(mail, password, name.trim());
      else await signIn(mail, password);
      setBusy(false);
      onDone();
    } catch (e) {
      setBusy(false);
      setError(e.message);
    }
  };

  const sendCode = async () => {
    const mail = email.trim();
    if (!validEmail(mail)) return setError('Enter a valid email address.');
    setError('');
    setBusy(true);
    try {
      await sendResetCode(mail);
      setBusy(false);
      goMode('reset');
      setInfo(`If ${mail} has an account, a code was sent to it. Check your inbox and spam folder.`);
    } catch (e) {
      setBusy(false);
      setError(e.message);
    }
  };

  const resetPassword = async () => {
    if (!/^\d{6,10}$/.test(code.trim())) return setError('Enter the code from your email (numbers only).');
    if (password.length < 6) return setError('The new password needs at least 6 characters.');

    setError('');
    setBusy(true);
    try {
      if (!verified) {
        await verifyResetCode(email.trim(), code.trim());
        setVerified(true);
      }
      await setNewPassword(password);
      setBusy(false);
      onDone();
    } catch (e) {
      setBusy(false);
      setError(e.message);
    }
  };

  // ----- FULL-BLEED WELCOME SCREEN -----
  if (mode === 'welcome') {
    return (
      <View style={st.authWelcomeRoot}>
        {/* Decorative architectural rings */}
        <View style={st.authDecoRingLarge} pointerEvents="none" />
        <View style={st.authDecoRingSmall} pointerEvents="none" />

        <View style={st.authWelcomeTop}>
          <View style={st.authBrandOuterRing}>
            <View style={st.authBrandBadge}>
              <Image source={APP_LOGO} style={st.authBrandLogoImg} resizeMode="cover" />
            </View>
          </View>
          <Text style={st.authBrandName}>LIGTAS KABABAYAN</Text>
          <View style={st.authStatusPill}>
            <View style={st.authStatusDot} />
            <Text style={st.authStatusPillText}>FLOOD RESCUE & SHELTER RESPONSE</Text>
          </View>
        </View>

        <View style={st.authWelcomeCenter}>
          <Text style={st.authWelcomeTitle}>Stay Ready. Stay Safe.</Text>
          <Text style={st.authWelcomeSub}>
            Sign in once to send GPS flood rescue requests, track response status, and locate open evacuation shelters.
          </Text>

          <Pressable
            onPress={() => goMode('in')}
            accessibilityRole="button"
            style={({ pressed }) => [st.authPillSolidWhite, pressed && { opacity: 0.9 }]}
          >
            <Text style={st.authPillSolidWhiteText}>SIGN IN</Text>
            <Ionicons name="arrow-forward" size={18} color={T.navy} />
          </Pressable>

          <Pressable
            onPress={() => goMode('up')}
            accessibilityRole="button"
            style={({ pressed }) => [st.authPillOutline, pressed && { opacity: 0.8 }]}
          >
            <Text style={st.authPillOutlineText}>CREATE AN ACCOUNT</Text>
          </Pressable>
        </View>

        <View style={st.authWelcomeFoot}>
          <Ionicons name="lock-closed" size={13} color={T.headerText} style={{ opacity: 0.7 }} />
          <Text style={st.authWelcomeFootText}>Verified Citizen Emergency Portal</Text>
        </View>
      </View>
    );
  }

  // ----- SPLIT HEADER + ROUNDED WHITE SHEET -----
  const hero = HERO_CONTENT[mode] || HERO_CONTENT.in;

  return (
    <KeyboardAvoidingView
      style={st.authSplitRoot}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Navy Header */}
      <View style={st.authTopHero}>
        <View style={st.authHeroRing} pointerEvents="none" />

        <View style={st.authHeroTopBar}>
          <Pressable
            onPress={() => (onBack ? onBack() : goMode('welcome'))}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={st.authHeroBack}
          >
            <Ionicons name="arrow-back" size={20} color={T.white} />
          </Pressable>

          <View style={st.authHeroBadgePill}>
            <Text style={st.authHeroBadgeText}>{hero.badge}</Text>
          </View>
        </View>

        <Text style={st.authHeroTitle}>
          {hero.line1}
          {'\n'}
          {hero.line2}
        </Text>
      </View>

      {/* Rounded White Bottom Sheet */}
      <View style={st.authSheet}>
        <ScrollView
          contentContainerStyle={st.authSheetScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Segmented Tab Switcher for Sign In / Sign Up */}
          {(mode === 'in' || mode === 'up') && (
            <View style={st.authTabBar}>
              <Pressable
                onPress={() => goMode('in')}
                style={[st.authTabItem, mode === 'in' && st.authTabItemOn]}
              >
                <Text style={[st.authTabText, mode === 'in' && st.authTabTextOn]}>Sign In</Text>
              </Pressable>
              <Pressable
                onPress={() => goMode('up')}
                style={[st.authTabItem, mode === 'up' && st.authTabItemOn]}
              >
                <Text style={[st.authTabText, mode === 'up' && st.authTabTextOn]}>Create Account</Text>
              </Pressable>
            </View>
          )}

          {/* ----- sign in / create account ----- */}
          {(mode === 'in' || mode === 'up') && (
            <>
              {creating && (
                <View style={st.authFieldGroup}>
                  <Text style={st.authFieldLabel}>Full Name</Text>
                  <IconInput
                    icon="person-outline"
                    value={name}
                    onChangeText={setName}
                    placeholder="Juan Dela Cruz"
                    label="Full name"
                    autoCapitalize="words"
                    right={
                      name.trim().length > 1 ? (
                        <Ionicons name="checkmark-circle" size={19} color={T.green} style={st.authInputRightIcon} />
                      ) : null
                    }
                  />
                </View>
              )}

              <View style={st.authFieldGroup}>
                <Text style={st.authFieldLabel}>Email Address</Text>
                <IconInput
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="citizen@email.com"
                  label="Email"
                  keyboardType="email-address"
                  right={
                    validEmail(email.trim()) ? (
                      <Ionicons name="checkmark-circle" size={19} color={T.green} style={st.authInputRightIcon} />
                    ) : null
                  }
                />
              </View>

              <View style={st.authFieldGroup}>
                <View style={st.authLabelRow}>
                  <Text style={st.authFieldLabel}>Password</Text>
                  {!creating && (
                    <Pressable onPress={() => goMode('forgot')} hitSlop={8} accessibilityRole="button">
                      <Text style={st.forgotLinkText}>Forgot password?</Text>
                    </Pressable>
                  )}
                </View>
                <PasswordField
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  label="Password"
                  onSubmitEditing={creating ? undefined : submit}
                />

                {/* Live password strength indicator on Sign Up */}
                {creating && password.length > 0 && (
                  <View style={st.authStrengthWrap}>
                    <View style={st.authStrengthBars}>
                      {[1, 2, 3].map((lvl) => (
                        <View
                          key={lvl}
                          style={[
                            st.authStrengthBar,
                            passScore >= lvl && {
                              backgroundColor:
                                passScore === 1 ? T.red : passScore === 2 ? T.yellow : T.green,
                            },
                          ]}
                        />
                      ))}
                    </View>
                    <Text style={st.authStrengthLabel}>
                      {passScore === 1 ? 'Too short' : passScore === 2 ? 'Good' : 'Strong'}
                    </Text>
                  </View>
                )}
              </View>

              {creating && (
                <View style={st.authFieldGroup}>
                  <Text style={st.authFieldLabel}>Confirm Password</Text>
                  <PasswordField
                    value={confirmPass}
                    onChangeText={setConfirmPass}
                    placeholder="Re-enter your password"
                    label="Confirm Password"
                    onSubmitEditing={submit}
                  />
                </View>
              )}

              {!!error && (
                <View style={st.authAlertRed}>
                  <Ionicons name="alert-circle" size={18} color={T.red} />
                  <Text style={st.authAlertRedText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={submit}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => [
                  st.authPrimaryPill,
                  busy && { opacity: 0.55 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={st.authPrimaryPillText}>
                  {busy ? 'PLEASE WAIT...' : creating ? 'CREATE ACCOUNT' : 'SIGN IN'}
                </Text>
                {!busy && (
                  <View style={st.authPillArrowCircle}>
                    <Ionicons name="arrow-forward" size={16} color={T.navy} />
                  </View>
                )}
              </Pressable>

              <View style={st.authBottomSwitch}>
                <Text style={st.authBottomMuted}>
                  {creating ? 'Already have an account? ' : "Don't have an account? "}
                </Text>
                <Pressable onPress={() => goMode(creating ? 'in' : 'up')} hitSlop={8}>
                  <Text style={st.authBottomAction}>{creating ? 'Sign In' : 'Sign Up'}</Text>
                </Pressable>
              </View>
            </>
          )}

          {/* ----- forgot password: ask for the email ----- */}
          {mode === 'forgot' && (
            <>
              <Text style={st.small}>
                Enter your registered email address and we will send a verification code to reset your password.
              </Text>

              <View style={[st.authFieldGroup, { marginTop: 20 }]}>
                <Text style={st.authFieldLabel}>Email Address</Text>
                <IconInput
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="citizen@email.com"
                  label="Email"
                  keyboardType="email-address"
                  onSubmitEditing={sendCode}
                />
              </View>

              {!!error && (
                <View style={st.authAlertRed}>
                  <Ionicons name="alert-circle" size={18} color={T.red} />
                  <Text style={st.authAlertRedText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={sendCode}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => [
                  st.authPrimaryPill,
                  busy && { opacity: 0.55 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={st.authPrimaryPillText}>{busy ? 'PLEASE WAIT...' : 'SEND RESET CODE'}</Text>
              </Pressable>

              <View style={st.authBottomSwitch}>
                <Text style={st.authBottomMuted}>Remembered your password? </Text>
                <Pressable onPress={() => goMode('in')} hitSlop={8}>
                  <Text style={st.authBottomAction}>Sign In</Text>
                </Pressable>
              </View>
            </>
          )}

          {/* ----- forgot password: code + new password ----- */}
          {mode === 'reset' && (
            <>
              {!!info && (
                <View style={st.authAlertGreen}>
                  <Ionicons name="checkmark-circle" size={18} color={T.green} />
                  <Text style={st.authAlertGreenText}>{info}</Text>
                </View>
              )}

              <View style={st.authFieldGroup}>
                <Text style={st.authFieldLabel}>Verification Code</Text>
                <IconInput
                  icon="keypad-outline"
                  value={code}
                  onChangeText={setCode}
                  placeholder="Enter code from email"
                  label="Code from your email"
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>

              <View style={st.authFieldGroup}>
                <Text style={st.authFieldLabel}>New Password</Text>
                <PasswordField
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  label="New password"
                  onSubmitEditing={resetPassword}
                />
              </View>

              {!!error && (
                <View style={st.authAlertRed}>
                  <Ionicons name="alert-circle" size={18} color={T.red} />
                  <Text style={st.authAlertRedText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={resetPassword}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => [
                  st.authPrimaryPill,
                  busy && { opacity: 0.55 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={st.authPrimaryPillText}>
                  {busy ? 'PLEASE WAIT...' : 'SAVE NEW PASSWORD'}
                </Text>
              </Pressable>

              <View style={st.authBottomSwitch}>
                <Text style={st.authBottomMuted}>Didn't receive a code? </Text>
                <Pressable onPress={() => goMode('forgot')} hitSlop={8}>
                  <Text style={st.authBottomAction}>Resend Code</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}