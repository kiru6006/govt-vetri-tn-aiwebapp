/**
 * Full-fidelity Client-Side Demo Adapter for GitHub Pages / Offline Static Hosting.
 * Mirrors FastAPI + SQLite state with localStorage persistence so every citizen &
 * official workflow (10K/5L signing, Art.19 moderation, 365d archive, 6-vector Gap
 * Highlighter, 5-Q Dossier, AI ATR drafting, Directives, DPMU CMS, Copilot) works live.
 */

const STORAGE_KEY = 'vetri_tn_static_db_v2';

const DEMO_USERS: Record<string, any> = {
  CITIZEN_VERIFIED: { id: 'USR-CIT-VER', full_name: 'Anitha Subramanian', display_alias: 'Citizen #4821', mobile_masked: 'XXXXXX9012', auth_provider: 'AADHAAR_EKYC', is_kyc_verified: true, role: 'CITIZEN_VERIFIED', is_official: false, district_id: 'TN-MDU', district_name_en: 'Madurai', preferred_lang: 'en' },
  CITIZEN_REGISTERED: { id: 'USR-CIT-REG', full_name: 'Prakash Rajendran', display_alias: 'Citizen #1092', mobile_masked: 'XXXXXX4411', auth_provider: 'MOBILE_OTP', is_kyc_verified: false, role: 'CITIZEN_REGISTERED', is_official: false, district_id: 'TN-CBE', district_name_en: 'Coimbatore', preferred_lang: 'en' },
  NODAL_OFFICER: { id: 'USR-NODAL', full_name: 'Er. M. Senthil Kumar (Nodal Officer)', mobile_masked: 'XXXXXX3003', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'NODAL_OFFICER', is_official: true, district_id: 'TN-MDU', department_id: 'DEPT-MAWS', position_id: 'POS-NODAL-MAWS-MDU', position_title_en: 'Nodal Officer, TWAD Water Supply (Madurai)', preferred_lang: 'en' },
  DEPT_ADMIN_DPMU: { id: 'USR-DPMU', full_name: 'Lakshmi Narayanan (DPMU Admin)', mobile_masked: 'XXXXXX6001', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'DEPT_ADMIN_DPMU', is_official: true, district_id: 'TN-CHN', department_id: 'DEPT-ITDS', preferred_lang: 'en' },
  CONTENT_ADMIN: { id: 'USR-CADM', full_name: 'Aravindhan K (Content Admin - Draft)', mobile_masked: 'XXXXXX6003', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'CONTENT_ADMIN', is_official: true, district_id: 'TN-CHN', department_id: 'DEPT-ITDS', preferred_lang: 'en' },
  AI_MODERATOR: { id: 'USR-MOD', full_name: 'Deepa Sundaram (AI Moderator)', mobile_masked: 'XXXXXX6002', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'AI_MODERATOR', is_official: true, district_id: 'TN-CHN', department_id: 'DEPT-MM', preferred_lang: 'en' },
  DISTRICT_COLLECTOR: { id: 'USR-COLL', full_name: 'Tmt. S. Meenakshi, IAS (Collector)', mobile_masked: 'XXXXXX2002', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'DISTRICT_COLLECTOR', is_official: true, district_id: 'TN-MDU', department_id: 'DEPT-REV', position_id: 'POS-COLL-MDU', position_title_en: 'District Collector, Madurai', preferred_lang: 'en' },
  EXECUTIVE_VIEWER: { id: 'USR-EXEC', full_name: 'Thiru. R. Karthikeyan, IAS (CMO)', mobile_masked: 'XXXXXX0001', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'EXECUTIVE_VIEWER', is_official: true, department_id: 'DEPT-MM', position_id: 'POS-CMO-SEC', position_title_en: 'Secretary to Chief Minister', preferred_lang: 'en' },
  LA_SECRETARIAT: { id: 'USR-LA', full_name: 'Under Secretary, Legislative Assembly', mobile_masked: 'XXXXXX7001', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'LA_SECRETARIAT', is_official: true, district_id: 'TN-CHN', department_id: 'DEPT-MM', preferred_lang: 'en' },
  SUPER_ADMIN: { id: 'USR-ADMIN', full_name: 'State Nodal Super Admin (TNeGA)', mobile_masked: 'XXXXXX9999', auth_provider: 'OFFICIAL_SSO', is_kyc_verified: true, role: 'SUPER_ADMIN', is_official: true, district_id: 'TN-CHN', department_id: 'DEPT-ITDS', preferred_lang: 'en' },
};

