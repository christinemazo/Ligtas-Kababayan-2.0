// constants.js: fixed lists and small helpers shared by the screens.

export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'war', label: 'Waray', short: 'WAR' },
  { code: 'tl', label: 'Tagalog', short: 'TL' },
  { code: 'ceb', label: 'Cebuano', short: 'CEB' },
];

export const STRINGS = {
  en: {
    // Welcome & Auth
    appTagline: 'FLOOD RESCUE & SHELTER RESPONSE',
    welcomeTitle: 'Stay Ready. Stay Safe.',
    welcomeSub:
      'Sign in once to send GPS flood rescue requests, track response status, and locate open evacuation shelters.',
    signIn: 'SIGN IN',
    signInTitle: 'Sign In',
    createAccount: 'CREATE AN ACCOUNT',
    createAccountTitle: 'Create Account',
    verifiedPortal: 'Verified Citizen Emergency Portal',
    selectLanguage: 'Language',
    fullName: 'Full Name',
    emailAddress: 'Email Address',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    forgotPassword: 'Forgot password?',
    pleaseWait: 'PLEASE WAIT...',
    tryAgainIn: 'TRY AGAIN IN',
    privacyNotice: 'Privacy Notice',
    agreePrivacyPrefix: 'By creating an account, you agree to our ',
    agreePrivacySuffix: '.',
    mustAgreePrivacy: 'Please read and agree to the Privacy Notice before creating an account.',

    // Home
    searchPlaceholder: 'Search barangay, road, or landmark',
    evacShelters: 'Evacuation Shelters',
    recenterGps: 'Recenter GPS',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    liveSosStatus: 'Live SOS Status',
    requestSos: 'Request SOS',
    shelters: 'Shelters',
    safetyTip:
      'Avoid moving floodwater. Drag the red pin on the map to your exact rooftop or street before sending SOS.',
    locatingGps: 'Locating your GPS...',
    waitingCoords: 'Waiting for GPS coordinates...',
    swipeDownMap: 'Swipe down for full map',
    gpsOffWarn: 'GPS is off. Tap anywhere on the map to drop your rescue pin.',
    signOut: 'Sign Out',
    close: 'Close',
    appearanceMode: 'Appearance Mode',

    // SOS Screen
    howHighWater: 'How high is the floodwater?',
    selectSeverity: 'Select severity level below · Swipe down for full map',
    reqEmergencyRescue: 'Request Emergency Rescue',
    sendSosNow: 'SEND SOS NOW',
    chooseWaterLevel: 'CHOOSE WATER LEVEL ABOVE',
    selectLocFirst: 'SELECT LOCATION ON MAP FIRST',

    // Sent / Active Status Screen
    activeRescueStatus: 'Active Rescue Status',
    tapArrowReturn: 'Tap arrow to return to main map controls',
    sosSubmitted: 'SOS Request Submitted',
    rescuerOnTheWay: 'Rescuer On The Way',
    rescuerBannerTitle: 'Rescuer is on the way!',
    rescuerBannerBody:
      'Dispatchers have acknowledged your SOS. Stay visible and keep your phone nearby.',
    iHaveBeenRescued: 'I Have Been Rescued',
    waitingAdminReceive: 'Waiting for Admin to Receive SOS',
    confirmRescueHint:
      'You can confirm rescue once dispatchers mark your SOS as received.',
    responseProgress: 'Response Progress',
    emergencyDetailsOpt: 'Emergency Details (Optional)',
    emergencyDetailsSub:
      'Add details to help responders locate and assist you faster.',
    peopleWithYou: 'People with you',
    peoplePlaceholder: 'Enter number of people (e.g., 4)',
    extraAssistance: 'Anyone needing extra assistance?',
    contactNumber: 'Contact number',
    landmarkLabel: 'Nearby landmark or instructions',
    landmarkPlaceholder: 'Describe a nearby landmark or other useful details',
    saveDetails: 'Save Emergency Details',
    savingDetails: 'Saving details...',
    confirmRescueTitle: 'Confirm Rescue?',
    confirmRescueBody:
      'Are you sure you have been rescued and are now in a safe location? This will close your active SOS request.',
    yesIAmSafe: 'Yes, I Am Safe',
    cancel: 'Cancel',

    // Shelters Screen
    liveCenterCap: 'Live safe center capacity · Drag down for map',
    filterShelters: 'Filter shelters or barangay...',
    loadingCenters: 'Loading evacuation centers...',
    noSheltersMatch: 'No evacuation shelters match your search.',
    occupied: 'Occupied',
    full: 'FULL',
    left: 'LEFT',
    fullPct: 'full',
  },

  war: {
    appTagline: 'PAGSALBAR HAN BAHA UG EVACUATION CENTER',
    welcomeTitle: 'Mag-andam. Maglikay.',
    welcomeSub:
      'Pag-sign in makausa para makapadara hin GPS rescue request, makita an kahimtang han bulig, ug makabiling hin abri nga evacuation shelter.',
    signIn: 'MAG-SIGN IN',
    signInTitle: 'Sign In',
    createAccount: 'PAGHIMO HIN ACCOUNT',
    createAccountTitle: 'Paghimo hin Account',
    verifiedPortal: 'Opisyal nga Portal para han Molupyo',
    selectLanguage: 'Pinulongan',
    fullName: 'Bug-os nga Ngaran',
    emailAddress: 'Email Address',
    password: 'Password',
    confirmPassword: 'Kumpirmaha an Password',
    forgotPassword: 'Nakalimot han password?',
    pleaseWait: 'ALAYON PAGHULAT...',
    tryAgainIn: 'SULAYI UTRO HA',
    privacyNotice: 'Paisabwag ha Pribasiya',
    agreePrivacyPrefix: 'Pinaagi han paghimo hin account, nauyon ka ha amon ',
    agreePrivacySuffix: '.',
    mustAgreePrivacy: 'Basaha ngan uyuni anay an Paisabwag ha Pribasiya antes maghimo hin account.',

    searchPlaceholder: 'Pamilnga an barangay, karsada, o lugar',
    evacShelters: 'Mga Evacuation Center',
    recenterGps: 'Ibalik ha GPS',
    darkMode: 'Madulom nga Tema',
    lightMode: 'Maliwanag nga Tema',
    liveSosStatus: 'Kahimtang han SOS',
    requestSos: 'Pagpangaro hin SOS',
    shelters: 'Mga Shelter',
    safetyTip:
      'Likayi an naagos nga baha. Ig-duso an pula nga pin ha mapa ngadto ha imo eksakto nga atop o karsada san-o magpadara hin SOS.',
    locatingGps: 'Ginpupurot an imo GPS...',
    waitingCoords: 'Naghuhulat han GPS coordinates...',
    swipeDownMap: 'Ig-swipe paubos para makita an mapa',
    gpsOffWarn: 'Nakapatay an GPS. Pindota an mapa para ibutang an imo pin.',
    signOut: 'Mag-Sign Out',
    close: 'Isara',
    appearanceMode: 'Hitsura han Screen',

    howHighWater: 'Ano na kahitaas an tubig-baha?',
    selectSeverity: 'Pilia an kahitaas han tubig ha ubos · Ig-swipe paubos para ha mapa',
    reqEmergencyRescue: 'Pagpangaro hin Emerhensya nga Bulig',
    sendSosNow: 'IPADARA AN SOS YANA',
    chooseWaterLevel: 'PILIA AN KAHITAAS HAN TUBIG',
    selectLocFirst: 'PILIA ANAY AN LUGAR HA MAPA',

    activeRescueStatus: 'Kahimtang han Pagsalbar',
    tapArrowReturn: 'Pindota an arrow para bumalik ha mapa',
    sosSubmitted: 'Naipadara na an SOS',
    rescuerOnTheWay: 'Tipakadto na an Rescuer',
    rescuerBannerTitle: 'Tipakadto na an mga rescuer!',
    rescuerBannerBody:
      'Nakarawat na han dispatchers an imo SOS. Magpabilin ha lugar nga makikita dayon ug andama an imo cellphone.',
    iHaveBeenRescued: 'Nasalbar na Ako',
    waitingAdminReceive: 'Naghuhulat nga Karawaton han Admin',
    confirmRescueHint:
      'Makakakumpirma ka la kon nakarawat na han dispatchers an imo SOS.',
    responseProgress: 'Dagan han Pagresponde',
    emergencyDetailsOpt: 'Mga Detalye han Emerhensya (Opsyonal)',
    emergencyDetailsSub:
      'Pagdugang hin detalye para mas madali ka mabilngan han mga rescuer.',
    peopleWithYou: 'Pira kamo nga kaupod',
    peoplePlaceholder: 'Isurat an kadamo han tawo (e.g., 4)',
    extraAssistance: 'May-ada ba nagkikinahanglan hin espesyal nga bulig?',
    contactNumber: 'Numero han telepono',
    landmarkLabel: 'Harani nga landmark o tugon',
    landmarkPlaceholder: 'Isurat an harani nga kilala nga lugar o tugon',
    saveDetails: 'I-save an mga Detalye',
    savingDetails: 'Ginsasave an detalye...',
    confirmRescueTitle: 'Kumpirmahon nga Nasalbar Na?',
    confirmRescueBody:
      'Sigurado ka ba nga nasalbar ka na ug aadto na ha talwas nga lugar? Magsasara ini han imo SOS request.',
    yesIAmSafe: 'Oo, Talwas na Ako',
    cancel: 'Kanselahon',

    liveCenterCap: 'Kadamo han sulod han evacuation center · Ig-swipe paubos',
    filterShelters: 'Pamilnga an shelter o barangay...',
    loadingCenters: 'Ginkukuha an listahan han mga shelter...',
    noSheltersMatch: 'Waray evacuation shelter nga tugma ha imo ginbiling.',
    occupied: 'Okupado',
    full: 'PUNO NA',
    left: 'NABIBILIN',
    fullPct: 'puno',
  },

  tl: {
    appTagline: 'PAGLILIGTAS SA BAHA AT EVACUATION SHELTER',
    welcomeTitle: 'Maging Handa. Maging Ligtas.',
    welcomeSub:
      'Mag-sign in nang isang beses upang magpadala ng GPS flood rescue request, subaybayan ang tulong, at maghanap ng bukas na evacuation shelter.',
    signIn: 'MAG-SIGN IN',
    signInTitle: 'Mag-Sign In',
    createAccount: 'GUMAWA NG ACCOUNT',
    createAccountTitle: 'Gumawa ng Account',
    verifiedPortal: 'Opisyal na Portal ng Mamamayan',
    selectLanguage: 'Wika',
    fullName: 'Buong Pangalan',
    emailAddress: 'Email Address',
    password: 'Password',
    confirmPassword: 'Kumpirmahin ang Password',
    forgotPassword: 'Nakalimutan ang password?',
    pleaseWait: 'MAGHINTAY SANDALI...',
    tryAgainIn: 'SUBUKAN MULI SA',
    privacyNotice: 'Abiso sa Privacy',
    agreePrivacyPrefix: 'Sa paggawa ng account, sumasang-ayon ka sa aming ',
    agreePrivacySuffix: '.',
    mustAgreePrivacy: 'Pakibasa at sang-ayunan muna ang Abiso sa Privacy bago gumawa ng account.',

    searchPlaceholder: 'Maghanap ng barangay, kalsada, o landmark',
    evacShelters: 'Mga Evacuation Shelter',
    recenterGps: 'Ibalik sa GPS',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    liveSosStatus: 'Status ng SOS',
    requestSos: 'Humiling ng SOS',
    shelters: 'Mga Shelter',
    safetyTip:
      'Iwasan ang rumaragasang baha. I-drag ang pulang pin sa mapa patungo sa iyong eksaktong bubong o kalsada bago magpadala ng SOS.',
    locatingGps: 'Hinahanap ang iyong GPS...',
    waitingCoords: 'Naghihintay ng GPS coordinates...',
    swipeDownMap: 'I-swipe pababa para sa buong mapa',
    gpsOffWarn: 'Naka-off ang GPS. Pindutin ang mapa upang ilagay ang iyong pin.',
    signOut: 'Mag-Sign Out',
    close: 'Isara',
    appearanceMode: 'Tema ng Screen',

    howHighWater: 'Gaano na kataas ang tubig-baha?',
    selectSeverity: 'Piliin ang antas ng tubig sa ibaba · I-swipe pababa para sa mapa',
    reqEmergencyRescue: 'Humiling ng Emergency Rescue',
    sendSosNow: 'IPADALA ANG SOS NGAYON',
    chooseWaterLevel: 'PILIIN ANG ANTAS NG TUBIG',
    selectLocFirst: 'PUMILI MUNA NG LOKASYON SA MAPA',

    activeRescueStatus: 'Aktibong Status ng Rescue',
    tapArrowReturn: 'Pindutin ang arrow upang bumalik sa mapa',
    sosSubmitted: 'Naipadala na ang SOS',
    rescuerOnTheWay: 'Papunta na ang Rescuer',
    rescuerBannerTitle: 'Papunta na ang mga rescuer!',
    rescuerBannerBody:
      'Natanggap na ng mga dispatcher ang iyong SOS. Manatiling madaling makita at panatilihing malapit ang iyong telepono.',
    iHaveBeenRescued: 'Nailigtas na Ako',
    waitingAdminReceive: 'Naghihintay na Matanggap ng Admin',
    confirmRescueHint:
      'Maaari mong kumpirmahin ang pagliligtas kapag natanggap na ng dispatchers ang iyong SOS.',
    responseProgress: 'Progreso ng Pagtugon',
    emergencyDetailsOpt: 'Mga Detalye ng Emergency (Opsyonal)',
    emergencyDetailsSub:
      'Magdagdag ng detalye upang mas mabilis kang matunton at matulungan.',
    peopleWithYou: 'Bilang ng kasama mo',
    peoplePlaceholder: 'Ilagay ang bilang ng tao (hal., 4)',
    extraAssistance: 'May nangangailangan ba ng espesyal na tulong?',
    contactNumber: 'Numero ng telepono',
    landmarkLabel: 'Malapit na landmark o tagubilin',
    landmarkPlaceholder: 'Ilarawan ang malapit na landmark o iba pang detalye',
    saveDetails: 'I-save ang mga Detalye',
    savingDetails: 'Sine-save ang detalye...',
    confirmRescueTitle: 'Kumpirmahin ang Pagliligtas?',
    confirmRescueBody:
      'Sigurado ka bang nailigtas ka na at nasa ligtas nang lugar? Isasara nito ang iyong aktibong SOS request.',
    yesIAmSafe: 'Oo, Ligtas na Ako',
    cancel: 'Kanselahin',

    liveCenterCap: 'Kasalukuyang kapasidad ng shelter · I-swipe pababa',
    filterShelters: 'Maghanap ng shelter o barangay...',
    loadingCenters: 'Nilo-load ang mga evacuation center...',
    noSheltersMatch: 'Walang evacuation shelter na tugma sa iyong hinahanap.',
    occupied: 'Okupado',
    full: 'PUNO NA',
    left: 'NATITIRA',
    fullPct: 'puno',
  },

  ceb: {
    appTagline: 'PAGLUWAS SA BAHA UG EVACUATION SHELTER',
    welcomeTitle: 'Pangandam. Pag-amping.',
    welcomeSub:
      'Pag-sign in kausa aron makapadala og GPS flood rescue request, masubay ang tabang, ug makakita og abli nga evacuation shelter.',
    signIn: 'MAG-SIGN IN',
    signInTitle: 'Sign In',
    createAccount: 'PAGHIMO OG ACCOUNT',
    createAccountTitle: 'Paghimo og Account',
    verifiedPortal: 'Opisyal nga Portal sa Lumulupyo',
    selectLanguage: 'Pinulongan',
    fullName: 'Tibuok Ngalan',
    emailAddress: 'Email Address',
    password: 'Password',
    confirmPassword: 'Kumpirmaha ang Password',
    forgotPassword: 'Nakalimot sa password?',
    pleaseWait: 'PALIHUG PAGHULAT...',
    tryAgainIn: 'SULAYI PAG-USAB SA',
    privacyNotice: 'Pahibalo sa Privacy',
    agreePrivacyPrefix: 'Pinaagi sa paghimo og account, mouyon ka sa among ',
    agreePrivacySuffix: '.',
    mustAgreePrivacy: 'Palihog basaha ug uyoni una ang Pahibalo sa Privacy sa dili pa mohimo og account.',

    searchPlaceholder: 'Pangitaa ang barangay, dalan, o landmark',
    evacShelters: 'Mga Evacuation Shelter',
    recenterGps: 'Ibalik sa GPS',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    liveSosStatus: 'Kahimtang sa SOS',
    requestSos: 'Pagpangayo og SOS',
    shelters: 'Mga Shelter',
    safetyTip:
      'Likayi ang nag-agos nga baha. I-drag ang pula nga pin sa mapa ngadto sa imong eksaktong atop o dalan sa dili pa magpadala og SOS.',
    locatingGps: 'Gipangita ang imong GPS...',
    waitingCoords: 'Naghulat sa GPS coordinates...',
    swipeDownMap: 'I-swipe paubos alang sa tibuok mapa',
    gpsOffWarn: 'Naka-off ang GPS. Pindota ang mapa aron ibutang ang imong pin.',
    signOut: 'Mag-Sign Out',
    close: 'Isira',
    appearanceMode: 'Tema sa Screen',

    howHighWater: 'Unsa na kataas ang tubig-baha?',
    selectSeverity: 'Pilia ang giladmon sa tubig sa ubos · I-swipe paubos para sa mapa',
    reqEmergencyRescue: 'Pagpangayo og Emergency Rescue',
    sendSosNow: 'IPADALA ANG SOS KARON',
    chooseWaterLevel: 'PILIA ANG GILADMON SA TUBIG',
    selectLocFirst: 'PAGPILI UNA OG LOKASYON SA MAPA',

    activeRescueStatus: 'Aktibong Kahimtang sa Rescue',
    tapArrowReturn: 'Pindota ang arrow aron mobalik sa mapa',
    sosSubmitted: 'Napadala na ang SOS',
    rescuerOnTheWay: 'Padulong na ang Rescuer',
    rescuerBannerTitle: 'Padulong na ang mga rescuer!',
    rescuerBannerBody:
      'Nadawat na sa mga dispatcher ang imong SOS. Pagpabilin sa dapit nga dali makit-an ug ibutang sa duol ang imong telepono.',
    iHaveBeenRescued: 'Naluwas na Ako',
    waitingAdminReceive: 'Naghulat nga Madawat sa Admin',
    confirmRescueHint:
      'Makakumpirma ka lang kon madawat na sa dispatchers ang imong SOS.',
    responseProgress: 'Dagan sa Pagtubag',
    emergencyDetailsOpt: 'Mga Detalye sa Emerhensya (Opsyonal)',
    emergencyDetailsSub:
      'Pagdugang og detalye aron mas dali ka matultolan ug matabangan.',
    peopleWithYou: 'Pila ka buok ang imong kauban',
    peoplePlaceholder: 'Isulat ang gidaghanon sa tawo (pananglitan, 4)',
    extraAssistance: 'Aduna bay nagkinahanglan og espesyal nga tabang?',
    contactNumber: 'Numero sa telepono',
    landmarkLabel: 'Duol nga landmark o tugon',
    landmarkPlaceholder: 'Ihulagway ang duol nga landmark o ubang detalye',
    saveDetails: 'I-save ang mga Detalye',
    savingDetails: 'Gi-save ang detalye...',
    confirmRescueTitle: 'Kumpirmahon nga Naluwas Na?',
    confirmRescueBody:
      'Sigurado ka ba nga naluwas ka na ug anaa na sa luwas nga dapit? Mosira kini sa imong aktibong SOS request.',
    yesIAmSafe: 'Oo, Luwas na Ako',
    cancel: 'Kanselahon',

    liveCenterCap: 'Kapasidad sa evacuation center karon · I-swipe paubos',
    filterShelters: 'Pangitaa ang shelter o barangay...',
    loadingCenters: 'Gikuha ang mga evacuation center...',
    noSheltersMatch: 'Walay evacuation shelter nga nitakdo sa imong gipangita.',
    occupied: 'Okupado',
    full: 'PUNO NA',
    left: 'NAHABILIN',
    fullPct: 'puno',
  },
};

