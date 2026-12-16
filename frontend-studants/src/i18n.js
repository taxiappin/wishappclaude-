import { createContext, useContext, useState } from 'react';

const strings = {
  en: {
    wishes: 'Wishes', discover: 'Discover', addWish: 'Add Wish', chats: 'Chats', myActivity: 'My Activity',
    profile: 'Profile', settings: 'Settings', logout: 'Logout', search: 'Search wishes, people, shops',
    createWish: 'Create a wish', login: 'Log in', register: 'Create an account', email: 'Email', password: 'Password',
    name: 'Name', phone: 'Phone number', sendOtp: 'Send OTP', verifyOtp: 'Verify OTP', otpSent: 'OTP sent to your phone',
    enterOtp: 'Enter 6-digit OTP', orLoginWith: 'Or login with', proposals: 'Proposals', bookings: 'Bookings',
    donations: 'Donations', myWishes: 'My Wishes', nearby: 'Nearby', filters: 'Filters', viewAll: 'View all',
    propose: 'Propose', donate: 'Donate', book: 'Book', share: 'Share', save: 'Save', report: 'Report',
    block: 'Block', unblock: 'Unblock', message: 'Message', sos: 'Emergency SOS', sosConfirm: 'Send SOS to everyone within 1 km?',
    sosSent: 'SOS sent! Nearby people have been alerted.', referral: 'Invite friends', referralCode: 'Your referral code',
    copyCode: 'Copy code', copied: 'Copied!', shareApp: 'Share Wishapp', promote: 'Promote this wish',
    promoteDays: 'Duration (days)', promoteAmount: 'Budget (₹)', savedSearches: 'Saved searches',
    saveSearch: 'Save this search', noResults: 'No results found', loading: 'Loading...',
    viewWish: 'View wish', within: 'within', km: 'km', createGroup: 'Create group chat',
    selectAll: 'Select all', addToGroup: 'Add to group', reply: 'Reply', chatPrivately: 'Chat privately',
    templates: 'Quick wish templates', useTemplate: 'Use this', category: 'Category', budget: 'Budget',
    duration: 'Duration', location: 'Location', markAllRead: 'Mark all as read', notifications: 'Notifications',
    language: 'Language', english: 'English', telugu: 'తెలుగు', darkMode: 'Dark mode', light: 'Light', dark: 'Dark', system: 'System',
    blocked: 'Blocked users', reportSent: 'Report submitted', alreadyReported: 'Already reported',
    installApp: 'Install Wishapp', installDesc: 'Add to your home screen for the best experience',
    install: 'Install', dismiss: 'Not now', shareWhatsapp: 'Share on WhatsApp', shareLink: 'Copy link',
    adminStats: 'Dashboard', adminUsers: 'Users', adminReports: 'Reports', adminReview: 'Review queue',
    rateLimit: 'Too many requests. Please wait.',
  },
  te: {
    wishes: 'కోరికలు', discover: 'కనుగొను', addWish: 'కోరిక జోడించు', chats: 'చాట్‌లు', myActivity: 'నా కార్యకలాపం',
    profile: 'ప్రొఫైల్', settings: 'సెట్టింగ్‌లు', logout: 'లాగ్ అవుట్', search: 'కోరికలు, వ్యక్తులు, షాపులు వెతకండి',
    createWish: 'కోరిక సృష్టించు', login: 'లాగ్ ఇన్', register: 'ఖాతా సృష్టించు', email: 'ఇమెయిల్', password: 'పాస్‌వర్డ్',
    name: 'పేరు', phone: 'ఫోన్ నంబర్', sendOtp: 'OTP పంపు', verifyOtp: 'OTP ధృవీకరించు', otpSent: 'OTP మీ ఫోన్‌కు పంపబడింది',
    enterOtp: '6-అంకెల OTP నమోదు చేయండి', orLoginWith: 'లేదా దీనితో లాగిన్ చేయండి',
    proposals: 'ప్రతిపాదనలు', bookings: 'బుకింగ్‌లు', donations: 'విరాళాలు', myWishes: 'నా కోరికలు',
    nearby: 'సమీపంలో', filters: 'ఫిల్టర్లు', viewAll: 'అన్నీ చూడు',
    propose: 'ప్రతిపాదించు', donate: 'విరాళం ఇవ్వు', book: 'బుక్ చేయి', share: 'షేర్', save: 'సేవ్', report: 'రిపోర్ట్',
    block: 'బ్లాక్', unblock: 'అన్‌బ్లాక్', message: 'సందేశం', sos: 'అత్యవసర SOS',
    sosConfirm: '1 కి.మీ. లోపల ఉన్న అందరికీ SOS పంపాలా?', sosSent: 'SOS పంపబడింది! సమీపంలోని వ్యక్తులకు తెలియజేయబడింది.',
    referral: 'స్నేహితులను ఆహ్వానించు', referralCode: 'మీ రెఫరల్ కోడ్', copyCode: 'కోడ్ కాపీ చేయు', copied: 'కాపీ అయింది!',
    shareApp: 'Wishapp షేర్ చేయు', promote: 'ఈ కోరికను ప్రమోట్ చేయు',
    templates: 'త్వరిత కోరిక టెంప్లేట్‌లు', useTemplate: 'ఉపయోగించు',
    category: 'వర్గం', budget: 'బడ్జెట్', duration: 'వ్యవధి', location: 'స్థానం',
    createGroup: 'గ్రూప్ చాట్ సృష్టించు', selectAll: 'అన్నీ ఎంచుకో',
    markAllRead: 'అన్నీ చదివినవిగా గుర్తించు', notifications: 'నోటిఫికేషన్లు',
    language: 'భాష', english: 'English', telugu: 'తెలుగు',
    noResults: 'ఫలితాలు లేవు', loading: 'లోడ్ అవుతోంది...',
    installApp: 'Wishapp ఇన్‌స్టాల్ చేయు', install: 'ఇన్‌స్టాల్', dismiss: 'ఇప్పుడు వద్దు',
    shareWhatsapp: 'WhatsApp లో షేర్ చేయు', shareLink: 'లింక్ కాపీ చేయు',
    rateLimit: 'చాలా ఎక్కువ అభ్యర్థనలు. దయచేసి వేచి ఉండండి.',
  },
};

const I18nContext = createContext({ t: (k) => strings.en[k] || k, lang: 'en', setLang: () => {} });

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('wishapp-lang') || 'en');
  const t = (k) => strings[lang]?.[k] || strings.en[k] || k;
  const change = (l) => { setLang(l); localStorage.setItem('wishapp-lang', l); };
  return <I18nContext.Provider value={{ t, lang, setLang: change }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