function initialState() {
  return {
    districts: [
      { id: 'TN-ARI', code: 'ARI', name_en: 'Ariyalur', name_ta: 'அரியலூர்', region: 'Central' },
      { id: 'TN-CGL', code: 'CGL', name_en: 'Chengalpattu', name_ta: 'செங்கல்பட்டு', region: 'North' },
      { id: 'TN-CHN', code: 'CHN', name_en: 'Chennai', name_ta: 'சென்னை', region: 'North' },
      { id: 'TN-CBE', code: 'CBE', name_en: 'Coimbatore', name_ta: 'கோயம்புத்தூர்', region: 'West' },
      { id: 'TN-CUD', code: 'CUD', name_en: 'Cuddalore', name_ta: 'கடலூர்', region: 'Delta' },
      { id: 'TN-DMP', code: 'DMP', name_en: 'Dharmapuri', name_ta: 'தருமபுரி', region: 'West' },
      { id: 'TN-DGL', code: 'DGL', name_en: 'Dindigul', name_ta: 'திண்டுக்கல்', region: 'South' },
      { id: 'TN-ERD', code: 'ERD', name_en: 'Erode', name_ta: 'ஈரோடு', region: 'West' },
      { id: 'TN-KLK', code: 'KLK', name_en: 'Kallakurichi', name_ta: 'கள்ளக்குறிச்சி', region: 'North' },
      { id: 'TN-KPM', code: 'KPM', name_en: 'Kancheepuram', name_ta: 'காஞ்சிபுரம்', region: 'North' },
      { id: 'TN-KKM', code: 'KKM', name_en: 'Kanniyakumari', name_ta: 'கன்னியாகுமரி', region: 'South' },
      { id: 'TN-KRR', code: 'KRR', name_en: 'Karur', name_ta: 'கரூர்', region: 'Central' },
      { id: 'TN-KRI', code: 'KRI', name_en: 'Krishnagiri', name_ta: 'கிருஷ்ணகிரி', region: 'West' },
      { id: 'TN-MDU', code: 'MDU', name_en: 'Madurai', name_ta: 'மதுரை', region: 'South' },
      { id: 'TN-MYL', code: 'MYL', name_en: 'Mayiladuthurai', name_ta: 'மயிலாடுதுறை', region: 'Delta' },
      { id: 'TN-NGP', code: 'NGP', name_en: 'Nagapattinam', name_ta: 'நாகப்பட்டினம்', region: 'Delta' },
      { id: 'TN-NMK', code: 'NMK', name_en: 'Namakkal', name_ta: 'நாமக்கல்', region: 'West' },
      { id: 'TN-NLG', code: 'NLG', name_en: 'Nilgiris', name_ta: 'நீலகிரி', region: 'West' },
      { id: 'TN-PBL', code: 'PBL', name_en: 'Perambalur', name_ta: 'பெரம்பலூர்', region: 'Central' },
      { id: 'TN-PDK', code: 'PDK', name_en: 'Pudukkottai', name_ta: 'புதுக்கோட்டை', region: 'Central' },
      { id: 'TN-RMD', code: 'RMD', name_en: 'Ramanathapuram', name_ta: 'ராமநாதபுரம்', region: 'South' },
      { id: 'TN-RNP', code: 'RNP', name_en: 'Ranipet', name_ta: 'ராணிப்பேட்டை', region: 'North' },
      { id: 'TN-SLM', code: 'SLM', name_en: 'Salem', name_ta: 'சேலம்', region: 'West' },
      { id: 'TN-SVG', code: 'SVG', name_en: 'Sivaganga', name_ta: 'சிவகங்கை', region: 'South' },
      { id: 'TN-TKS', code: 'TKS', name_en: 'Tenkasi', name_ta: 'தென்காசி', region: 'South' },
      { id: 'TN-TNJ', code: 'TNJ', name_en: 'Thanjavur', name_ta: 'தஞ்சாவூர்', region: 'Delta' },
      { id: 'TN-THN', code: 'THN', name_en: 'Theni', name_ta: 'தேனி', region: 'South' },
      { id: 'TN-TTH', code: 'TTH', name_en: 'Thoothukudi', name_ta: 'தூத்துக்குடி', region: 'South' },
      { id: 'TN-TRY', code: 'TRY', name_en: 'Tiruchirappalli', name_ta: 'திருச்சிராப்பள்ளி', region: 'Central' },
      { id: 'TN-TNV', code: 'TNV', name_en: 'Tirunelveli', name_ta: 'திருநெல்வேலி', region: 'South' },
      { id: 'TN-TPT', code: 'TPT', name_en: 'Tirupattur', name_ta: 'திருப்பத்தூர்', region: 'North' },
      { id: 'TN-TPR', code: 'TPR', name_en: 'Tiruppur', name_ta: 'திருப்பூர்', region: 'West' },
      { id: 'TN-TVR', code: 'TVR', name_en: 'Tiruvallur', name_ta: 'திருவள்ளூர்', region: 'North' },
      { id: 'TN-TVM', code: 'TVM', name_en: 'Tiruvannamalai', name_ta: 'திருவண்ணாமலை', region: 'North' },
      { id: 'TN-TVU', code: 'TVU', name_en: 'Tiruvarur', name_ta: 'திருவாரூர்', region: 'Delta' },
      { id: 'TN-VLR', code: 'VLR', name_en: 'Vellore', name_ta: 'வேலூர்', region: 'North' },
      { id: 'TN-VPM', code: 'VPM', name_en: 'Viluppuram', name_ta: 'விழுப்புரம்', region: 'North' },
      { id: 'TN-VNR', code: 'VNR', name_en: 'Virudhunagar', name_ta: 'விருதுநகர்', region: 'South' },
    ],
    departments: [
      { id: 'DEPT-MAWS', code: 'MAWS', slug: 'maws', name_en: 'Municipal Administration & Water Supply', name_ta: 'நகராட்சி நிர்வாகம் மற்றும் குடிநீர் வழங்கல் துறை', dept_type: 'SECRETARIAT', kyg_legacy_url: 'https://tnurbantree.tn.gov.in', data_fiduciary_name: 'Commissioner of Municipal Administration', schemes_count: 1, projects_count: 1, services_count: 1 },
      { id: 'DEPT-HWY', code: 'HWY', slug: 'highways', name_en: 'Highways & Minor Ports Department', name_ta: 'நெடுஞ்சாலைகள் மற்றும் சிறு துறைமுகங்கள் துறை', dept_type: 'LINE', kyg_legacy_url: 'https://tnhighways.tn.gov.in', data_fiduciary_name: 'Chief Engineer (Highways)', schemes_count: 1, projects_count: 2, services_count: 1 },
      { id: 'DEPT-HFW', code: 'HFW', slug: 'health', name_en: 'Health & Family Welfare Department', name_ta: 'மருத்துவம் மற்றும் மக்கள் நல்வாழ்வுத் துறை', dept_type: 'SECRETARIAT', kyg_legacy_url: 'https://tnhealth.tn.gov.in', data_fiduciary_name: 'Director of Public Health', schemes_count: 1, projects_count: 1, services_count: 1 },
      { id: 'DEPT-SED', code: 'SED', slug: 'school-education', name_en: 'School Education Department', name_ta: 'பள்ளிக்கல்வித் துறை', dept_type: 'SECRETARIAT', kyg_legacy_url: 'https://tnschools.gov.in', data_fiduciary_name: 'Director of School Education', schemes_count: 1, projects_count: 1, services_count: 0 },
      { id: 'DEPT-ITDS', code: 'ITDS', slug: 'itds', name_en: 'AI, IT & Digital Services Department', name_ta: 'செயற்கை நுண்ணறிவு, தகவல் தொழில்நுட்பம் மற்றும் டிஜிட்டல் சேவைகள் துறை', dept_type: 'SECRETARIAT', kyg_legacy_url: 'https://it.tn.gov.in', data_fiduciary_name: 'Directorate of e-Governance (DeG)', schemes_count: 0, projects_count: 0, services_count: 0 },
    ],
    gos: [
      { id: 'GO-31-2026', go_number: 'G.O.(Ms) No. 31', department_id: 'DEPT-ITDS', title_en: 'Establishment of Vetri Tamil Nadu & Makkal Arangam Dual Civic Platform', title_ta: 'வெற்றி தமிழ்நாடு மற்றும் மக்கள் அரங்கம் தளம் அமைத்தல்', issued_date: '2026-11-24', status: 'ACTIVE', summary_en: 'Establishes Vetri TN & Makkal Arangam with 10K Govt consideration, 5L Assembly 1-day discussion, 1-year auto-archive, and bilingual AI moderation.' },
      { id: 'GO-142-2025', go_number: 'G.O.(Ms) No. 142', department_id: 'DEPT-MAWS', title_en: 'Combined Drinking Water Supply Quality & OHT Commissioning SLA Norms', title_ta: 'கூட்டுக் குடிநீர் திட்டம் மற்றும் மேல்நிலைத் தொட்டி செயல்பாட்டு விதிகள்', issued_date: '2025-07-18', status: 'ACTIVE', summary_en: 'Mandates TWAD Board to commission overhead tanks within 30 days of trial run and publish weekly water-quality test logs.' },
      { id: 'GO-88-2025', go_number: 'G.O.(Ms) No. 88', department_id: 'DEPT-HWY', title_en: 'Highways Corridor Safety Audit & Utility Shifting Inter-Departmental Protocol', title_ta: 'நெடுஞ்சாலை பாதுகாப்பு தணிக்கை மற்றும் மின் கம்பம் மாற்றுதல் வழிகாட்டுதல்', issued_date: '2025-04-12', status: 'ACTIVE', summary_en: 'Requires joint inspection by Highways, TANGEDCO, and Forest Dept within 15 days for stalled urban road widening packages.' },
    ],
    projects: [
      {
        id: 'VTN-PRJ-2026-001', scheme_id: 'SCH-WATER-01', scheme_title_en: 'Kalaignar Urban & Rural Combined Drinking Water Mission',
        department_id: 'DEPT-MAWS', department_name_en: 'Municipal Administration & Water Supply', department_name_ta: 'நகராட்சி நிர்வாகம் மற்றும் குடிநீர் வழங்கல் துறை',
        district_id: 'TN-MDU', district_name_en: 'Madurai', district_name_ta: 'மதுரை',
        title_en: 'Madurai North Combined Drinking Water OHT & Pipeline Phase-II', title_ta: 'மதுரை வடக்கு கூட்டுக் குடிநீர் மேல்நிலைத் தொட்டி மற்றும் குழாய் திட்டம் கட்டம்-II',
        summary_en: 'Construction of 18 LL overhead tank and 42 km distribution mains serving 14 wards in Madurai North.',
        summary_ta: 'மதுரை வடக்கு 14 வார்டுகளுக்கு 18 லட்சம் லிட்டர் மேல்நிலை நீர்த்தேக்கத் தொட்டி மற்றும் 42 கி.மீ குழாய் இணைப்பு.',
        sanctioned_amount_inr: 450000000, financial_progress_pct: 92, physical_progress_pct: 64, status: 'ONGOING', is_archived_readonly: false,
        avg_rating: 1.9, rating_count: 18, support_count: 12, oppose_count: 46, linked_demands_count: 1,
        primary_contact: { position_id: 'POS-NODAL-MAWS-MDU', title_en: 'Nodal Officer, TWAD Water Supply (Madurai)', incumbent_name_en: 'Er. M. Senthil Kumar', office_phone: '0452-2534400', cug_mobile: '+91-94440-30003' },
        field_contact: { position_id: 'POS-FIELD-MAWS-MDU', title_en: 'Assistant Executive Engineer, TWAD Madurai North', incumbent_name_en: 'Er. P. Vigneshwaran', office_phone: '0452-2534422', cug_mobile: '+91-94440-30004' },
        assets: [
          { id: 'AST-001', asset_type: 'WATER_TANK', name_en: 'Sellur 18 LL Overhead Tank', name_ta: 'செல்லூர் 18 லட்சம் லிட்டர் மேல்நிலைத் தொட்டி', condition_status: 'UNDER_CONSTRUCTION' },
          { id: 'AST-002', asset_type: 'PIPELINE', name_en: 'K.Pudur–Sellur 42km Main Line', name_ta: 'கே.புதூர்–செல்லூர் 42 கி.மீ பிரதான குழாய்', condition_status: 'CRITICAL' },
        ],
      },
      {
        id: 'VTN-PRJ-2026-002', scheme_id: 'SCH-HWY-01', scheme_title_en: "Chief Minister's Road Development Programme",
        department_id: 'DEPT-HWY', department_name_en: 'Highways & Minor Ports Department', department_name_ta: 'நெடுஞ்சாலைகள் மற்றும் சிறு துறைமுகங்கள் துறை',
        district_id: 'TN-CBE', district_name_en: 'Coimbatore', district_name_ta: 'கோயம்புத்தூர்',
        title_en: 'Avinashi–Neelambur Elevated Corridor & Stormwater Drain', title_ta: 'அவிநாசி–நீலாம்பூர் உயர்மட்ட சாலை மற்றும் மழைநீர் வடிகால்',
        summary_en: '6.4 km elevated arterial corridor widening with pedestrian subways and flood-proof drains.',
        summary_ta: '6.4 கி.மீ உயர்மட்ட சாலை விரிவாக்கம் மற்றும் மழைநீர் வடிகால் அமைப்பு.',
        sanctioned_amount_inr: 1500000000, financial_progress_pct: 74, physical_progress_pct: 58, status: 'ONGOING', is_archived_readonly: false,
        avg_rating: 2.3, rating_count: 24, support_count: 31, oppose_count: 49, linked_demands_count: 1,
        primary_contact: { position_id: 'POS-NODAL-HWY-CBE', title_en: 'Divisional Engineer (Highways), Coimbatore', incumbent_name_en: 'Er. K. Balasubramanian', office_phone: '0422-2301200', cug_mobile: '+91-94440-40005' },
        assets: [{ id: 'AST-003', asset_type: 'ROAD', name_en: 'Avinashi Km 12–18 Elevated Deck', name_ta: 'அவிநாசி கி.மீ 12–18 உயர்மட்டப் பாலம்', condition_status: 'UNDER_CONSTRUCTION' }],
      },
      {
        id: 'VTN-PRJ-2026-003', scheme_id: 'SCH-HFW-01', scheme_title_en: 'Makkalai Thedi Maruthuvam & Urban PHC Upgrade',
        department_id: 'DEPT-HFW', department_name_en: 'Health & Family Welfare Department', department_name_ta: 'மருத்துவம் மற்றும் மக்கள் நல்வாழ்வுத் துறை',
        district_id: 'TN-CHN', district_name_en: 'Chennai', district_name_ta: 'சென்னை',
        title_en: 'Chennai Urban 24x7 Diagnostic & Maternal PHC Modernization', title_ta: 'சென்னை நகர்ப்புற 24 மணி நேர ஆரம்ப சுகாதார நிலைய நவீனமயமாக்கல்',
        summary_en: 'Upgraded lab diagnostics, digital ECG, and maternal emergency wing across 12 urban PHCs.',
        summary_ta: '12 நகர்ப்புற ஆரம்ப சுகாதார நிலையங்களில் நவீன பரிசோதனை மற்றும் மகப்பேறு அவசரப் பிரிவு.',
        sanctioned_amount_inr: 180000000, financial_progress_pct: 88, physical_progress_pct: 86, status: 'ONGOING', is_archived_readonly: false,
        avg_rating: 4.5, rating_count: 41, support_count: 89, oppose_count: 7, linked_demands_count: 1,
        primary_contact: { position_id: 'POS-NODAL-HFW-CHN', title_en: 'Deputy Director of Health Services, Chennai', incumbent_name_en: 'Dr. A. Kavitha', office_phone: '044-24321000', cug_mobile: '+91-94440-50006' },
        assets: [{ id: 'AST-004', asset_type: 'PHC', name_en: 'Mylapore Upgraded 24x7 Urban PHC', name_ta: 'மயிலாப்பூர் 24 மணி நேர ஆரம்ப சுகாதார நிலையம்', condition_status: 'GOOD' }],
      },
      {
        id: 'VTN-PRJ-2024-099', scheme_id: 'SCH-HWY-01', scheme_title_en: "Chief Minister's Road Development Programme",
        department_id: 'DEPT-HWY', department_name_en: 'Highways & Minor Ports Department', department_name_ta: 'நெடுஞ்சாலைகள் மற்றும் சிறு துறைமுகங்கள் துறை',
        district_id: 'TN-TNJ', district_name_en: 'Thanjavur', district_name_ta: 'தஞ்சாவூர்',
        title_en: 'Thanjavur Ring Road Phase-I Strengthening (2024)', title_ta: 'தஞ்சாவூர் சுற்றுச்சாலை கட்டம்-I வலுப்படுத்தல் (2024)',
        summary_en: 'Completed 18 km bituminous strengthening and LED street-lighting along Thanjavur Ring Road.',
        summary_ta: 'தஞ்சாவூர் சுற்றுச்சாலை 18 கி.மீ தார்ச்சாலை மற்றும் எல்.இ.டி தெருவிளக்குப் பணிகள்.',
        sanctioned_amount_inr: 240000000, financial_progress_pct: 100, physical_progress_pct: 100,
        completed_at: '2025-08-15', status: 'ARCHIVED', is_archived_readonly: true,
        avg_rating: 4.1, rating_count: 35, support_count: 72, oppose_count: 11, linked_demands_count: 0,
        assets: [],
      },
    ],
    demands: [
      {
        id: 'DEM-001', tracking_id: 'MA-2026-000101', author_display: 'Anitha Subramanian', category: 'Drinking Water',
        linked_project_id: 'VTN-PRJ-2026-001', linked_project_title_en: 'Madurai North Combined Drinking Water OHT & Pipeline Phase-II',
        department_id: 'DEPT-MAWS', department_name_en: 'Municipal Administration & Water Supply', district_id: 'TN-MDU', district_name_en: 'Madurai',
        title: 'Immediate Commissioning of Sellur 18LL Overhead Tank & Daily Water Supply',
        body: 'Despite 92% budget utilization on Madurai North Combined Drinking Water Phase-II, wards 12–25 receive water only once in 5 days due to uncommissioned Sellur OHT.',
        desired_outcome: 'Commission Sellur OHT within 15 days and publish daily ward-level supply schedule.',
        signature_count: 9999, escalation_tier: 'NONE', lifecycle_status: 'ACTION_IN_PROGRESS',
        citizen_stage: { step: 3, label_en: 'Action Taken / ATR' }, priority_score: 88, sla_due_at: '2026-12-08', sla_breached: true, reopen_count: 1,
        signed_by: [] as string[],
      },
      {
        id: 'DEM-002', tracking_id: 'MA-2026-000102', author_display: 'Anitha Subramanian', category: 'Roads & Highways',
        linked_project_id: 'VTN-PRJ-2026-002', linked_project_title_en: 'Avinashi–Neelambur Elevated Corridor & Stormwater Drain',
        department_id: 'DEPT-HWY', department_name_en: 'Highways & Minor Ports Department', district_id: 'TN-CBE', district_name_en: 'Coimbatore',
        title: 'Expedite Avinashi–Neelambur Stormwater Drain & Safe Service Lanes Before Monsoon',
        body: 'Ongoing elevated corridor construction without completed stormwater drains causes severe waterlogging and 45-minute commuter delays daily.',
        desired_outcome: 'Complete utility shifting with TANGEDCO and open flood-free service lanes within 30 days.',
        signature_count: 12450, escalation_tier: 'TIER_1_10K_GOVT', lifecycle_status: 'AWAITING_SENIOR_APPROVAL',
        citizen_stage: { step: 3, label_en: 'Action Taken / ATR' }, priority_score: 82, sla_due_at: '2026-12-11', sla_breached: false, reopen_count: 0,
        signed_by: [] as string[],
      },
      {
        id: 'DEM-003', tracking_id: 'MA-2026-000103', author_display: 'Anitha Subramanian', category: 'Education & Youth',
        linked_project_id: null, department_id: 'DEPT-SED', department_name_en: 'School Education Department', district_id: 'TN-CHN', district_name_en: 'Chennai',
        title: 'Statewide Bilingual AI & Digital Literacy Curriculum + Lab Maintenance Charter in All Govt Schools',
        body: 'Citizens across 38 districts request a dedicated Legislative Assembly debate to mandate permanent lab technicians and Tamil-English AI literacy in all Government Higher Secondary Schools.',
        desired_outcome: '1-Day Legislative Assembly discussion and G.O. sanctioning dedicated STEM lab technicians statewide.',
        signature_count: 499999, escalation_tier: 'TIER_1_10K_GOVT', lifecycle_status: 'UNDER_REVIEW',
        citizen_stage: { step: 2, label_en: 'Assigned & Reviewing' }, priority_score: 94, sla_due_at: '2026-12-13', sla_breached: false, reopen_count: 0,
        signed_by: [] as string[],
      },
      {
        id: 'DEM-004', tracking_id: 'MA-2026-000104', author_display: 'Citizen #1092', category: 'Drinking Water',
        linked_project_id: null, department_id: 'DEPT-MAWS', department_name_en: 'Municipal Administration & Water Supply', district_id: 'TN-RMD', district_name_en: 'Ramanathapuram',
        title: 'Severe Drinking Water Coverage Gap in 8 Ramanathapuram Coastal Hamlets',
        body: 'No active combined water supply pipeline project covers 8 coastal hamlets in Paramakudi; residents rely on private tankers daily.',
        desired_outcome: 'Sanction pipeline extension under Kalaignar Combined Drinking Water Mission.',
        signature_count: 1840, escalation_tier: 'NONE', lifecycle_status: 'ASSIGNED',
        citizen_stage: { step: 2, label_en: 'Assigned & Reviewing' }, priority_score: 76, sla_due_at: '2026-12-06', sla_breached: true, reopen_count: 0,
        signed_by: [] as string[],
      },
    ],
    atrs: [
      { id: 'ATR-001', demand_id: 'DEM-001', summary_en: 'Valve inspection scheduled; tanker supply arranged temporarily.', summary_ta: 'வால்வு ஆய்வு திட்டமிடப்பட்டுள்ளது; தற்காலிக டேங்கர் குடிநீர் வழங்கப்பட்டது.', evidence_summary: 'Inspection Memo #441', ai_draft_assisted: false, citizen_verification_status: 'DISPUTED', citizen_dispute_reason: 'Water still not restored to wards 14–18; no commissioning date.', published_at: '2026-12-07' },
    ],
    directives: [
      { id: 'DIR-001', directive_code: 'DIR-2026-0014', source_type: 'CLUSTER', source_id: 'CLU-CBE-HWY', assigned_position_id: 'POS-NODAL-HWY-CBE', title: 'Joint Highways–TANGEDCO Utility Shifting Clearance for Avinashi Drain', stage: 'MILESTONE_IN_PROGRESS', due_date: '2026-12-12', readiness_status: 'PENDING_INPUT' },
    ],
    feedbacks: [
      { id: 'FB-001', target_id: 'VTN-PRJ-2026-001', stance: 'OPPOSE', rating_overall: 2, body: '92% funds spent on paper, yet Sellur overhead tank is not supplying daily water. Need immediate field audit.', created_at: '2026-12-05' },
      { id: 'FB-002', target_id: 'VTN-PRJ-2026-003', stance: 'SUPPORT', rating_overall: 5, body: 'மயிலாப்பூர் நகர்ப்புற ஆரம்ப சுகாதார நிலையத்தில் டிஜிட்டல் இசிஜி மற்றும் இலவச பரிசோதனை மிகச்சிறப்பாக உள்ளது.', created_at: '2026-12-08' },
    ],
    moderationQueue: [
      { id: 'MOD-HITL-001', entity_type: 'COMMENT', entity_id: 'FB-001', snippet: '92% funds spent on paper, yet Sellur overhead tank is not supplying daily water.', detected_language: 'en', decision: 'HITL_HOLD', reason_code: 'BORDERLINE_TONE_REVIEW', confidence_score: 0.62, human_decision: null, appeal_status: 'NONE' },
    ],
    dataHygiene: [
      { id: 'DQE-001', exception_type: 'GHOST_VACANCY', entity_type: 'POSITION', entity_id: 'POS-NODAL-SED-VACANT', description: "Nodal Position 'Chief Educational Officer, Ramanathapuram' is VACANT with active linked demands.", status: 'OPEN' },
      { id: 'DQE-002', exception_type: 'SUPERSEDED_GO', entity_type: 'SERVICE', entity_id: 'SRV-001', description: "Active e-Service 'New Drinking Water Tap Connection' still cites superseded G.O.(Ms) No. 19 (2021) instead of G.O.(Ms) No. 142 (2025).", status: 'OPEN' },
    ],
    notifications: [
      { id: 'NOTIF-001', title_en: 'Welcome to Vetri TN & Makkal Arangam (Live Interactive Demo)', title_ta: 'வெற்றி தமிழ்நாடு & மக்கள் அரங்கத்திற்கு நல்வரவு', body_en: 'Sign DEM-001 (9,999 sigs) to trigger live 10K Govt escalation, or DEM-003 (4,99,999) for 5L Assembly debate!', deep_link: '/makkal', is_read: false, created_at: '2026-12-10' },
    ],
  };
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const init = initialState();
  saveDB(init);
  return init;
}

