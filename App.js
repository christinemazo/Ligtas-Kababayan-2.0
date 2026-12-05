import 'react-native-url-polyfill/auto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, Text, Vibration, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';

import { confirmRescued, getActiveReport, getStatus, submitReport, updateDetails } from './src/api';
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

const saveMine = (m) => AsyncStorage.setItem('lk_active', JSON.stringify(m)).catch(() => {});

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
    mineRef.current = { ...mineRef.current, ...patch };
    setMine(mineRef.current);
    saveMine(mineRef.current);
  }, []);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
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

  // Restore active SOS from local storage AND Supabase whenever userId signs in
  useEffect(() => {
    if (!userId) {
      setReady(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('lk_active');
        const saved = raw ? JSON.parse(raw) : null;

        if (saved?.clientId && saved.userId === userId && !saved.error && saved.status !== 'done') {
          if (saved.status === 'ack') {
            notifiedAckRef.current = saved.clientId;
          }
          mineRef.current = { ...saved, sending: false };
          if (!cancelled) setMine(mineRef.current);
        } else {
          // Clear any stale error ('SOS Not Sent') or foreign-user cache
          mineRef.current = null;
          if (!cancelled) setMine(null);
          AsyncStorage.removeItem('lk_active').catch(() => {});
        }

        // Sync with Supabase so signing back in restores any open ('new' or 'ack') SOS
        const remote = await getActiveReport(userId).catch(() => null);
        if (cancelled) return;

        if (remote) {
          if (remote.status === 'ack') {
            notifiedAckRef.current = remote.clientId;
          }
          mineRef.current = remote;
          setMine(remote);
          saveMine(remote);
        } else if (mineRef.current?.id) {
          mineRef.current = null;
          notifiedAckRef.current = null;
          setMine(null);
          AsyncStorage.removeItem('lk_active').catch(() => {});
        }
      } catch {
        // ignore storage errors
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
    // Check Supabase before opening SOS form in case an open report exists remotely
    const remote = await getActiveReport(user.id).catch(() => null);
    if (remote) {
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

  const handleSignOut = async () => {
    const m = mineRef.current;
    if (m && (m.sending || (!m.id && !m.error))) {
      toast('Your SOS is still waiting to send. Sign out after it is sent.');
      return;
    }
    await authSignOut().catch(() => {});
    mineRef.current = null;
    notifiedAckRef.current = null;
    setMine(null);
    AsyncStorage.removeItem('lk_active').catch(() => {});
    setScr('home');
    toast('Signed out');
  };

  const sendNow = async (level, currentLoc) => {
    if (!user) {
      setScr('home');
      return;
    }
    const previous = mineRef.current;
    const profile = JSON.parse((await AsyncStorage.getItem('lk_profile')) || '{}');
    const report = {
      clientId: Crypto.randomUUID(),
      level,
      lat: currentLoc.lat,
      lng: currentLoc.lng,
      name: profile.name || user?.user_metadata?.full_name || '',
      phone: profile.phone || '',
      head: '',
      vul: [],
      desc: currentLoc.label || '',
    };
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
      patchMine(report.clientId, { id: res.report_code, sending: false });
    } catch (e) {
      if (e.permanent) {
        if (failKind(e) === 'ongoing') {
          const existing =
            (previous && !previous.error ? previous : null) ||
            (await getActiveReport(user.id).catch(() => null));
          if (existing) {
            if (existing.status === 'ack') {
              notifiedAckRef.current = existing.clientId;
            }
            mineRef.current = existing;
            setMine(existing);
            saveMine(existing);
            toast('You already have an open request. Showing its status.');
          } else {
            // Clear failed draft and return home instead of leaving a stuck "SOS Not Sent" card
            mineRef.current = null;
            setMine(null);
            AsyncStorage.removeItem('lk_active').catch(() => {});
            setScr('home');
            toast('You already have an open SOS request on your account.');
          }
        } else {
          patchMine(report.clientId, { error: failKind(e), sending: false });
        }
      } else {
        await enqueue(report);
        patchMine(report.clientId, { sending: false });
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

  const handleRescued = async () => {
    if (!user || !mineRef.current) return;
    const m = mineRef.current;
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
      mineRef.current = null;
      notifiedAckRef.current = null;
      setMine(null);
      await AsyncStorage.removeItem('lk_active').catch(() => {});
      setScr('home');
      toast('Glad you are safe! Your SOS has been marked as Rescued.');
    } catch (e) {
      toast(`Could not confirm rescue: ${e?.message || 'Check your signal'}`);
    }
  };

  useEffect(() => {
    if (!ready || !userId) return;
    return startAutoFlush(
      (report, res) => {
        patchMine(report.clientId, { id: res.report_code });
        toast('Signal is back. Your SOS was sent.');
      },
      (report, e) => patchMine(report.clientId, { error: failKind(e) })
    );
  }, [ready, userId, patchMine, toast]);

  useEffect(() => NetInfo.addEventListener((state) => setOffline(state.isConnected === false)), []);

  useEffect(() => {
    if (!user || !mine?.id || mine?.status === 'done') return;
    const id = mine.clientId;
    const checkStatus = async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const status = await getStatus(id);
        if (!status) return;
        const prevStatus = mineRef.current?.status;
        if (status === 'done') {
          mineRef.current = null;
          notifiedAckRef.current = null;
          setMine(null);
          AsyncStorage.removeItem('lk_active').catch(() => {});
          toast('Your SOS has been marked as Rescued.');
          return;
        }
        patchMine(id, { status });
        if (status === 'ack' && prevStatus !== 'ack') {
          notifyRescuerOnTheWay(id);
        }
      } catch {
        // offline
      }
    };

    checkStatus();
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
              <Account initialMode="welcome" onDone={() => setScr('home')} />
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