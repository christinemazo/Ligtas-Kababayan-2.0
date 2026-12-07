// PrivacyNotice.js: Data Privacy Act (RA 10173) notice, shown at sign-up, on first launch
// after an update, and from the account menu. Put this file in src/ (next to ui.js).
//
// IMPORTANT before the defense:
//  1. Fill in the contact line (DPO / City DRRMO) in both languages.
//  2. Make sure the retention period here (12 months) matches privacy.sql.
//  3. Have a native speaker check Waray and Cebuano, then add them as `war` and `ceb`.
import { ScrollView, Text, View } from 'react-native';
import { ExecutiveModal, useLang, useTheme } from './ui';

// Change this value whenever the text changes, so users see the new notice once.
export const PRIVACY_VERSION = '2026-12-01';

export const PRIVACY = {
  en: {
    badge: 'DATA PRIVACY ACT (RA 10173)',
    title: 'Privacy Notice',
    subtitle: 'How Ligtas Kababayan uses your information',
    close: 'I understand',
    consent: 'I have read and agree to the Privacy Notice.',
    readNotice: 'Read notice',
    mustAgree: 'Please read and accept the Privacy Notice to create an account.',
    sosNote:
      'Sending SOS shares your location and contact details with your barangay responders and the city DRRMO.',
    sensitiveNote: 'Optional. Shared only with responders so they can prepare the right help.',
    privacyMenu: 'Privacy Notice',
    deleteMenu: 'Delete my account',
    deleteTitle: 'Delete your account?',
    deleteBody:
      'Your account and the personal details on your reports (name, phone, notes) will be removed. This cannot be undone.',
    deleteConfirm: 'Yes, delete',
    cancel: 'Cancel',
    sections: [
      [
        'What we collect',
        'Your name and email. Your GPS or pinned location, flood level, number of people with you, and extra-assistance tags (for example Senior, PWD, Pregnant, Injured). Phone number and notes are optional.',
      ],
      [
        'Why we collect it',
        'Only to send your rescue request to the responders of your barangay and the city, and to show you the status of your request. We do not sell your data or use it for advertising.',
      ],
      [
        'Legal basis',
        'In an emergency, we process your data to protect your life and health. Name, phone, tags and notes are optional, but they help responders reach you faster.',
      ],
      [
        'Your location',
        'Your GPS location is used on your phone for the map. It is sent to us only when you press SEND SOS.',
      ],
      [
        'Who can see it',
        'Only the admins of the barangay where your location falls, and the City DRRMO. Other citizens cannot see your report.',
      ],
      [
        'How long we keep it',
        'Reports are kept for 12 months. After that, names, phone numbers, notes and exact locations are removed and only anonymous statistics remain.',
      ],
      [
        'Your rights',
        'You can correct your details in the app and delete your account from the profile menu. Deleting removes your account and the personal details on your reports.',
      ],
      ['Contact', 'City DRRMO / Data Protection Officer: [ADD NAME, EMAIL OR PHONE HERE]'],
    ],
  },
  tl: {
    badge: 'DATA PRIVACY ACT (RA 10173)',
    title: 'Paunawa sa Privacy',
    subtitle: 'Paano ginagamit ng Ligtas Kababayan ang iyong impormasyon',
    close: 'Naiintindihan ko',
    consent: 'Nabasa ko at sumasang-ayon ako sa Paunawa sa Privacy.',
    readNotice: 'Basahin',
    mustAgree: 'Basahin at tanggapin ang Paunawa sa Privacy para makagawa ng account.',
    sosNote:
      'Sa pagpapadala ng SOS, ibabahagi ang iyong lokasyon at contact details sa mga responder ng iyong barangay at sa City DRRMO.',
    sensitiveNote: 'Opsyonal. Ibinabahagi lamang sa mga responder para makapaghanda ng tamang tulong.',
    privacyMenu: 'Paunawa sa Privacy',
    deleteMenu: 'I-delete ang aking account',
    deleteTitle: 'I-delete ang iyong account?',
    deleteBody:
      'Tatanggalin ang iyong account at ang personal na detalye sa iyong mga report (pangalan, telepono, tala). Hindi na ito maibabalik.',
    deleteConfirm: 'Oo, i-delete',
    cancel: 'Kanselahin',
    sections: [
      [
        'Ano ang kinokolekta namin',
        'Ang iyong pangalan at email. Ang iyong GPS o itinakdang lokasyon, taas ng baha, bilang ng kasama mo, at mga tag ng karagdagang tulong (hal. Senior, PWD, Buntis, Sugatan). Opsyonal ang numero ng telepono at mga tala.',
      ],
      [
        'Bakit namin ito kinokolekta',
        'Para lamang maipadala ang iyong rescue request sa mga responder ng iyong barangay at ng lungsod, at maipakita ang status ng iyong request. Hindi namin ibinebenta ang iyong data at hindi ginagamit sa patalastas.',
      ],
      [
        'Legal na batayan',
        'Sa oras ng emergency, pinoproseso namin ang iyong data para protektahan ang iyong buhay at kalusugan. Opsyonal ang pangalan, telepono, tag at tala, ngunit nakatutulong ito para mas mabilis kang maabot ng mga responder.',
      ],
      [
        'Ang iyong lokasyon',
        'Ginagamit ang iyong GPS sa iyong telepono para sa mapa. Ipinapadala lamang ito sa amin kapag pinindot mo ang SEND SOS.',
      ],
      [
        'Sino ang makakakita',
        'Ang mga admin lamang ng barangay kung saan ka naroroon, at ang City DRRMO. Hindi makikita ng ibang mamamayan ang iyong report.',
      ],
      [
        'Gaano katagal itinatago',
        'Itinatago ang mga report sa loob ng 12 buwan. Pagkatapos nito, aalisin ang pangalan, numero ng telepono, tala at eksaktong lokasyon, at mananatili lamang ang anonymous na estadistika.',
      ],
      [
        'Ang iyong mga karapatan',
        'Maaari mong itama ang iyong detalye sa app at i-delete ang iyong account sa profile menu. Aalisin nito ang iyong account at ang personal na detalye sa iyong mga report.',
      ],
      ['Makipag-ugnayan', 'City DRRMO / Data Protection Officer: [ILAGAY ANG PANGALAN, EMAIL O TELEPONO]'],
    ],
  },
};

export const usePrivacy = () => {
  const { lang } = useLang();
  return PRIVACY[lang] || PRIVACY.en;
};

export function PrivacyNoticeModal({ visible, onClose }) {
  const { c } = useTheme();
  const pv = usePrivacy();

  return (
    <ExecutiveModal
      visible={visible}
      onClose={onClose}
      icon="shield-checkmark"
      tone="pri"
      badge={pv.badge}
      title={pv.title}
      subtitle={pv.subtitle}
      actions={[{ label: pv.close, kind: 'ok', onPress: onClose }]}
    >
      <ScrollView style={{ maxHeight: 320, marginTop: 14 }} showsVerticalScrollIndicator={false}>
        {pv.sections.map(([heading, body]) => (
          <View key={heading} style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: c.tx, marginBottom: 2 }}>{heading}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 18, color: c.mut }}>{body}</Text>
          </View>
        ))}
      </ScrollView>
    </ExecutiveModal>
  );
}