export function resetDemoState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function saveDB(db: any) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

export async function handleOfflineRequest<T>(path: string, options: RequestInit = {}, currentUser: any): Promise<T> {
  const db = loadDB();
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};
  const [cleanPath, qs] = path.split('?');
  const params = new URLSearchParams(qs || '');

  // Auth
  if (cleanPath === '/auth/demo-switch' && method === 'POST') {
    if (body.role === 'ANONYMOUS') return { access_token: null, user: null, role: 'ANONYMOUS' } as T;
    const u = DEMO_USERS[body.role] || DEMO_USERS.CITIZEN_VERIFIED;
    return { access_token: `demo-token-${u.role}`, user: u } as T;
  }
  if (cleanPath === '/auth/otp/request') {
    return { status: 'OTP_SENT', dev_hint_otp: '123456', message_en: 'Demo OTP sent (use 123456).' } as T;
  }
  if (cleanPath === '/auth/otp/verify') {
    const u = { ...DEMO_USERS.CITIZEN_REGISTERED, full_name: body.full_name || 'Citizen' };
    return { access_token: 'demo-otp-token', user: u } as T;
  }
  if (cleanPath === '/auth/ekyc/verify') {
    const u = { ...(currentUser || DEMO_USERS.CITIZEN_VERIFIED), is_kyc_verified: true, role: 'CITIZEN_VERIFIED' };
    return { access_token: 'demo-ekyc-token', user: u } as T;
  }
  if (cleanPath === '/auth/pii/reveal') {
    if (!currentUser || !['EXECUTIVE_VIEWER', 'DISTRICT_COLLECTOR', 'SUPER_ADMIN'].includes(currentUser.role)) {
      throw new Error('Role lacks pii:reveal capability.');
    }
    return { audited: true, revealed: { incumbent: 'Synthetic Demo Officer', cug_mobile: '+91-00000-00003 (SYNTHETIC)', office_phone: '044-0000-0000' } } as T;
  }

  // Vetri TN & Home
  if (cleanPath === '/vetri/home') {
    return {
      life_events: [
        { id: 'drinking_water', label_en: 'Drinking Water & Pipelines', label_ta: 'குடிநீர் மற்றும் குழாய் இணைப்பு', category: 'Drinking Water' },
        { id: 'roads', label_en: 'Roads, Bridges & Drainage', label_ta: 'சாலைகள், பாலங்கள் மற்றும் வடிகால்', category: 'Roads & Highways' },
        { id: 'health', label_en: 'Hospitals & PHCs', label_ta: 'மருத்துவமனைகள் மற்றும் சுகாதார நிலையங்கள்', category: 'Health' },
        { id: 'education', label_en: 'Schools & STEM Labs', label_ta: 'பள்ளிகள் மற்றும் ஆய்வகங்கள்', category: 'Education & Youth' },
        { id: 'certificates', label_en: 'Revenue & e-Services', label_ta: 'வருவாய் மற்றும் மின்-சேவைகள்', category: 'Revenue' },
      ],
      counts: { departments: db.departments.length, schemes: 4, projects: db.projects.length, active_demands: db.demands.length, published_atrs: db.atrs.length },
      momentum_petitions: [...db.demands].sort((a: any, b: any) => b.signature_count - a.signature_count).slice(0, 4),
      recent_gos: db.gos.filter((g: any) => g.status === 'ACTIVE'),
    } as T;
  }
  if (cleanPath === '/vetri/districts') return db.districts as T;
  if (cleanPath === '/vetri/departments') return db.departments as T;
  if (cleanPath.startsWith('/vetri/departments/')) {
    const slug = cleanPath.split('/').pop();
    const dept = db.departments.find((d: any) => d.slug === slug) || db.departments[0];
    return {
      department: dept,
      schemes: [{ id: 'SCH-1', code: `${dept.code}-2026`, title_en: `${dept.name_en} Flagship Mission`, title_ta: dept.name_ta, budget_crore: 1200, status: 'ACTIVE', go_reference: 'G.O.(Ms) No. 31' }],
      projects: db.projects.filter((p: any) => p.department_id === dept.id),
      services: [{ id: 'SRV-1', title_en: `${dept.code} Citizen Online Service`, title_ta: `${dept.name_ta} மின்-சேவை`, sla_days: 15, life_event_category: 'civic' }],
      gos: db.gos.filter((g: any) => g.department_id === dept.id),
      contacts: [],
    } as T;
  }
  if (cleanPath === '/vetri/projects') {
    let rows = [...db.projects];
    const q = (params.get('q') || '').toLowerCase();
    if (params.get('department_id')) rows = rows.filter((p: any) => p.department_id === params.get('department_id'));
    if (params.get('district_id')) rows = rows.filter((p: any) => p.district_id === params.get('district_id'));
    if (params.get('status')) rows = rows.filter((p: any) => p.status === params.get('status'));
    if (q) rows = rows.filter((p: any) => p.title_en.toLowerCase().includes(q) || p.title_ta.includes(q) || p.id.toLowerCase().includes(q));
    return rows as T;
  }
  if (cleanPath.startsWith('/vetri/projects/') && cleanPath.endsWith('/feedback') && method === 'POST') {
    const pid = cleanPath.split('/')[3];
    const p = db.projects.find((x: any) => x.id === pid);
    if (!p) throw new Error('Project not found');
    if (p.is_archived_readonly) throw new Error('This project was completed over 1 year ago and is in read-only Archive Mode.');
    db.feedbacks.unshift({ id: `FB-${Date.now()}`, target_id: pid, stance: body.stance, rating_overall: body.rating_overall, body: body.body, created_at: new Date().toISOString() });
    if (body.stance === 'SUPPORT') p.support_count += 1;
    if (body.stance === 'OPPOSE') p.oppose_count += 1;
    saveDB(db);
    return { moderation_status: 'APPROVED', art19_note: 'Clean civic content (Art. 19(1)(a) protected).' } as T;
  }
  if (cleanPath.startsWith('/vetri/projects/')) {
    const pid = cleanPath.split('/')[3];
    const p = db.projects.find((x: any) => x.id === pid);
    if (!p) throw new Error('Project not found');
    const linked = db.demands.filter((d: any) => d.linked_project_id === pid);
    return {
      project: p,
      assets: p.assets || [],
      unified_thread: {
        vetri_feedback: db.feedbacks.filter((f: any) => f.target_id === pid),
        linked_makkal_demands: linked,
        published_atrs: db.atrs.filter((a: any) => linked.some((d: any) => d.id === a.demand_id)),
      },
    } as T;
  }

  // Makkal Arangam
  if (cleanPath === '/makkal/demands' && method === 'GET') {
    const sort = params.get('sort') || 'signatures';
    const uid = currentUser?.id;
    const rows = db.demands.map((d: any) => ({ ...d, has_signed: Boolean(uid && (d.signed_by || []).includes(uid)) }));
    if (sort === 'priority') rows.sort((a: any, b: any) => b.priority_score - a.priority_score);
    else rows.sort((a: any, b: any) => b.signature_count - a.signature_count);
    return rows as T;
  }
  if (cleanPath === '/makkal/demands' && method === 'POST') {
    const lower = `${body.title} ${body.body}`.toLowerCase();
    const rejected = ['bomb', 'kill you', 'murder'].some((w) => lower.includes(w));
    const linked = db.projects.find((p: any) => p.id === body.linked_project_id);
    if (linked?.is_archived_readonly) throw new Error('Cannot link new demands to a project in 1-year Archive Mode.');
    const dist = db.districts.find((x: any) => x.id === body.district_id) || db.districts[0];
    const dept = db.departments.find((x: any) => x.id === (linked?.department_id || 'DEPT-MAWS')) || db.departments[0];
    const newDem = {
      id: `DEM-${Date.now().toString().slice(-5)}`,
      tracking_id: `MA-2026-${Date.now().toString().slice(-5)}`,
      author_display: body.is_pseudonymous_public ? 'Verified Citizen (Pseudonymous)' : (currentUser?.full_name || 'Verified Citizen'),
      category: body.category || 'Infrastructure',
      linked_project_id: linked?.id || null,
      linked_project_title_en: linked?.title_en || null,
      department_id: dept.id,
      department_name_en: dept.name_en,
      district_id: dist.id,
      district_name_en: dist.name_en,
      title: body.title,
      body: body.body,
      desired_outcome: body.desired_outcome,
      signature_count: 1,
      escalation_tier: 'NONE',
      lifecycle_status: rejected ? 'REJECTED' : 'ASSIGNED',
      citizen_stage: { step: 2, label_en: 'Assigned & Reviewing' },
      priority_score: 68,
      sla_due_at: '2026-12-25',
      sla_breached: false,
      reopen_count: 0,
      signed_by: currentUser ? [currentUser.id] : [],
    };
    if (!rejected) db.demands.unshift(newDem);
    saveDB(db);
    return {
      demand: newDem,
      moderation: {
        decision: rejected ? 'AUTO_REJECTED' : 'AUTO_APPROVED',
        reason_code: rejected ? 'VIOLENT_THREAT' : null,
        art19_note: rejected ? 'Blocked for violent threat; appeal available.' : 'Clean civic content (Art. 19(1)(a) protected).',
      },
    } as T;
  }
  if (cleanPath.startsWith('/makkal/demands/') && cleanPath.endsWith('/sign') && method === 'POST') {
    if (!currentUser?.is_kyc_verified) throw new Error('Aadhaar e-KYC or TN-SSO verification required to sign petitions.');
    const id = cleanPath.split('/')[3];
    const d = db.demands.find((x: any) => x.id === id);
    if (!d) throw new Error('Demand not found');
    d.signed_by = d.signed_by || [];
    if (d.signed_by.includes(currentUser.id)) throw new Error('You have already endorsed this petition.');
    d.signed_by.push(currentUser.id);
    d.signature_count += 1;
    let milestone_triggered: string | null = null;
    if (d.signature_count >= 500000 && d.escalation_tier !== 'TIER_2_5L_ASSEMBLY') {
      d.escalation_tier = 'TIER_2_5L_ASSEMBLY';
      milestone_triggered = 'TIER_2_5L_ASSEMBLY';
    } else if (d.signature_count >= 10000 && d.escalation_tier === 'NONE') {
      d.escalation_tier = 'TIER_1_10K_GOVT';
      milestone_triggered = 'TIER_1_10K_GOVT';
    }
    saveDB(db);
    return { signed: true, signature_count: d.signature_count, escalation_tier: d.escalation_tier, milestone_triggered } as T;
  }
  if (cleanPath.startsWith('/makkal/demands/') && cleanPath.endsWith('/verify-atr') && method === 'POST') {
    const id = cleanPath.split('/')[3];
    const d = db.demands.find((x: any) => x.id === id);
    const atr = db.atrs.find((a: any) => a.demand_id === id);
    if (atr) atr.citizen_verification_status = body.status;
    if (d) {
      d.lifecycle_status = body.status === 'CONFIRMED' ? 'CLOSED' : 'REOPENED';
      if (body.status === 'DISPUTED') d.reopen_count += 1;
    }
    saveDB(db);
    return { demand_id: id, lifecycle_status: d?.lifecycle_status } as T;
  }
  if (cleanPath.startsWith('/makkal/demands/') && cleanPath.endsWith('/comments') && method === 'POST') {
    return { comment_id: `CMT-${Date.now()}`, moderation_status: 'APPROVED', art19_note: 'Published (Art. 19 protected).' } as T;
  }
  if (cleanPath.startsWith('/makkal/demands/')) {
    const id = cleanPath.split('/')[3];
    const d = db.demands.find((x: any) => x.id === id);
    if (!d) throw new Error('Demand not found');
    return {
      demand: { ...d, has_signed: Boolean(currentUser && (d.signed_by || []).includes(currentUser.id)) },
      atrs: db.atrs.filter((a: any) => a.demand_id === id),
      history: [{ id: 'H1', from_status: 'SUBMITTED', to_status: d.lifecycle_status, remarks: 'Auto-routed via Vetri Linking Layer', changed_at: '2026-12-05T10:00:00Z' }],
      comments: [],
      escalations: d.escalation_tier !== 'NONE' ? [{ id: 'E1', escalation_type: d.escalation_tier, signature_snapshot: d.signature_count, notes: 'Threshold milestone reached per G.O.(Ms) No. 31', created_at: '2026-12-09' }] : [],
    } as T;
  }

  // Linking
  if (cleanPath === '/linking/projects/search') {
    const q = (params.get('q') || '').toLowerCase();
    return db.projects.filter((p: any) => !p.is_archived_readonly && (!q || p.title_en.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))) as T;
  }
  if (cleanPath === '/linking/notifications') return db.notifications as T;

  // Cockpit & Gap Highlighter (Strictly Role-Scoped per Spec v3/v4)
  if (cleanPath === '/cockpit/attention-queue') {
    const preset = params.get('preset') || 'all_critical';
    const role = currentUser?.role || 'ANONYMOUS';
    const reqDist = params.get('district_id') || '';
    const reqDept = params.get('department_id') || '';

    if (role === 'DISTRICT_COLLECTOR' && reqDist && currentUser?.district_id && reqDist !== currentUser.district_id) {
      throw new Error(`Collector scope locked to district '${currentUser.district_id}'; cross-district access denied.`);
    }
    if (role === 'NODAL_OFFICER' && reqDept && currentUser?.department_id && reqDept !== currentUser.department_id) {
      throw new Error(`Nodal Officer scope locked to department '${currentUser.department_id}'; cross-department access denied.`);
    }

    const effDist = role === 'DISTRICT_COLLECTOR' ? currentUser?.district_id : reqDist || null;
    const effDept = role === 'NODAL_OFFICER' ? currentUser?.department_id : reqDept || null;

    const allGaps = [
      { id: 'GAP-1', gap_type: 'ROOT_CAUSE_CLUSTER', entity_type: 'PROJECT', entity_id: 'VTN-PRJ-2026-001', district_id: 'TN-MDU', department_id: 'DEPT-MAWS', priority_score: 91, why_important: '38 Madurai North water demands converge on uncommissioned Sellur OHT (92% funds released, valve & power feeder pending).', potential_impact: '38 separate citizen demands (11,420 total signatures) share one underlying blocker.', required_action: 'Resolve single root-cause blocker via inter-departmental directive instead of piecemeal ticket replies.', confidence_score: 0.95, confidence_state: 'TO_BE_VERIFIED', status: 'OPEN', readiness: 'PENDING_INPUT' },
      { id: 'GAP-2', gap_type: 'BUDGET_VS_RATING', entity_type: 'PROJECT', entity_id: 'VTN-PRJ-2026-001', district_id: 'TN-MDU', department_id: 'DEPT-MAWS', priority_score: 89, why_important: 'Financial utilization (92%) exceeds physical progress (64%) by 28pp while verified citizen rating is 1.9/5.', potential_impact: '₹45.0 Cr sanctioned outlay is not translating into expected citizen service delivery.', required_action: 'Conduct joint technical field verification and publish milestone-linked ATR within 7 days.', confidence_score: 0.94, confidence_state: 'TO_BE_VERIFIED', status: 'OPEN', readiness: 'PENDING_INPUT' },
      { id: 'GAP-3', gap_type: 'FAKE_CLOSURE', entity_type: 'DEMAND', entity_id: 'DEM-001', district_id: 'TN-MDU', department_id: 'DEPT-MAWS', priority_score: 86, why_important: 'Demand MA-2026-000101 was disputed and reopened (1x) after ATR publication due to unverified field resolution.', potential_impact: 'Repeated premature closures erode citizen trust and inflate signature escalation velocity.', required_action: 'Escalate to HoD; mandate geo-tagged photographic proof and commissioning date before re-closure.', confidence_score: 0.94, confidence_state: 'CORROBORATED', status: 'OPEN', readiness: 'OVERDUE' },
      { id: 'GAP-4', gap_type: 'CHRONIC_SLA_BREACH', entity_type: 'DEMAND', entity_id: 'DEM-004', district_id: 'TN-RMD', department_id: 'DEPT-MAWS', priority_score: 78, why_important: 'Active citizen demand (MA-2026-000104, 1,840 endorsements) exceeded indicative response timeline in Ramanathapuram.', potential_impact: 'Unserved habitations face prolonged service exclusion without sanctioned capital work.', required_action: 'Submit DPR feasibility note to Department Secretary & District Collector.', confidence_score: 0.92, confidence_state: 'TO_BE_VERIFIED', status: 'OPEN', readiness: 'OVERDUE' },
      { id: 'GAP-5', gap_type: 'DATA_HYGIENE', entity_type: 'POSITION', entity_id: 'POS-NODAL-SED-VACANT', district_id: 'TN-RMD', department_id: 'DEPT-SED', priority_score: 68, why_important: "Nodal Position 'Chief Educational Officer, Ramanathapuram' is VACANT with active linked demands.", potential_impact: 'Vacant nodal posts break SLA routing and accountability.', required_action: 'Assign DPMU Admin to remediate exception in Data Hygiene Queue.', confidence_score: 0.96, confidence_state: 'VERIFIED', status: 'OPEN', readiness: 'PENDING_INPUT' },
    ];
    let scopedGaps = allGaps.filter((g) => (!effDist || g.district_id === effDist) && (!effDept || g.department_id === effDept));
    const map: Record<string, string> = { budget_vs_rating: 'BUDGET_VS_RATING', coverage_desert: 'COVERAGE_DESERT', fake_closure: 'FAKE_CLOSURE', sla_breached: 'CHRONIC_SLA_BREACH', root_cause_clusters: 'ROOT_CAUSE_CLUSTER', data_hygiene: 'DATA_HYGIENE' };
    const scopedDemands = db.demands.filter((d: any) => (!effDist || d.district_id === effDist) && (!effDept || d.department_id === effDept));
    const items = preset === 'near_10k_5l'
      ? scopedDemands.filter((d: any) => d.signature_count >= 5000).map((d: any) => ({ id: d.id, gap_type: 'PETITION_MILESTONE', entity_type: 'DEMAND', entity_id: d.id, priority_score: d.priority_score, why_important: `${d.tracking_id} (${d.signature_count.toLocaleString('en-IN')} sigs) — ${d.title}`, potential_impact: `Tier: ${d.escalation_tier}`, required_action: 'Review 5-Q Dossier and publish bilingual ATR.', confidence_score: 0.99, status: 'OPEN', readiness: d.sla_breached ? 'OVERDUE' : 'READY' }))
      : map[preset] ? scopedGaps.filter((g) => g.gap_type === map[preset]) : scopedGaps;
    const breachedCnt = scopedDemands.filter((d: any) => d.sla_breached).length;
    const reopenedCnt = scopedDemands.filter((d: any) => d.reopen_count > 0).length;
    return {
      scope: { role, district_id: effDist, department_id: effDept, is_demo: true, aggregate_only: role === 'EXECUTIVE_VIEWER' },
      changed_24h: [
        { key: 'sla_breached', label_en: `${breachedCnt} Overdue Items`, severity: 'critical' },
        { key: 'near_10k_5l', label_en: `${scopedDemands.filter((d: any) => d.signature_count >= 5000).length} Near/Past 10K–5L`, severity: 'amber' },
        { key: 'fake_closure', label_en: `${reopenedCnt} Disputed / Reopened ATRs`, severity: 'amber' },
        { key: 'root_cause_clusters', label_en: `${scopedGaps.filter((g) => g.gap_type === 'ROOT_CAUSE_CLUSTER').length} Root-Cause Clusters`, severity: 'info' },
      ],
      readiness_summary: { pending_input: scopedGaps.filter((g) => g.readiness === 'PENDING_INPUT').length, overdue: breachedCnt, ready: scopedGaps.filter((g) => g.readiness === 'READY').length },
      presets: [
        { id: 'all_critical', label_en: 'Critical (≥65)' },
        { id: 'budget_vs_rating', label_en: 'Budget vs Low Rating' },
        { id: 'coverage_desert', label_en: 'Coverage Deserts' },
        { id: 'fake_closure', label_en: 'Fake Closures / Reopened' },
        { id: 'sla_breached', label_en: 'Overdue / SLA' },
        { id: 'root_cause_clusters', label_en: 'Root-Cause Clusters' },
        { id: 'near_10k_5l', label_en: 'Near 10K / 5L Petitions' },
        { id: 'data_hygiene', label_en: 'Data Hygiene' },
      ],
      items,
    } as T;
  }
  if (cleanPath.startsWith('/cockpit/dossier/')) {
    const [, , , entityType, entityId] = cleanPath.split('/');
    const dem = db.demands.find((d: any) => d.id === entityId);
    const proj = db.projects.find((p: any) => p.id === (entityType === 'PROJECT' ? entityId : dem?.linked_project_id));
    return {
      entity_type: entityType,
      entity_id: entityId,
      title: dem ? `${dem.tracking_id}: ${dem.title}` : (proj ? `${proj.id}: ${proj.title_en}` : entityId),
      q1_verified_status: dem ? { status: dem.lifecycle_status, signatures: dem.signature_count, sla_breached: dem.sla_breached, reopen_count: dem.reopen_count } : { status: proj?.status, financial_pct: proj?.financial_progress_pct, physical_pct: proj?.physical_progress_pct, avg_rating: proj?.avg_rating },
      q2_exact_gap: dem ? dem.body : `Financial progress (${proj?.financial_progress_pct}%) exceeds physical completion (${proj?.physical_progress_pct}%) while citizen satisfaction is ${proj?.avg_rating}/5.`,
      q3_evidence: db.atrs.filter((a: any) => a.demand_id === entityId).map((a: any) => ({ type: 'ATR', id: a.id, summary: a.summary_en })),
      q4_accountability: {
        primary_contact: proj?.primary_contact || { position_id: 'NOT_AVAILABLE', title_en: 'Position mapping requires verification', incumbent_name_en: 'NOT_AVAILABLE' },
        field_contact: proj?.field_contact || null,
        active_directives: db.directives,
      },
      q5_ai_solutions: {
        active_go_citations: db.gos.slice(0, 2).map((g: any) => ({ go_id: g.id, go_number: g.go_number, title_en: g.title_en })),
        recommended_actions: ['Draft neutral bilingual ATR using AI Co-Pilot.', 'Mint a 72-hour compliance directive (DIR-2026-XXXX).'],
      },
    } as T;
  }
  if (cleanPath === '/cockpit/command-summary' || cleanPath.startsWith('/cockpit/category/')) {
    const role = currentUser?.role || 'EXECUTIVE_VIEWER';
    const effDist = role === 'DISTRICT_COLLECTOR' ? currentUser?.district_id : null;
    const effDept = ['NODAL_OFFICER', 'DEPT_ADMIN_DPMU', 'CONTENT_ADMIN'].includes(role) ? currentUser?.department_id : null;

    const deptMap: Record<string, string> = Object.fromEntries(db.departments.map((d: any) => [d.id, d.name_en]));
    const distMap: Record<string, string> = Object.fromEntries(db.districts.map((d: any) => [d.id, d.name_en]));

    const demands = db.demands.filter((d: any) => (!effDist || d.district_id === effDist) && (!effDept || d.department_id === effDept));
    const projects = db.projects.filter((p: any) => (!effDist || p.district_id === effDist) && (!effDept || p.department_id === effDept));
    const directives = !effDist ? db.directives : [];
    const crossCases = !effDist
      ? (db.crossDeptCases || [
          {
            id: 'XDC-001',
            title: 'Avinashi–Neelambur Stormwater Drain & TANGEDCO Utility Shifting Blocker',
            lead_department_id: 'DEPT-HWY',
            supporting_dept_ids: ['DEPT-REV', 'DEPT-MAWS'],
            blocker_summary: '14 HT electric poles require joint clearance before monsoon.',
            escalation_level: 'STATE',
            status: 'OPEN',
          },
        ]).filter((x: any) => !effDept || x.lead_department_id === effDept)
      : [];
    const dataSources =
      !effDist && !effDept
        ? [
            { id: 'DS-TWAD', system_name: 'TWAD Water Works MIS', department_id: 'DEPT-MAWS', steward_name: 'DD Statistics, MAWS', frequency: 'DAILY', record_count: 1420, status: 'HEALTHY' },
            { id: 'DS-HWY', system_name: 'TN Highways Project Tracker', department_id: 'DEPT-HWY', steward_name: 'SE Planning, Highways', frequency: 'WEEKLY', record_count: 840, status: 'DELAYED' },
            { id: 'DS-SED', system_name: 'EMIS School Lab Inventory', department_id: 'DEPT-SED', steward_name: 'State EMIS Coordinator', frequency: 'MONTHLY', record_count: 0, status: 'FAILED' },
          ]
        : [];
    const hygiene = !effDist && !effDept ? db.dataHygiene : [];
    const modItems = ['AI_MODERATOR', 'DEPT_ADMIN_DPMU', 'SUPER_ADMIN', 'EXECUTIVE_VIEWER'].includes(role) ? db.moderationQueue : [];

    const classifyDemand = (d: any) => {
      if (d.sla_breached || d.escalation_tier === 'TIER_2_5L_ASSEMBLY' || (d.reopen_count || 0) > 0) return 'critical';
      if (['ATR_PUBLISHED', 'CLOSED'].includes(d.lifecycle_status)) return 'completed';
      if (d.escalation_tier === 'TIER_1_10K_GOVT' || ['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_SENIOR_APPROVAL'].includes(d.lifecycle_status)) return 'warning';
      return 'on_track';
    };
    const classifyProject = (p: any) => {
      if (['COMPLETED', 'ARCHIVED'].includes(p.status)) return 'completed';
      const lag = (p.financial_progress_pct || 0) - (p.physical_progress_pct || 0);
      if (lag >= 20 || (p.avg_rating > 0 && p.avg_rating < 2.5)) return 'critical';
      if (lag >= 10 || (p.avg_rating > 0 && p.avg_rating < 3.5)) return 'warning';
      return 'on_track';
    };
    const catStatus = (tot: number, crit: number, warn: number, hasData: boolean) =>
      !hasData || tot === 0 ? 'UNAVAILABLE' : crit > 0 ? 'CRITICAL' : warn > 0 ? 'WARNING' : 'NORMAL';

    const categories: any[] = [];
    const categoryRecords: Record<string, any[]> = {};

    // 1. Public Grievances
    const pgCounts = { critical: 0, warning: 0, on_track: 0, completed: 0 };
    let pgPendingDec = 0;
    const pgRecs = demands.map((d: any) => {
      const b = classifyDemand(d) as keyof typeof pgCounts;
      pgCounts[b] += 1;
      if (d.lifecycle_status === 'AWAITING_SENIOR_APPROVAL' || ['TIER_1_10K_GOVT', 'TIER_2_5L_ASSEMBLY'].includes(d.escalation_tier)) pgPendingDec += 1;
      return {
        id: d.id,
        code: d.tracking_id,
        entity_type: 'DEMAND',
        title: d.title,
        district: distMap[d.district_id] || d.district_id,
        department: deptMap[d.department_id] || d.department_id,
        status: d.lifecycle_status,
        severity: b.toUpperCase(),
        owner: d.department_name_en || deptMap[d.department_id] || 'Department Nodal',
        due_or_metric: d.sla_breached ? 'SLA Breached' : `${d.signature_count.toLocaleString('en-IN')} sigs · Due ${(d.sla_due_at || '').slice(0, 10)}`,
        drill_route: `/official/dossier/DEMAND/${d.id}`,
        public_route: `/makkal/${d.id}`,
      };
    });
    const pgTot = pgCounts.critical + pgCounts.warning + pgCounts.on_track + pgCounts.completed;
    categories.push({
      slug: 'public_grievances',
      title: 'Public Grievances & Petitions',
      owner: 'Mudhalvarin Mugavari / Line Depts',
      has_data: pgTot > 0,
      total: pgTot,
      ...pgCounts,
      pending_decisions: pgPendingDec,
      status: catStatus(pgTot, pgCounts.critical, pgCounts.warning, pgTot > 0),
      data_source: 'Makkal Arangam Petitions Table (Synthetic Demo)',
    });
    categoryRecords.public_grievances = pgRecs;

    // 2. Department Project Categories
    const projCats = [
      ['highways_infra', 'Highways & Infrastructure', 'DEPT-HWY', 'Highways & Minor Ports Dept'],
      ['water_municipal', 'Drinking Water & Municipal', 'DEPT-MAWS', 'Municipal Admin & Water Supply'],
      ['health', 'Health & Family Welfare', 'DEPT-HFW', 'Health & Family Welfare Dept'],
      ['education', 'School Education', 'DEPT-SED', 'School Education Dept'],
    ] as const;

    for (const [slug, title, deptId, owner] of projCats) {
      if (effDept && effDept !== deptId) continue;
      const subset = projects.filter((p: any) => p.department_id === deptId);
      const counts = { critical: 0, warning: 0, on_track: 0, completed: 0 };
      const recs = subset.map((p: any) => {
        const b = classifyProject(p) as keyof typeof counts;
        counts[b] += 1;
        return {
          id: p.id,
          code: p.id,
          entity_type: 'PROJECT',
          title: p.title_en,
          district: distMap[p.district_id] || p.district_id,
          department: deptMap[p.department_id] || p.department_id,
          status: p.status,
          severity: b.toUpperCase(),
          owner: p.primary_contact?.title_en || owner,
          due_or_metric: `Fin ${p.financial_progress_pct}% / Phy ${p.physical_progress_pct}% · ★ ${p.avg_rating}`,
          drill_route: `/official/dossier/PROJECT/${p.id}`,
          public_route: `/vetri/${p.id}`,
        };
      });
      const tot = counts.critical + counts.warning + counts.on_track + counts.completed;
      categories.push({
        slug,
        title,
        owner,
        has_data: tot > 0,
        total: tot > 0 ? tot : null,
        critical: tot > 0 ? counts.critical : null,
        warning: tot > 0 ? counts.warning : null,
        on_track: tot > 0 ? counts.on_track : null,
        completed: tot > 0 ? counts.completed : null,
        pending_decisions: tot > 0 ? counts.critical : null,
        status: catStatus(tot, counts.critical, counts.warning, tot > 0),
        data_source: 'Vetri TN Projects Registry (Synthetic Demo)',
        unavailable_reason: tot > 0 ? null : `No projects in current scope for ${title}.`,
      });
      categoryRecords[slug] = recs;
    }

    // 3. Department Administration
    if (!effDist) {
      const daCounts = { critical: 0, warning: 0, on_track: 0, completed: 0 };
      const daRecs: any[] = [];
      for (const x of crossCases) {
        const b = (x.status === 'CLOSED' ? 'completed' : 'critical') as keyof typeof daCounts;
        daCounts[b] += 1;
        daRecs.push({
          id: x.id,
          code: x.id,
          entity_type: 'CROSS_DEPT_CASE',
          title: x.title,
          district: 'Statewide',
          department: deptMap[x.lead_department_id] || x.lead_department_id,
          status: x.status,
          severity: b.toUpperCase(),
          owner: deptMap[x.lead_department_id] || x.lead_department_id,
          due_or_metric: `Escalation: ${x.escalation_level || 'STATE'}`,
          drill_route: '/official/accountability',
        });
      }
      for (const dr of directives) {
        const b = (dr.stage === 'EVIDENCE_VERIFIED_CLOSED' ? 'completed' : dr.readiness_status === 'PENDING_INPUT' ? 'warning' : 'on_track') as keyof typeof daCounts;
        daCounts[b] += 1;
        daRecs.push({
          id: dr.id,
          code: dr.directive_code,
          entity_type: 'DIRECTIVE',
          title: dr.title,
          district: 'Statewide',
          department: dr.assigned_position_id || 'Secretariat',
          status: dr.stage,
          severity: b.toUpperCase(),
          owner: dr.assigned_position_id || 'Assigned Nodal Position',
          due_or_metric: `Due ${(dr.due_date || '').slice(0, 10)}`,
          drill_route: '/official/nodal',
        });
      }
      const daTot = daCounts.critical + daCounts.warning + daCounts.on_track + daCounts.completed;
      categories.push({
        slug: 'dept_administration',
        title: 'Department Administration & Blockers',
        owner: 'Chief Secretary / Secretariat',
        has_data: daTot > 0,
        total: daTot,
        ...daCounts,
        pending_decisions: daCounts.critical + daCounts.warning,
        status: catStatus(daTot, daCounts.critical, daCounts.warning, daTot > 0),
        data_source: 'Directives & Cross-Dept Cases (Synthetic Demo)',
      });
      categoryRecords.dept_administration = daRecs;
    }

    // 4. Data Operations & Hygiene
    if (!effDist && !effDept) {
      const doCounts = { critical: 0, warning: 0, on_track: 0, completed: 0 };
      const doRecs: any[] = [];
      for (const s of dataSources) {
        const b = (s.status === 'FAILED' ? 'critical' : s.status === 'DELAYED' ? 'warning' : 'on_track') as keyof typeof doCounts;
        doCounts[b] += 1;
        doRecs.push({
          id: s.id,
          code: s.id,
          entity_type: 'DATA_SOURCE',
          title: s.system_name,
          district: 'Statewide',
          department: deptMap[s.department_id] || s.department_id,
          status: s.status,
          severity: b.toUpperCase(),
          owner: s.steward_name,
          due_or_metric: `${s.frequency} · ${s.record_count.toLocaleString('en-IN')} records`,
          drill_route: '/official/accountability',
        });
      }
      for (const h of hygiene) {
        const b = (h.status !== 'OPEN' ? 'completed' : h.exception_type === 'GHOST_VACANCY' ? 'critical' : 'warning') as keyof typeof doCounts;
        doCounts[b] += 1;
        doRecs.push({
          id: h.id,
          code: h.id,
          entity_type: 'DATA_HYGIENE',
          title: `${h.exception_type}: ${h.entity_id}`,
          district: 'Statewide',
          department: 'DPMU Data Operations',
          status: h.status,
          severity: b.toUpperCase(),
          owner: 'DPMU Admin',
          due_or_metric: h.entity_type,
          drill_route: '/official/cms',
        });
      }
      const doTot = doCounts.critical + doCounts.warning + doCounts.on_track + doCounts.completed;
      categories.push({
        slug: 'data_operations',
        title: 'Data Operations & Hygiene',
        owner: 'TNeGA / DPMU',
        has_data: doTot > 0,
        total: doTot,
        ...doCounts,
        pending_decisions: doCounts.critical,
        status: catStatus(doTot, doCounts.critical, doCounts.warning, doTot > 0),
        data_source: 'Data Sources & Hygiene Scanner (Synthetic Demo)',
      });
      categoryRecords.data_operations = doRecs;

      const unavailable = [
        ['land_revenue', 'Land & Revenue', 'Revenue & Disaster Management Dept', 'No integrated Land Acquisition / Revenue case feed connected yet.'],
        ['finance_expenditure', 'Finance & Expenditure', 'Finance Department (IFHRMS)', 'IFHRMS / Treasury expenditure feed not yet connected.'],
        ['agriculture_farmers', 'Agriculture & Farmers', 'Agriculture & Farmers Welfare Dept', 'Agriculture & Farmers Welfare operational dataset not onboarded.'],
        ['women_child', 'Women & Child Development', 'Social Welfare & Women Empowerment Dept', 'Social Welfare & Women Empowerment feed not connected.'],
        ['police_safety', 'Police & Public Safety', 'Home Department (Authorized Aggregates)', 'Authorized aggregate Police/CCTNS escalation feed not connected.'],
        ['govt_litigation', 'Government Litigation', 'Law Department / Advocate General Office', 'Court case / Government Litigation tracker not connected.'],
      ] as const;
      for (const [slug, title, owner, reason] of unavailable) {
        categories.push({
          slug,
          title,
          owner,
          has_data: false,
          total: null,
          critical: null,
          warning: null,
          on_track: null,
          completed: null,
          pending_decisions: null,
          status: 'UNAVAILABLE',
          data_source: 'Not connected',
          unavailable_reason: reason,
        });
        categoryRecords[slug] = [];
      }
    }

    const avail = categories.filter((c) => c.has_data);
    const totals = {
      total: avail.reduce((a, c) => a + c.total, 0),
      critical: avail.reduce((a, c) => a + c.critical, 0),
      warning: avail.reduce((a, c) => a + c.warning, 0),
      on_track: avail.reduce((a, c) => a + c.on_track, 0),
      completed: avail.reduce((a, c) => a + c.completed, 0),
      awaiting_decision: avail.reduce((a, c) => a + c.pending_decisions, 0),
      categories_connected: avail.length,
      categories_unavailable: categories.filter((c) => !c.has_data).length,
    };

    const immediate: any[] = [];
    for (const c of avail) {
      for (const r of categoryRecords[c.slug] || []) {
        if (r.severity === 'CRITICAL' || r.severity === 'WARNING') {
          immediate.push({
            id: r.id,
            code: r.code,
            entity_type: r.entity_type,
            title: r.title,
            category_slug: c.slug,
            category_label: c.title,
            severity: r.severity,
            department: r.department,
            district: r.district,
            owner: r.owner,
            due_or_age: r.due_or_metric,
            next_action: ['DEMAND', 'PROJECT'].includes(r.entity_type) ? 'Open Dossier' : 'Review & Resolve',
            drill_route: r.drill_route,
          });
        }
      }
    }
    immediate.sort((a, b) => (a.severity === b.severity ? a.code.localeCompare(b.code) : a.severity === 'CRITICAL' ? -1 : 1));

    let roleMetrics: any[] = [];
    if (role === 'NODAL_OFFICER') {
      const overdue = demands.filter((d: any) => d.sla_breached).length;
      const completed = demands.filter((d: any) => ['ATR_PUBLISHED', 'CLOSED'].includes(d.lifecycle_status)).length;
      roleMetrics = [
        { label: 'Assigned Tasks', value: demands.length, status: 'NORMAL' },
        { label: 'Overdue (SLA)', value: overdue, status: overdue ? 'CRITICAL' : 'NORMAL' },
        { label: 'In Progress', value: demands.length - completed, status: demands.length - completed ? 'WARNING' : 'NORMAL' },
        { label: 'Completed / ATR', value: completed, status: 'NORMAL' },
      ];
    } else if (role === 'AI_MODERATOR') {
      const pend = modItems.filter((m: any) => !m.human_decision).length;
      const appeals = modItems.filter((m: any) => m.appeal_status === 'REQUESTED').length;
      roleMetrics = [
        { label: 'Pending Review', value: pend, status: pend ? 'WARNING' : 'NORMAL' },
        { label: 'Citizen Appeals', value: appeals, status: appeals ? 'CRITICAL' : 'NORMAL' },
        { label: 'Reviewed', value: modItems.length - pend, status: 'NORMAL' },
        { label: 'Total Evaluated', value: modItems.length, status: 'NORMAL' },
      ];
    } else if (role === 'LA_SECRETARIAT') {
      const elig = demands.filter((d: any) => d.signature_count >= 500000).length;
      const approaching = demands.filter((d: any) => d.signature_count >= 400000 && d.signature_count < 500000).length;
      const tier1 = demands.filter((d: any) => d.signature_count >= 10000).length;
      roleMetrics = [
        { label: 'Eligible (>=5L Debate)', value: elig, status: elig ? 'CRITICAL' : 'NORMAL' },
        { label: 'Approaching 5L', value: approaching, status: approaching ? 'WARNING' : 'NORMAL' },
        { label: 'Tier-1 (>=10K)', value: tier1, status: 'NORMAL' },
      ];
    } else if (['DEPT_ADMIN_DPMU', 'CONTENT_ADMIN'].includes(role)) {
      const healthySrc = dataSources.filter((s) => s.status === 'HEALTHY').length;
      const issueSrc = dataSources.filter((s) => s.status !== 'HEALTHY').length;
      const openHyg = hygiene.filter((h: any) => h.status === 'OPEN').length;
      roleMetrics = [
        { label: 'Healthy Feeds', value: healthySrc, status: 'NORMAL' },
        { label: 'Delayed / Failed Feeds', value: issueSrc, status: issueSrc ? 'CRITICAL' : 'NORMAL' },
        { label: 'Open Hygiene Flags', value: openHyg, status: openHyg ? 'WARNING' : 'NORMAL' },
        { label: 'Managed Projects', value: projects.length, status: 'NORMAL' },
      ];
    } else {
      roleMetrics = [
        { label: 'Total Tracked', value: totals.total, status: 'NORMAL' },
        { label: 'Critical', value: totals.critical, status: totals.critical ? 'CRITICAL' : 'NORMAL' },
        { label: 'Warning', value: totals.warning, status: totals.warning ? 'WARNING' : 'NORMAL' },
        { label: 'On Track', value: totals.on_track, status: 'NORMAL' },
        { label: 'Completed', value: totals.completed, status: 'NORMAL' },
        { label: 'Awaiting Decision', value: totals.awaiting_decision, status: totals.awaiting_decision ? 'WARNING' : 'NORMAL' },
      ];
    }

    const basePayload = {
      scope: {
        role,
        district_id: effDist,
        department_id: effDept,
        label: effDist ? `District: ${distMap[effDist] || effDist}` : effDept ? `Department: ${deptMap[effDept] || effDept}` : 'Statewide (38 Districts)',
      },
      is_demo: true,
      data_classification: 'SYNTHETIC_DEMO',
      reporting_period: 'Current Live Snapshot (FY 2026-27)',
      last_updated: new Date().toISOString(),
      data_source: 'Vetri TN Demo Operational Store (Synthetic Fixtures)',
      counting_rule: 'Mutually exclusive per-category buckets: Total = Critical + Warning + On Track + Completed. Awaiting Decision is a non-additive action subset.',
      statewide_status: totals,
      role_metrics: roleMetrics,
      categories,
      immediate_attention: immediate,
    };

    if (cleanPath === '/cockpit/command-summary') {
      return basePayload as T;
    }

    const slug = decodeURIComponent(cleanPath.replace('/cockpit/category/', ''));
    const cat = categories.find((c) => c.slug === slug);
    if (!cat) throw new Error(`Category '${slug}' not found in your authorized scope.`);
    const records = categoryRecords[slug] || [];
    const deptCounts: Record<string, number> = {};
    const distCounts: Record<string, number> = {};
    for (const r of records) {
      deptCounts[r.department] = (deptCounts[r.department] || 0) + 1;
      distCounts[r.district] = (distCounts[r.district] || 0) + 1;
    }
    return {
      scope: basePayload.scope,
      is_demo: true,
      data_classification: basePayload.data_classification,
      reporting_period: basePayload.reporting_period,
      last_updated: basePayload.last_updated,
      counting_rule: basePayload.counting_rule,
      category: cat,
      records,
      department_breakdown: Object.entries(deptCounts).map(([name, count]) => ({ name, count })),
      district_breakdown: Object.entries(distCounts).map(([name, count]) => ({ name, count })),
    } as T;
  }

  if (cleanPath === '/cockpit/analytics/district-gaps') {
    const role = currentUser?.role;
    const dists = role === 'DISTRICT_COLLECTOR' && currentUser?.district_id
      ? db.districts.filter((d: any) => d.id === currentUser.district_id)
      : db.districts;
    return {
      privacy_note: 'Zero citizen PII; counts below 5 suppressed per DPDP Act 2023.',
      districts: dists.map((d: any) => ({
        district_id: d.id, name_en: d.name_en, name_ta: d.name_ta, region: d.region,
        demand_count_display: '<5', raw_open_gaps: d.id === 'TN-MDU' ? 3 : d.id === 'TN-RMD' ? 2 : d.id === 'TN-CBE' ? 1 : 0,
        sla_breached: ['TN-MDU', 'TN-RMD'].includes(d.id) ? 1 : 0,
        risk_level: ['TN-MDU', 'TN-RMD'].includes(d.id) ? 'HIGH' : d.id === 'TN-CBE' ? 'MEDIUM' : 'LOW',
      })),
    } as T;
  }

  // Workflow, CMS & AI (Scoped)
  if (cleanPath === '/workflow/inbox') {
    const role = currentUser?.role;
    let dems = [...db.demands];
    if (role === 'NODAL_OFFICER' && currentUser?.department_id) dems = dems.filter((d: any) => d.department_id === currentUser.department_id);
    if (role === 'DISTRICT_COLLECTOR' && currentUser?.district_id) dems = dems.filter((d: any) => d.district_id === currentUser.district_id);
    return { demands: dems, directives: db.directives } as T;
  }
  if (cleanPath.startsWith('/workflow/demands/') && cleanPath.endsWith('/atr') && method === 'POST') {
    const id = cleanPath.split('/')[3];
    const atr = { id: `ATR-${Date.now()}`, demand_id: id, ...body, citizen_verification_status: 'PENDING', published_at: new Date().toISOString() };
    db.atrs.unshift(atr);
    const d = db.demands.find((x: any) => x.id === id);
    if (d) { d.lifecycle_status = 'ATR_PUBLISHED'; d.sla_breached = false; }
    saveDB(db);
    return { atr_id: atr.id, demand_id: id, lifecycle_status: 'ATR_PUBLISHED' } as T;
  }
  if (cleanPath === '/workflow/directives' && method === 'POST') {
    const dr = { id: `DIR-${Date.now()}`, directive_code: `DIR-2026-${Math.floor(1000 + Math.random() * 8999)}`, ...body, stage: 'DIRECTIVE_ISSUED', readiness_status: 'PENDING_INPUT' };
    db.directives.unshift(dr);
    saveDB(db);
    return dr as T;
  }
  if (cleanPath.startsWith('/workflow/directives/') && cleanPath.endsWith('/stage')) {
    const id = cleanPath.split('/')[3];
    const dr = db.directives.find((x: any) => x.id === id);
    if (dr) { dr.stage = body.stage; dr.readiness_status = 'CLOSED'; saveDB(db); }
    return dr as T;
  }
  if (cleanPath === '/workflow/assembly-queue') {
    return db.demands.filter((d: any) => d.signature_count >= 400000).map((d: any) => ({ ...d, eligible_for_1day_debate: d.signature_count >= 500000 })) as T;
  }
  if (cleanPath.startsWith('/cms/projects/') && cleanPath.endsWith('/status')) {
    const pid = cleanPath.split('/')[3];
    const p = db.projects.find((x: any) => x.id === pid);
    const old = p?.status;
    if (p) { p.status = body.status; p.is_archived_readonly = body.status === 'ARCHIVED'; saveDB(db); }
    return { project_id: pid, from: old, to: body.status, citizens_notified: 1 } as T;
  }
  if (cleanPath === '/cms/gos/extract') {
    db.gos.unshift({ id: `GO-${Date.now()}`, go_number: body.go_number, department_id: body.department_id, title_en: body.raw_text.slice(0, 120), issued_date: new Date().toISOString().slice(0, 10), status: 'ACTIVE' });
    saveDB(db);
    return { go_number: body.go_number, indexed_for_rag: true } as T;
  }
  if (cleanPath === '/cms/data-hygiene') return db.dataHygiene as T;

  if (cleanPath === '/ai/similar-demands') {
    const q = `${body.title || ''} ${body.body || ''}`.toLowerCase();
    const matches = db.demands.filter((d: any) => ['water', 'sellur', 'oht', 'avinashi', 'drain', 'school'].some((k) => q.includes(k) && d.title.toLowerCase().includes(k)));
    return { matches: matches.slice(0, 2) } as T;
  }
  if (cleanPath === '/ai/normalize-voice') {
    return {
      detected_language: 'tanglish',
      suggested_title: 'Immediate Restoration of Drinking Water Supply & OHT Commissioning',
      suggested_body: `[Normalized from Tanglish] ${body.transcript}. Residents request time-bound departmental field inspection and daily water schedule.`,
      suggested_desired_outcome: 'Publish verified commissioning date and restore daily ward supply within 15 days.',
      suggested_category: 'Drinking Water',
      suggested_project_id: 'VTN-PRJ-2026-001',
    } as T;
  }
  if (cleanPath === '/ai/copilot/chat') {
    const isOff = Boolean(currentUser?.is_official);
    return {
      persona: isOff ? 'OFFICIAL_COPILOT' : 'CITIZEN_HELPER',
      reply: isOff
        ? 'Active Governance Briefing: 38 Madurai North water demands converge on Sellur OHT (92% financial vs 64% physical progress). Recommend issuing a 72-hour joint directive under G.O.(Ms) No. 142.'
        : 'Found active petitions matching your query! Endorsing MA-2026-000101 (currently 9,999 signatures) will immediately cross the 10,000 Government Consideration milestone.',
      findings: isOff
        ? ['[91/100 · ROOT_CAUSE_CLUSTER] Sellur OHT commissioning delay affects 38 linked demands', '[89/100 · BUDGET_VS_RATING] Financial lag +28pp with 1.9/5 citizen rating']
        : ['MA-2026-000101: Immediate Commissioning of Sellur 18LL Overhead Tank (9,999 signatures)'],
      citations: db.gos.slice(0, 2).map((g: any) => ({ go_id: g.id, go_number: g.go_number })),
      action_card: isOff
        ? { label: 'Open 5-Q Dossier (Sellur OHT)', route: '/official/dossier/PROJECT/VTN-PRJ-2026-001' }
        : { label: 'Endorse MA-2026-000101 (9,999 → 10K)', route: '/makkal/DEM-001' },
    } as T;
  }
  if (cleanPath.startsWith('/ai/draft-atr/')) {
    return {
      ai_generated: true,
      summary_en: '[AI DRAFT — OFFICER REVIEW REQUIRED] Per G.O.(Ms) No. 142, joint field verification by TWAD Nodal Officer and AEE has been completed; valve commissioning & daily ward schedule will be published within 7 days.',
      summary_ta: '[AI வரைவு — அலுவலர் ஒப்புதல் அவசியம்] அரசாணை எண். 142-ன் படி கள ஆய்வு முடிந்து 7 நாட்களுக்குள் குடிநீர் விநியோக அட்டவணை வெளியிடப்படும்.',
      evidence_checklist: ['Signed Joint Site Inspection Memo', 'Geo-tagged OHT Commissioning Photo'],
    } as T;
  }
  if (cleanPath === '/ai/extract-directive') {
    return {
      ai_generated: true,
      title: `Action Directive: ${(body.notes || '').slice(0, 80)}`,
      suggested_position_id: 'POS-NODAL-MAWS-MDU',
      suggested_position_title: 'Nodal Officer, TWAD Water Supply (Madurai)',
      action_required: body.notes,
      evidence_required: 'Signed inspection report + geo-tagged photo + published ATR',
      suggested_due_date: '2026-12-15',
      source_type: body.source_type,
      source_id: body.source_id,
    } as T;
  }
  if (cleanPath === '/ai/moderation/queue') return db.moderationQueue as T;
  if (cleanPath.startsWith('/ai/moderation/') && cleanPath.endsWith('/decide')) {
    const id = cleanPath.split('/')[3];
    const m = db.moderationQueue.find((x: any) => x.id === id);
    if (m) { m.human_decision = body.decision; saveDB(db); }
    return { id, human_decision: body.decision } as T;
  }

  // Phase A Compliance & DPDP endpoints
  if (cleanPath === '/config/grievance-officer') {
    return { name: 'State Data Protection & Grievance Officer (Pending GoTN Notification)', email: 'grievance.vetri@tn.gov.in', phone: '044-2567-1100', app_env: 'development', demo_mode_active: true } as T;
  }
  if (cleanPath === '/auth/verify-non-aadhaar') {
    return { access_token: 'demo-non-aadhaar', verified: true, role: 'CITIZEN_VERIFIED', provider: `NON_AADHAAR_${body.id_type}` } as T;
  }
  if (cleanPath === '/auth/activity') {
    return [{ id: 'AUD-1', action: 'DEMO_ROLE_SWITCH', entity_type: 'USER', entity_id: currentUser?.id || 'USR', created_at: new Date().toISOString() }] as T;
  }
  if (cleanPath === '/admin/feature-flags' && method === 'GET') {
    db.featureFlags = db.featureFlags || [
      { key: 'GUEST_SUBMISSION_ENABLED', value: false, description: 'Allow unauthenticated guest submissions' },
      { key: 'AADHAAR_EKYC_ENABLED', value: false, description: 'Enable live UIDAI Aadhaar e-KYC' },
      { key: 'EMAIL_ENABLED', value: false, description: 'Enable outbound email alerts' },
      { key: 'WHATSAPP_ENABLED', value: false, description: 'Enable WhatsApp notifications' },
      { key: 'ASSEMBLY_EXPORT_ENABLED', value: false, description: 'Enable 5L Assembly Secretariat export' },
    ];
    return db.featureFlags as T;
  }
  if (cleanPath.startsWith('/admin/feature-flags/') && method === 'PUT') {
    const k = cleanPath.split('/').pop();
    db.featureFlags = db.featureFlags || [];
    const f = db.featureFlags.find((x: any) => x.key === k);
    if (f) f.value = body.value;
    saveDB(db);
    return { key: k, value: body.value } as T;
  }
  if (cleanPath === '/privacy/requests' && method === 'POST') {
    db.dpdpRequests = db.dpdpRequests || [];
    const req = { id: `DPDP-${Date.now().toString().slice(-5)}`, request_type: body.request_type, description: body.description, status: 'OPEN', due_date: '2027-01-10', created_at: new Date().toISOString() };
    db.dpdpRequests.unshift(req);
    saveDB(db);
    return req as T;
  }
  if (cleanPath === '/privacy/requests' && method === 'GET') return (db.dpdpRequests || []) as T;
  if (cleanPath === '/admin/breaches' && method === 'GET') return (db.breaches || []) as T;
  if (cleanPath === '/admin/breaches' && method === 'POST') {
    db.breaches = db.breaches || [];
    const b = { id: `INC-${Date.now().toString().slice(-5)}`, ...body, cert_in_due_at: new Date(Date.now() + 6 * 3600e3).toISOString(), status: 'OPEN' };
    db.breaches.unshift(b);
    saveDB(db);
    return b as T;
  }
  if (cleanPath === '/admin/audit-logs') {
    return [{ id: 'AUD-DEMO-1', actor_role: 'SUPER_ADMIN', action: 'SYSTEM_BOOT', entity_type: 'PLATFORM', entity_id: 'VETRI-TN', entry_hash: 'sha256:verified', created_at: new Date().toISOString() }] as T;
  }

  // Phase B endpoints
  if (cleanPath === '/analytics/executive') {
    const role = currentUser?.role || 'EXECUTIVE_VIEWER';
    const effDist = role === 'DISTRICT_COLLECTOR' ? currentUser?.district_id : null;
    const effDept = ['NODAL_OFFICER', 'DEPT_ADMIN_DPMU', 'CONTENT_ADMIN'].includes(role) ? currentUser?.department_id : null;
    const scopedDemands = db.demands.filter((d: any) => (!effDist || d.district_id === effDist) && (!effDept || d.department_id === effDept));
    const scopedProjects = db.projects.filter((p: any) => (!effDist || p.district_id === effDist) && (!effDept || p.department_id === effDept));
    const scopedFeedbacks = db.feedbacks.filter((f: any) => scopedProjects.some((p: any) => p.id === f.target_id));
    const slaBreached = scopedDemands.filter((d: any) => d.sla_breached).length;
    const tier1 = scopedDemands.filter((d: any) => d.signature_count >= 10000).length;
    const tier2 = scopedDemands.filter((d: any) => d.signature_count >= 500000).length;
    const criticalGaps = scopedProjects.filter((p: any) => !['COMPLETED', 'ARCHIVED'].includes(p.status) && ((p.financial_progress_pct - p.physical_progress_pct) >= 20 || (p.avg_rating > 0 && p.avg_rating < 2.5))).length + slaBreached;
    return {
      scope_role: role,
      is_demo: true,
      sla_confirmed: false,
      sla_note: 'SLA not confirmed (Q-003) — showing indicative operational breach counts only.',
      kpis: {
        active_demands: scopedDemands.length,
        sla_breached: slaBreached,
        tier1_10k_petitions: tier1,
        tier2_5l_petitions: tier2,
        published_atrs: db.atrs.filter((a: any) => scopedDemands.some((d: any) => d.id === a.demand_id)).length,
        open_critical_gaps: criticalGaps,
      },
      sentiment_aggregate: {
        positive: scopedFeedbacks.filter((f: any) => f.stance === 'SUPPORT').length,
        neutral: scopedFeedbacks.filter((f: any) => !['SUPPORT', 'OPPOSE'].includes(f.stance)).length,
        negative: scopedFeedbacks.filter((f: any) => f.stance === 'OPPOSE').length,
      },
      metrics_dictionary: [
        { id: 'AN-001', name: 'Total Active Demands', formula: 'COUNT(scoped demands)', owner: 'Mudhalvarin Mugavari' },
        { id: 'AN-002', name: '10K Tier-1 Petitions', formula: 'COUNT(signatures >= 10000)', owner: 'Mudhalvarin Mugavari' },
        { id: 'AN-003', name: '5L Assembly Petitions', formula: 'COUNT(signatures >= 500000)', owner: 'Legislative Assembly Secretariat' },
        { id: 'AN-005', name: 'SLA Breached', formula: 'COUNT(sla_breached = true)', owner: 'Department Nodal Officer' },
      ],
    } as T;
  }
  if (cleanPath === '/makkal/me/dashboard') {
    return {
      user_name: currentUser?.full_name || 'Citizen',
      role: currentUser?.role,
      is_kyc_verified: Boolean(currentUser?.is_kyc_verified),
      counts: { submitted: 2, endorsed: 1, unread_notifications: db.notifications.length },
      my_demands: db.demands.slice(0, 2),
      endorsed_petitions: db.demands.slice(0, 1),
    } as T;
  }
  if (cleanPath === '/auth/preferences') {
    return (method === 'PUT' ? { saved: true, ...body } : { in_app: true, sms: true, email: false, whatsapp: false }) as T;
  }
  if (cleanPath === '/vetri/assets') {
    return db.projects.flatMap((p: any) => (p.assets || []).map((a: any) => ({ ...a, project_id: p.id }))) as T;
  }
  if (cleanPath === '/vetri/services') {
    return [
      { id: 'SRV-001', department_id: 'DEPT-MAWS', title_en: 'New Drinking Water Tap Connection', title_ta: 'புதிய குடிநீர் குழாய் இணைப்பு', life_event_category: 'drinking_water', sla_label: 'SLA not confirmed (Q-003)' },
      { id: 'SRV-002', department_id: 'DEPT-REV', title_en: 'Community / Nativity / Income Certificate', title_ta: 'சாதி / இருப்பிட / வருமான சான்றிதழ்', life_event_category: 'certificates', sla_label: 'SLA not confirmed (Q-003)' },
    ] as T;
  }
  if (cleanPath === '/vetri/gos') return db.gos as T;
  if (cleanPath === '/integration/outbox') {
    return [{ id: 'EVT-DEMO-1', event_type: 'demand.created', aggregate_id: 'DEM-001', status: 'PROCESSED', retry_count: 0, created_at: new Date().toISOString() }] as T;
  }
  if (cleanPath.includes('/integration/outbox/') && cleanPath.endsWith('/replay')) {
    return { id: cleanPath.split('/')[3], status: 'PROCESSED', retry_count: 1 } as T;
  }
  if (cleanPath === '/ai/moderation/drift-metrics') {
    return { total_evaluated: 4, human_reviewed: 1, appeals_overturned: 0, override_rate_pct: 0.0 } as T;
  }

  // Phase C endpoints
  if (cleanPath === '/workflow/cross-dept-cases') {
    db.crossDeptCases = db.crossDeptCases || [
      { id: 'XDC-001', title: 'Avinashi–Neelambur Stormwater Drain & TANGEDCO Utility Shifting Blocker', lead_department_id: 'DEPT-HWY', supporting_dept_ids: ['DEPT-REV', 'DEPT-MAWS'], blocker_summary: '14 HT electric poles require joint clearance before monsoon.', recovery_plan: 'Joint inspection per G.O.(Ms) No. 88.', status: 'OPEN' },
    ];
    return db.crossDeptCases as T;
  }
  if (cleanPath.includes('/workflow/cross-dept-cases/') && cleanPath.endsWith('/close')) {
    const id = cleanPath.split('/')[3];
    db.crossDeptCases = db.crossDeptCases || [];
    const c = db.crossDeptCases.find((x: any) => x.id === id);
    if (c) { c.status = 'CLOSED'; c.closure_evidence_id = body.closure_evidence_id; saveDB(db); }
    return { id, status: 'CLOSED' } as T;
  }
  if (cleanPath === '/workflow/decisions' && method === 'GET') {
    db.decisions = db.decisions || [
      { id: 'DEC-001', meeting_ref: 'CS-REVIEW-2026-W49', issue: 'Sellur 18LL OHT commissioning lag', decision: 'Complete valve testing and publish commissioning date within 7 days.' },
    ];
    return db.decisions as T;
  }
  if (cleanPath === '/workflow/decisions' && method === 'POST') {
    db.decisions = db.decisions || [];
    const rec = { id: `DEC-${Date.now().toString().slice(-4)}`, ...body };
    db.decisions.unshift(rec);
    saveDB(db);
    return rec as T;
  }
  if (cleanPath === '/admin/data-sources') {
    return {
      disclaimer: 'Delayed or failed feeds represent data-source health tasks, not departmental delivery allegations.',
      sources: [
        { id: 'DS-TWAD', system_name: 'TWAD Water Works MIS', department_id: 'DEPT-MAWS', steward_name: 'DD Statistics, MAWS', frequency: 'DAILY', record_count: 1420, status: 'HEALTHY' },
        { id: 'DS-HWY', system_name: 'TN Highways Project Tracker', department_id: 'DEPT-HWY', steward_name: 'SE Planning, Highways', frequency: 'WEEKLY', record_count: 840, status: 'DELAYED' },
        { id: 'DS-SED', system_name: 'EMIS School Lab Inventory', department_id: 'DEPT-SED', steward_name: 'State EMIS Coordinator', frequency: 'MONTHLY', record_count: 0, status: 'FAILED' },
      ],
    } as T;
  }
  if (cleanPath === '/workflow/field-verifications' && method === 'GET') return (db.fieldVerifs || []) as T;
  if (cleanPath === '/workflow/field-verifications' && method === 'POST') {
    db.fieldVerifs = db.fieldVerifs || [];
    const fv = { id: `FV-${Date.now().toString().slice(-4)}`, ...body, supervisor_status: 'PENDING_REVIEW' };
    db.fieldVerifs.unshift(fv);
    saveDB(db);
    return fv as T;
  }
  if (cleanPath === '/analytics/executive-brief') {
    return {
      disclaimer: 'Administrative decision-support brief only. Findings indicate variance or data gaps requiring verification — never allegations of misconduct.',
      top_gaps: [{ id: 'GAP-1', gap_type: 'ROOT_CAUSE_CLUSTER', priority_score: 91, confidence_state: 'CORROBORATED', why_important: '38 Madurai North water demands converge on uncommissioned Sellur OHT.' }],
      open_cross_dept_blockers: 1,
      recent_decisions: [{ id: 'DEC-001', meeting_ref: 'CS-REVIEW-2026-W49', decision: 'Complete valve test within 7 days.' }],
      data_source_health: { healthy: 1, delayed: 1, failed: 1 },
    } as T;
  }

  return {} as T;
}
