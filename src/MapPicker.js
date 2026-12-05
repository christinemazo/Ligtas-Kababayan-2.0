// Map with a draggable pin, drawn with Leaflet inside a WebView (no API key needed).
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { C, s, useTheme } from './ui';

const HTML = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
<style>
  html,body,#m{height:100%;margin:0;background:#DCECF3;transition:background .25s}
  body.dark,body.dark #m{background:#090F1A}
  body.dark .leaflet-tile-pane{
    filter: invert(100%) hue-rotate(180deg) brightness(94%) contrast(92%) saturate(85%);
  }
  body.dark .leaflet-control-attribution{
    background:rgba(15,23,42,0.75);
    color:#94A3B8;
  }
  body.dark .leaflet-control-attribution a{
    color:#38BDF8;
  }
  .pin{background:${C.sos};border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 4px ${C.sosGlow}}
</style></head><body><div id="m"></div>
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
function send(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
if (typeof L === 'undefined') {
  send({ type: 'nomap' });
} else {
  var map = L.map('m', { zoomControl: false }).setView([12.0667, 124.6044], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© OpenStreetMap'
  }).addTo(map);

  function setTheme(dark) {
    document.body.className = dark ? 'dark' : '';
  }

  var marker = null, ring = null;
  function draw(l, pan) {
    var ll = [l.lat, l.lng];
    if (!marker) {
      marker = L.marker(ll, { draggable: true,
        icon: L.divIcon({ className: 'pin', iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(map);
      marker.on('dragend', function () {
        var p = marker.getLatLng(); send({ type: 'pick', lat: p.lat, lng: p.lng });
      });
      ring = L.circle(ll, { radius: 0, weight: 1.5, color: '#38BDF8', fillOpacity: 0.14 }).addTo(map);
    }
    marker.setLatLng(ll);
    ring.setLatLng(ll).setRadius(l.acc || 0);
    if (pan) map.setView(ll, Math.max(map.getZoom(), 16));
  }
  map.on('click', function (e) { send({ type: 'pick', lat: e.latlng.lat, lng: e.latlng.lng }); });
  function onMsg(ev) {
    try {
      var m = JSON.parse(ev.data);
      if (m.type === 'loc') draw(m, m.pan);
      else if (m.type === 'theme') setTheme(!!m.dark);
    } catch (e) {}
  }
  document.addEventListener('message', onMsg);
  window.addEventListener('message', onMsg);
  send({ type: 'ready' });
}
</script></body></html>`;

export default function MapPicker({ loc, onPick }) {
  const { dark, c } = useTheme();
  const web = useRef(null);
  const [ready, setReady] = useState(false);
  const [nomap, setNomap] = useState(false);

  useEffect(() => {
    if (ready && loc) {
      web.current?.postMessage(
        JSON.stringify({ type: 'loc', ...loc, pan: loc.src !== 'pin' || !!loc.pan })
      );
    }
  }, [loc, ready]);

  useEffect(() => {
    if (ready) {
      web.current?.postMessage(JSON.stringify({ type: 'theme', dark }));
    }
  }, [dark, ready]);

  const onMessage = (e) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.type === 'ready') setReady(true);
      else if (m.type === 'nomap') setNomap(true);
      else if (m.type === 'pick') onPick({ lat: m.lat, lng: m.lng });
    } catch {
      // ignore malformed messages
    }
  };

  return (
    <View style={[s.mapRoot, { backgroundColor: c.mapBg }]}>
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: 'https://ligtas-kababayan.app' }}
        javaScriptEnabled
        domStorageEnabled
        onMessage={onMessage}
        style={s.mapRoot}
      />
      {nomap && (
        <View style={[s.mapOverlay, { backgroundColor: c.mapBg }]}>
          <Text style={[s.mapOverlayText, { color: c.tx }]}>
            Map needs internet. Your GPS location is still used, and you can still send SOS.
          </Text>
        </View>
      )}
    </View>
  );
}