// The five flood depths a citizen can choose.
export const LEVELS = [
  { k: 1, n: 'Ankle', d: 'Low risk' },
  { k: 2, n: 'Knee', d: 'Moderate risk' },
  { k: 3, n: 'Waist', d: 'High risk' },
  { k: 4, n: 'Chest / Neck', d: 'Very high risk' },
  { k: 5, n: 'Head / Submerged', d: 'Critical' },
];

export const LEVELS_BY_LANG = {
  en: LEVELS,
  war: [
    { k: 1, n: 'Tubtub ha bukung-bukong', d: 'Hamubo nga peligro (Low risk)' },
    { k: 2, n: 'Tubtub ha tuhod', d: 'Katamtaman nga peligro (Moderate risk)' },
    { k: 3, n: 'Tubtub ha hawak', d: 'Hitaas nga peligro (High risk)' },
    { k: 4, n: 'Tubtub ha dughan o liog', d: 'Delikado gud (Very high risk)' },
    { k: 5, n: 'Lapaw ha ulo / aada ha atop', d: 'Kritikal (Critical)' },
  ],
  tl: [
    { k: 1, n: 'Hanggang bukung-bukong', d: 'Mababang panganib (Low risk)' },
    { k: 2, n: 'Hanggang tuhod', d: 'Katamtamang panganib (Moderate risk)' },
    { k: 3, n: 'Hanggang baywang', d: 'Mataas na panganib (High risk)' },
    { k: 4, n: 'Hanggang dibdib o leeg', d: 'Napakataas na panganib (Very high risk)' },
    { k: 5, n: 'Lampas ulo / nasa bubong', d: 'Kritikal (Critical)' },
  ],
  ceb: [
    { k: 1, n: 'Tagabukong-bukong', d: 'Ubos nga peligro (Low risk)' },
    { k: 2, n: 'Tagatuhod', d: 'Kasarangan nga peligro (Moderate risk)' },
    { k: 3, n: 'Tagahawak', d: 'Taas nga peligro (High risk)' },
    { k: 4, n: 'Tagadughan o liog', d: 'Grabe ka taas nga peligro (Very high risk)' },
    { k: 5, n: 'Lapas sa ulo / naa sa atop', d: 'Kritikal (Critical)' },
  ],
};

