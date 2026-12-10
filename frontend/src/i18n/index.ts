import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      govtTitle: 'Government of Tamil Nadu',
      platformName: 'Vetri Tamil Nadu & Makkal Arangam',
      platformSub: 'AI-Native Civic Problem-Solver & People’s Forum · G.O.(Ms) No. 31',
      skipMain: 'Skip to Main Content',
      highContrast: 'High Contrast',
      publicView: 'Public Citizen View',
      officialCockpit: 'Official Action Cockpit',
      navHome: 'GoTN Portal',
      navVetri: 'Vetri Tamil Nadu',
      navMakkal: 'Makkal Arangam',
      navDepts: 'Departments (KYG)',
      navCockpit: 'Action Cockpit',
      navNodal: 'Nodal Inbox & ATR',
      navModeration: 'AI Moderation Desk',
      navCms: 'DPMU CMS & Hygiene',
      navAssembly: 'Assembly 5L Queue',
      signIn: 'Citizen Sign In',
      signOut: 'Sign Out',
      raiseDemand: 'Raise a Demand in Makkal Arangam',
      endorsePetition: 'Endorse / Sign Petition',
      alreadySigned: 'Endorsed (Verified)',
      archiveBanner: 'Completed over 1 year ago — Read-Only Archive Mode per G.O.(Ms) No. 31.',
      tier1Label: '10,000 Signatures · Government Consideration',
      tier2Label: '5,00,000 Signatures · Legislative Assembly 1-Day Discussion',
      aiCopilot: 'Vetri AI Copilot',
    },
  },
  ta: {
    translation: {
      govtTitle: 'தமிழ்நாடு அரசு',
      platformName: 'வெற்றி தமிழ்நாடு & மக்கள் அரங்கம்',
      platformSub: 'AI மக்கள் பிரச்சனைத் தீர்வு மற்றும் பொதுமக்கள் மன்றம் · அரசாணை எண். 31',
      skipMain: 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',
      highContrast: 'உயர் மாறுபாடு',
      publicView: 'குடிமக்கள் பார்வை',
      officialCockpit: 'அலுவலர் செயல்பாட்டு தளம்',
      navHome: 'அரசு முகப்பு',
      navVetri: 'வெற்றி தமிழ்நாடு',
      navMakkal: 'மக்கள் அரங்கம்',
      navDepts: 'துறைகள் (KYG)',
      navCockpit: 'செயல்பாட்டு தளம்',
      navNodal: 'அலுவலர் & ATR',
      navModeration: 'AI மதிப்பாய்வு',
      navCms: 'DPMU CMS',
      navAssembly: 'சட்டமன்றம் 5L',
      signIn: 'குடிமக்கள் உள்நுழைவு',
      signOut: 'வெளியேறு',
      raiseDemand: 'மக்கள் அரங்கத்தில் கோரிக்கை பதிவு செய்',
      endorsePetition: 'ஆதரவு / கையொப்பம் இடு',
      alreadySigned: 'ஆதரிக்கப்பட்டது (சரிபார்க்கப்பட்டது)',
      archiveBanner: '1 ஆண்டிற்கு முன் முடிவடைந்த திட்டம் — அரசாணை எண். 31 படி படிக்க மட்டுமே முடியும்.',
      tier1Label: '10,000 கையொப்பம் · அரசின் பரிசீலனை',
      tier2Label: '5,00,000 கையொப்பம் · சட்டமன்ற 1 நாள் விவாதம்',
      aiCopilot: 'வெற்றி AI உதவியாளர்',
    },
  },
};

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('vetri_lang') || 'en' : 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
