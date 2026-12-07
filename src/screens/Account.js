import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { sendResetCode, setNewPassword, signIn, signUp, verifyResetCode } from '../auth';
import { LANGUAGES } from '../constants';
import { useLang } from '../ui';
import { PrivacyNoticeModal, PRIVACY_VERSION, usePrivacy } from '../PrivacyNotice';
import { T, st } from './Styles';

const APP_LOGO = require('../../assets/AppIcon2.png');

const PRIVACY_BY_LANG = {
  en: {
    title: 'Privacy Notice',
    signUpPrefix: 'By creating an account, you agree to our ',
    signUpSuffix: '.',
    mustAgree: 'Please read and agree to the Privacy Notice before creating an account.',
  },
  war: {
    title: 'Paisabwag ha Pribasiya',
    signUpPrefix: 'Pinaagi han paghimo hin account, nauyon ka ha amon ',
    signUpSuffix: '.',
    mustAgree: 'Basaha ngan uyuni anay an Paisabwag ha Pribasiya antes maghimo hin account.',
  },
  tl: {
    title: 'Abiso sa Privacy',
    signUpPrefix: 'Sa paggawa ng account, sumasang-ayon ka sa aming ',
    signUpSuffix: '.',
    mustAgree: 'Pakibasa at sang-ayunan muna ang Abiso sa Privacy bago gumawa ng account.',
  },
  ceb: {
    title: 'Pahibalo sa Privacy',
    signUpPrefix: 'Pinaagi sa paghimo og account, mouyon ka sa among ',
    signUpSuffix: '.',
    mustAgree: 'Palihog basaha ug uyoni una ang Pahibalo sa Privacy sa dili pa mohimo og account.',
  },
};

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
  const { lang, setLang, t } = useLang();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const pv = usePrivacy();

  const pvLang = PRIVACY_BY_LANG[lang] || PRIVACY_BY_LANG.en;
  const privacyTitle = t.privacyNotice || pvLang.title || pv?.title || 'Privacy Notice';
  const privacyPrefix = t.agreePrivacyPrefix ?? pvLang.signUpPrefix ?? pv?.signUpCaption ?? 'By creating an account, you agree to our ';
  const privacySuffix = t.agreePrivacySuffix ?? pvLang.signUpSuffix ?? '.';
  const mustAgreeMsg = t.mustAgreePrivacy || pvLang.mustAgree || pv?.mustAgree || 'Please read and agree to the Privacy Notice before creating an account.';

  const creating = mode === 'up';
  const validEmail = (m) => /^\S+@\S+\.\S+$/.test(m);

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
    setAgreed(false);
  };

  const submit = async () => {
    const mail = email.trim();
    if (creating && !name.trim()) return setError('Enter your full name.');
    if (!validEmail(mail)) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('The password needs at least 6 characters.');
    if (creating && password !== confirmPass) return setError('Passwords do not match.');
    if (creating && !agreed) return setError(mustAgreeMsg);

    setError('');
    setBusy(true);
    try {
      if (creating) await signUp(mail, password, name.trim(), PRIVACY_VERSION);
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

  if (mode === 'welcome') {
    return (
      <View style={st.authWelcomeRoot}>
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
            <Text style={st.authStatusPillText}>{t.appTagline}</Text>
          </View>
        </View>

        <View style={st.authWelcomeCenter}>
          <Text style={st.authWelcomeTitle}>{t.welcomeTitle}</Text>
          <Text style={st.authWelcomeSub}>{t.welcomeSub}</Text>

          <View
            style={{
              flexDirection: 'row',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 999,
              padding: 4,
              marginBottom: 22,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.14)',
            }}
          >
            {LANGUAGES.map((item) => {
              const active = lang === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => setLang(item.code)}
                  style={{
                    paddingVertical: 7,
                    paddingHorizontal: 13,
                    borderRadius: 999,
                    backgroundColor: active ? T.white : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: active ? T.navy : T.headerText,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => goMode('in')}
            accessibilityRole="button"
            style={({ pressed }) => [st.authPillSolidWhite, pressed && { opacity: 0.9 }]}
          >
            <Text style={st.authPillSolidWhiteText}>{t.signIn}</Text>
            <Ionicons name="arrow-forward" size={18} color={T.navy} />
          </Pressable>

          <Pressable
            onPress={() => goMode('up')}
            accessibilityRole="button"
            style={({ pressed }) => [st.authPillOutline, pressed && { opacity: 0.8 }]}
          >
            <Text style={st.authPillOutlineText}>{t.createAccount}</Text>
          </Pressable>
        </View>

        <View style={st.authWelcomeFoot}>
          <Ionicons name="lock-closed" size={13} color={T.headerText} style={{ opacity: 0.7 }} />
          <Text style={st.authWelcomeFootText}>{t.verifiedPortal}</Text>
        </View>
      </View>
    );
  }

  const hero = HERO_CONTENT[mode] || HERO_CONTENT.in;

  return (
    <KeyboardAvoidingView
      style={st.authSplitRoot}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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

      <View style={st.authSheet}>
        <ScrollView
          contentContainerStyle={st.authSheetScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {(mode === 'in' || mode === 'up') && (
            <View style={st.authTabBar}>
              <Pressable
                onPress={() => goMode('in')}
                style={[st.authTabItem, mode === 'in' && st.authTabItemOn]}
              >
                <Text style={[st.authTabText, mode === 'in' && st.authTabTextOn]}>{t.signInTitle}</Text>
              </Pressable>
              <Pressable
                onPress={() => goMode('up')}
                style={[st.authTabItem, mode === 'up' && st.authTabItemOn]}
              >
                <Text style={[st.authTabText, mode === 'up' && st.authTabTextOn]}>{t.createAccountTitle}</Text>
              </Pressable>
            </View>
          )}

          {(mode === 'in' || mode === 'up') && (
            <>
              {creating && (
                <View style={st.authFieldGroup}>
                  <Text style={st.authFieldLabel}>{t.fullName}</Text>
                  <IconInput
                    icon="person-outline"
                    value={name}
                    onChangeText={setName}
                    placeholder="Juan Dela Cruz"
                    label={t.fullName}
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
                <Text style={st.authFieldLabel}>{t.emailAddress}</Text>
                <IconInput
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="citizen@email.com"
                  label={t.emailAddress}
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
                  <Text style={st.authFieldLabel}>{t.password}</Text>
                  {!creating && (
                    <Pressable onPress={() => goMode('forgot')} hitSlop={8} accessibilityRole="button">
                      <Text style={st.forgotLinkText}>{t.forgotPassword}</Text>
                    </Pressable>
                  )}
                </View>
                <PasswordField
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  label={t.password}
                  onSubmitEditing={creating ? undefined : submit}
                />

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
                  <Text style={st.authFieldLabel}>{t.confirmPassword}</Text>
                  <PasswordField
                    value={confirmPass}
                    onChangeText={setConfirmPass}
                    placeholder="Re-enter your password"
                    label={t.confirmPassword}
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
                  pressed && !busy && { opacity: 0.9 },
                ]}
              >
                <Text style={st.authPrimaryPillText}>
                  {busy
                    ? t.pleaseWait
                    : creating
                      ? t.createAccount
                      : t.signIn}
                </Text>
                {!busy && (
                  <View style={st.authPillArrowCircle}>
                    <Ionicons name="arrow-forward" size={16} color={T.navy} />
                  </View>
                )}
              </Pressable>

              {creating && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 12,
                    paddingHorizontal: 14,
                  }}
                >
                  <Pressable
                    onPress={() => setAgreed((v) => !v)}
                    hitSlop={8}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: agreed }}
                  >
                    <Ionicons
                      name={agreed ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={agreed ? T.green : T.muted}
                    />
                  </Pressable>
                  <Text
                    style={{
                      flex: 1,
                      marginLeft: 8,
                      fontSize: 12,
                      lineHeight: 18,
                      color: T.muted,
                      textAlign: 'center',
                    }}
                  >
                    {privacyPrefix}
                    <Text
                      onPress={() => setPrivacyOpen(true)}
                      style={{ fontWeight: '700', color: T.navy }}
                    >
                      {privacyTitle}
                    </Text>
                    {privacySuffix}
                  </Text>
                </View>
              )}

              <View style={st.authBottomSwitch}>
                <Text style={st.authBottomMuted}>
                  {creating ? 'Already have an account? ' : "Don't have an account? "}
                </Text>
                <Pressable onPress={() => goMode(creating ? 'in' : 'up')} hitSlop={8}>
                  <Text style={st.authBottomAction}>{creating ? t.signInTitle : t.createAccountTitle}</Text>
                </Pressable>
              </View>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <Text style={st.small}>
                Enter your registered email address and we will send a verification code to reset your password.
              </Text>

              <View style={[st.authFieldGroup, { marginTop: 20 }]}>
                <Text style={st.authFieldLabel}>{t.emailAddress}</Text>
                <IconInput
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="citizen@email.com"
                  label={t.emailAddress}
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
                <Text style={st.authPrimaryPillText}>{busy ? t.pleaseWait : 'SEND RESET CODE'}</Text>
              </Pressable>

              <View style={st.authBottomSwitch}>
                <Text style={st.authBottomMuted}>Remembered your password? </Text>
                <Pressable onPress={() => goMode('in')} hitSlop={8}>
                  <Text style={st.authBottomAction}>{t.signInTitle}</Text>
                </Pressable>
              </View>
            </>
          )}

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
                  {busy ? t.pleaseWait : 'SAVE NEW PASSWORD'}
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
      <PrivacyNoticeModal visible={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </KeyboardAvoidingView>
  );
}
