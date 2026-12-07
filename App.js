import 'react-native-url-polyfill/auto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, Text, Vibration, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';

import {
  confirmRescued,
  deleteMyAccount,
  getActiveReport,
  getStatus,
  submitReport,
  updateDetails,
} from './src/api';
import { enqueue, startAutoFlush, updateQueued } from './src/queue';
import { STRINGS, failKind } from './src/constants';
import { sb } from './src/supabase';
import { signOut as authSignOut } from './src/auth';
import { ExecutiveModal, LanguageProvider, Note, ThemeProvider, s } from './src/ui';
import MapPicker from './src/MapPicker';
import Home from './src/screens/Home';
import Sos from './src/screens/Sos';
import Sent from './src/screens/Sent';
import Shelters from './src/screens/Shelters';
import Account from './src/screens/Account';

const OPEN_HOURS = 3;
const isOpen = (m) =>
  !!m && !m.error && m.status !== 'done' && Date.now() - (m.createdAt || 0) < OPEN_HOURS * 3600 * 1000;

const activeKey = (uid) => `lk_active_${uid}`;
const saveMine = (m) => {
  if (!m?.userId) return Promise.resolve();
  return AsyncStorage.setItem(activeKey(m.userId), JSON.stringify(m)).catch(() => {});
};
const clearMineStorage = (uid) => {
  if (!uid) return Promise.resolve();
  return AsyncStorage.removeItem(activeKey(uid)).catch(() => {});
};