// Choices for "People with you"
export const HEADS = ['1-15', '16-30', '31-45', '46-55', '56-65', '66-75'];
// Choices for "Anyone needing extra assistance?" (vulnerable groups)
export const VULS = ['Senior', 'PWD', 'Child/Infant', 'Pregnant', 'Injured'];
// The three statuses stored in the database, in order
export const STATUS = ['new', 'ack', 'done'];
// The labels shown to the user for those statuses (same order: new, ack, done)
export const STEPS = ['Sent', 'Received', 'Rescued'];

export const STEPS_BY_LANG = {
  en: STEPS,
  war: ['Naipadara', 'Nakarawat', 'Nasalbar'],
  tl: ['Naipadala', 'Natanggap', 'Nailigtas'],
  ceb: ['Napadala', 'Nadawat', 'Naluwas'],
};

// Only used to centre the map before any location is known (Calbayog)
export const DEFAULT_CENTER = { latitude: 12.0667, longitude: 124.6044 };

// Text the user can send by SMS when there is no data connection
export const smsText = (m) => {
  const level = LEVELS[m.level - 1].n.split(' ')[0].toUpperCase();
  // Example result: "LK HELP WAIST 12.0667,124.6044" (coordinates to 4 decimals)
  return `LK HELP ${level} ${m.lat.toFixed(4)},${m.lng.toFixed(4)}`;
};

// Why the server refused an SOS for good
export const failKind = (e) => {
  const m = e?.message || '';
  if (/outside_area/.test(m)) return 'outside';
  if (/request_ongoing/.test(m)) return 'ongoing';
  return 'rejected';
};