export default function App() {
  const [dark, setDark] = useState(false);
  const [lang, setLangState] = useState('en');
  const [ackModalOpen, setAckModalOpen] = useState(false);
  const [scr, setScr] = useState('home');
  const [loc, setLoc] = useState(null);
  const [pinnedManual, setPinnedManual] = useState(false);
  const [mine, setMine] = useState(null);
  const [offline, setOffline] = useState(false);
  const [msg, setMsg] = useState('');
  const mineRef = useRef(null);
  const notifiedAckRef = useRef(null);
  // Only allow 'ack' for a given clientId once 'new' has been observed for that clientId
  const confirmedNewRef = useRef(new Set());
  // Auto-open live status once per login session when an open SOS is restored
  const restoredForUserRef = useRef(null);
  const toastTimer = useRef(null);
  const sendingRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    AsyncStorage.multiGet(['lk_theme', 'lk_lang'])
      .then((entries) => {
        const map = Object.fromEntries(entries);
        if (map.lk_theme === 'dark') setDark(true);
        if (map.lk_lang && STRINGS[map.lk_lang]) setLangState(map.lk_lang);
      })
      .catch(() => {});
  }, []);

  const toggleDark = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem('lk_theme', next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  }, []);

  const setLang = useCallback((nextLang) => {
    if (!STRINGS[nextLang]) return;
    setLangState(nextLang);
    AsyncStorage.setItem('lk_lang', nextLang).catch(() => {});
  }, []);

  const t = STRINGS[lang] || STRINGS.en;

  const toast = useCallback((text) => {
    setMsg(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setMsg(''), 4000);
  }, []);

  const notifyRescuerOnTheWay = useCallback(
    (clientId) => {
      if (!clientId || notifiedAckRef.current === clientId) return;
      notifiedAckRef.current = clientId;
      Vibration.vibrate([0, 300, 150, 300]);
      toast(t.rescuerBannerTitle);
      setAckModalOpen(true);
    },
    [toast, t.rescuerBannerTitle]
  );

  const patchMine = useCallback((clientId, patch) => {
    if (mineRef.current?.clientId !== clientId) return;
    const nextPatch = { ...patch };
    // Never let a report jump straight to 'ack' before 'new' has been seen for this clientId
    if (nextPatch.status === 'ack' && !confirmedNewRef.current.has(clientId)) {
      nextPatch.status = 'new';
    }
    mineRef.current = { ...mineRef.current, ...nextPatch };
    setMine(mineRef.current);
    saveMine(mineRef.current);
  }, []);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      if (!nextUser) {
        restoredForUserRef.current = null;
      }
      setUser(nextUser);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    sb.auth.startAutoRefresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sb.auth.startAutoRefresh();
      else sb.auth.stopAutoRefresh();
    });
    return () => sub.remove();
  }, []);

  // Restore this user's open SOS on startup or re-login and open Live Status once per session
  useEffect(() => {
    if (!userId) {
      setReady(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(activeKey(userId));
        const saved = raw ? JSON.parse(raw) : null;
        let knownClientId = null;

        if (saved?.clientId && !saved.error && saved.status !== 'done') {
          knownClientId = saved.clientId;
          confirmedNewRef.current.add(saved.clientId);
          if (saved.status === 'ack') {
            notifiedAckRef.current = saved.clientId;
          }
          mineRef.current = { ...saved, userId, sending: false };
          if (!cancelled) {
            setMine(mineRef.current);
            if (restoredForUserRef.current !== userId) {
              restoredForUserRef.current = userId;
              setScr('sent');
            }
          }
        } else {
          mineRef.current = null;
          if (!cancelled) setMine(null);
          clearMineStorage(userId);
        }

        const remote = await getActiveReport(userId, knownClientId).catch(() => null);
        if (cancelled) return;

        if (remote) {
          confirmedNewRef.current.add(remote.clientId);
          if (remote.status === 'ack') {
            notifiedAckRef.current = remote.clientId;
          }
          mineRef.current = remote;
          setMine(remote);
          saveMine(remote);
          if (restoredForUserRef.current !== userId) {
            restoredForUserRef.current = userId;
            setScr('sent');
          }
        } else if (mineRef.current?.id) {
          mineRef.current = null;
          notifiedAckRef.current = null;
          setMine(null);
          clearMineStorage(userId);
          setScr('home');
        }
      } catch {
        // ignore unreadable storage
      }
      if (!cancelled) setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleMapPick = useCallback((c) => {
    setPinnedManual(true);
    setLoc({ lat: c.lat, lng: c.lng, src: 'pin' });
  }, []);

  const openSos = async () => {
    if (!user) {
      setScr('home');
      return;
    }
    if (isOpen(mineRef.current)) {
      toast('You already have an open request. Showing its status.');
      setScr('sent');
      return;
    }
    const remote = await getActiveReport(user.id).catch(() => null);
    if (remote) {
      confirmedNewRef.current.add(remote.clientId);
      if (remote.status === 'ack') {
        notifiedAckRef.current = remote.clientId;
      }
      mineRef.current = remote;
      setMine(remote);
      saveMine(remote);
      toast('You already have an open request. Showing its status.');
      setScr('sent');
      return;
    }
    setScr('sos');
  };

  const openStatus = () => {
    if (!user) {
      setScr('home');
      return;
    }
    setScr('sent');
  };

  const openShelters = () => {
    if (!user) {
      setScr('home');
      return;
    }
    setScr('shelters');
  };

  // Sign out clears in-memory state ONLY, keeping lk_active_${userId} so re-login restores Live Status
  const handleSignOut = async () => {
    const m = mineRef.current;
    if (m && (m.sending || (!m.id && !m.error))) {
      toast('Your SOS is still waiting to send. Sign out after it is sent.');
      return;
    }
    await authSignOut().catch(() => {});
    mineRef.current = null;
    notifiedAckRef.current = null;
    restoredForUserRef.current = null;
    setMine(null);
    setScr('home');
    toast('Signed out');
  };

  const sendNow = async (level, currentLoc) => {
    if (!user) {
      setScr('home');
      return;
    }
    const profile = JSON.parse((await AsyncStorage.getItem('lk_profile')) || '{}');
    const newClientId = Crypto.randomUUID();
    const report = {
      clientId: newClientId,
      level,
      lat: currentLoc.lat,
      lng: currentLoc.lng,
      name: profile.name || user?.user_metadata?.full_name || '',
      phone: profile.phone || '',
      head: '',
      vul: [],
      desc: currentLoc.label || '',
    };

    // Completely reset old SOS references for this fresh request
    notifiedAckRef.current = null;
    confirmedNewRef.current.delete(newClientId);
    await clearMineStorage(user.id);

    mineRef.current = {
      ...report,
      id: null,
      status: 'new',
      error: null,
      sending: true,
      createdAt: Date.now(),
      userId: user.id,
    };
    setMine(mineRef.current);
    saveMine(mineRef.current);
    setScr('sent');

    try {
      const res = await submitReport(report);
      confirmedNewRef.current.add(newClientId);
      patchMine(newClientId, {
        id: res?.report_code || res?.code || 'SENT',
        status: 'new',
        sending: false,
      });
    } catch (e) {
      if (e.permanent) {
        if (failKind(e) === 'ongoing') {
          const existing = await getActiveReport(user.id).catch(() => null);
          if (existing) {
            confirmedNewRef.current.add(existing.clientId);
            if (existing.status === 'ack') {
              notifiedAckRef.current = existing.clientId;
            }
            mineRef.current = existing;
            setMine(existing);
            saveMine(existing);
            toast('You already have an open request. Showing its status.');
          } else {
            patchMine(newClientId, { error: 'ongoing', sending: false });
            clearMineStorage(user.id);
          }
        } else {
          patchMine(newClientId, { error: failKind(e), sending: false });
          clearMineStorage(user.id);
        }
      } else {
        await enqueue(report);
        patchMine(newClientId, { sending: false });
      }
    }
  };

  const sendSOS = async (level, currentLoc) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    try {
      await sendNow(level, currentLoc);
    } finally {
      sendingRef.current = false;
    }
  };

  const saveDetails = async (d) => {
    if (!user || !mineRef.current) return;
    const m = mineRef.current;
    patchMine(m.clientId, d);
    await AsyncStorage.setItem('lk_profile', JSON.stringify({ name: d.name, phone: d.phone }));
    if (!m.id) {
      await updateQueued(m.clientId, { name: d.name, phone: d.phone, head: d.head, vul: d.vul, desc: d.desc });
      toast('Details saved. Sending with your SOS.');
      return;
    }
    try {
      await updateDetails(m.clientId, d);
      toast('Details sent');
    } catch {
      toast('Could not send. Try again.');
    }
  };

  const handleDeleteAccount = async () => {
    if (mineRef.current && !mineRef.current.error) {
      toast('Finish your open SOS first (tap "I have been rescued"), then delete your account.');
      return;
    }
    try {
      await deleteMyAccount();
    } catch (e) {
      toast(
        /request_ongoing/.test(e.message || '')
          ? 'You still have an open SOS. Finish it first.'
          : 'Could not delete the account. Check your internet and try again.'
      );
      return;
    }
    await AsyncStorage.multiRemove([activeKey(user.id), 'lk_profile', 'lk_queue', 'lk_loc']).catch(() => {});
    await authSignOut().catch(() => {});
    mineRef.current = null;
    notifiedAckRef.current = null;
    restoredForUserRef.current = null;
    setMine(null);
    setScr('home');
    toast('Your account was deleted.');
  };

  const handleRescued = async () => {
    if (!user || !mineRef.current) return;
    const m = mineRef.current;

    // Immediately clear active SOS state so it disappears right away
    mineRef.current = null;
    notifiedAckRef.current = null;
    confirmedNewRef.current.delete(m.clientId);
    setMine(null);
    setScr('home');
    await clearMineStorage(user.id);

    try {
      if (m.id) {
        await confirmRescued(m.clientId);
      } else {
        const rawQ = await AsyncStorage.getItem('lk_queue');
        if (rawQ) {
          const filtered = JSON.parse(rawQ).filter((item) => item.clientId !== m.clientId);
          await AsyncStorage.setItem('lk_queue', JSON.stringify(filtered));
        }
      }
      toast('Glad you are safe! Your SOS has been marked as Rescued.');
    } catch {
      toast('Marked as Rescued on your device. You can request a new SOS anytime.');
    }
  };

  useEffect(() => {
    if (!ready || !userId) return;
    return startAutoFlush(
      (report, res) => {
        confirmedNewRef.current.add(report.clientId);
        patchMine(report.clientId, { id: res.report_code, status: 'new' });
        toast('Signal is back. Your SOS was sent.');
      },
      (report, e) => patchMine(report.clientId, { error: failKind(e) })
    );
  }, [ready, userId, patchMine, toast]);

  useEffect(() => NetInfo.addEventListener((state) => setOffline(state.isConnected === false)), []);

  // Poll status strictly for the active report's clientId
  useEffect(() => {
    if (!user || !mine?.id || mine?.status === 'done') return;
    const id = mine.clientId;
    const checkStatus = async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const status = await getStatus(id);
        if (!status || mineRef.current?.clientId !== id) return;
        const prevStatus = mineRef.current?.status;

        if (status === 'done') {
          mineRef.current = null;
          notifiedAckRef.current = null;
          confirmedNewRef.current.delete(id);
          setMine(null);
          clearMineStorage(user.id);
          setScr('home');
          toast('Your SOS has been marked as Rescued.');
          return;
        }

        if (status === 'new') {
          confirmedNewRef.current.add(id);
          if (prevStatus !== 'new') patchMine(id, { status: 'new' });
          return;
        }

        // Only transition to 'ack' after 'new' has been confirmed for this exact clientId
        if (status === 'ack' && prevStatus === 'new' && confirmedNewRef.current.has(id)) {
          patchMine(id, { status: 'ack' });
          notifyRescuerOnTheWay(id);
        }
      } catch {
        // offline
      }
    };

    const timer = setInterval(checkStatus, 5000);
    return () => clearInterval(timer);
  }, [user, mine?.id, mine?.clientId, mine?.status, patchMine, notifyRescuerOnTheWay, toast]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (scr === 'home') return false;
      setScr('home');
      return true;
    });
    return () => sub.remove();
  }, [scr]);

  if (!authReady) return null;

  return (
    <ThemeProvider dark={dark} toggleDark={toggleDark}>
      <LanguageProvider lang={lang} setLang={setLang}>
        <SafeAreaProvider>
          {!user ? (
            <SafeAreaView style={[s.root, { backgroundColor: '#102A43' }]}>
              <StatusBar style="light" />
              <Account initialMode="welcome" onDone={() => {}} />
              {msg ? (
                <View style={s.toast}>
                  <Text style={s.toastText}>{msg}</Text>
                </View>
              ) : null}
            </SafeAreaView>
          ) : (
            <SafeAreaView style={[s.root, { backgroundColor: 'transparent' }]}>
              <StatusBar style={dark ? 'light' : 'dark'} />
              <View style={StyleSheet.absoluteFill}>
                <MapPicker loc={loc} onPick={handleMapPick} />
              </View>

              {offline && (
                <View style={[s.bannerWrap, { backgroundColor: 'transparent', zIndex: 20 }]}>
                  <Note>No internet. You can still send SOS. It is saved on your phone and sent when signal returns.</Note>
                </View>
              )}

              {scr === 'home' && (
                <Home
                  mine={mine?.userId === user.id ? mine : null}
                  user={user}
                  onSignOut={handleSignOut}
                  onDeleteAccount={handleDeleteAccount}
                  loc={loc}
                  setLoc={setLoc}
                  pinnedManual={pinnedManual}
                  setPinnedManual={setPinnedManual}
                  onSos={openSos}
                  onShelters={openShelters}
                  onStatus={openStatus}
                  onRescued={handleRescued}
                />
              )}
              {scr === 'sos' && (
                <Sos
                  loc={loc}
                  onBack={() => setScr('home')}
                  onSend={sendSOS}
                />
              )}
              {scr === 'sent' && mine && (
                <Sent
                  key={mine.clientId}
                  mine={mine}
                  onSave={saveDetails}
                  onRescued={handleRescued}
                  onTryAgain={() => setScr('sos')}
                  onHome={() => setScr('home')}
                />
              )}
              {scr === 'shelters' && <Shelters onBack={() => setScr('home')} />}

              <ExecutiveModal
                visible={ackModalOpen}
                onClose={() => setAckModalOpen(false)}
                icon="navigate"
                tone="ok"
                badge="DISPATCH CONFIRMED"
                title={t.rescuerOnTheWay}
                subtitle={t.rescuerBannerBody}
                actions={[
                  {
                    label: 'OK',
                    kind: 'ok',
                    onPress: () => setAckModalOpen(false),
                  },
                ]}
              />

              {msg ? (
                <View style={s.toast}>
                  <Text style={s.toastText}>{msg}</Text>
                </View>
              ) : null}
            </SafeAreaView>
          )}
        </SafeAreaProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}