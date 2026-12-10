from datetime import datetime, timedelta, timezone
import json
from sqlalchemy.orm import Session

from app.core.database import init_fts5, rebuild_fts5
from app.core.security import hash_salted
from app.models.entities import (
    ActionTakenReport,
    Asset,
    ContentPage,
    DataQualityException,
    DemandOrPetition,
    Department,
    Directive,
    District,
    DocumentChunk,
    Escalation,
    FeedbackComment,
    GODocument,
    GovService,
    ModerationResult,
    Notification,
    Person,
    Position,
    PositionAssignment,
    Project,
    RootCauseCluster,
    Scheme,
    SLAConfiguration,
    SubmissionStatusHistory,
    User,
)


def _iso_days_ago(days: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _iso_days_ahead(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def seed_all(db: Session) -> None:
    init_fts5(db)
    if db.query(District).count() > 0:
        return

    # 1. All 38 Administrative Districts of Tamil Nadu (Bilingual EN/TA + Regions)
    districts = [
        ("TN-ARI", "ARI", "Ariyalur", "அரியலூர்", "Central", 11.1401, 79.0786),
        ("TN-CGL", "CGL", "Chengalpattu", "செங்கல்பட்டு", "North", 12.6819, 79.9888),
        ("TN-CHN", "CHN", "Chennai", "சென்னை", "North", 13.0827, 80.2707),
        ("TN-CBE", "CBE", "Coimbatore", "கோயம்புத்தூர்", "West", 11.0168, 76.9558),
        ("TN-CUD", "CUD", "Cuddalore", "கடலூர்", "Delta", 11.7480, 79.7714),
        ("TN-DMP", "DMP", "Dharmapuri", "தருமபுரி", "West", 12.1211, 78.1582),
        ("TN-DGL", "DGL", "Dindigul", "திண்டுக்கல்", "South", 10.3673, 77.9803),
        ("TN-ERD", "ERD", "Erode", "ஈரோடு", "West", 11.3410, 77.7172),
        ("TN-KLK", "KLK", "Kallakurichi", "கள்ளக்குறிச்சி", "North", 11.7383, 78.9639),
        ("TN-KPM", "KPM", "Kancheepuram", "காஞ்சிபுரம்", "North", 12.8342, 79.7036),
        ("TN-KKM", "KKM", "Kanniyakumari", "கன்னியாகுமரி", "South", 8.0883, 77.5385),
        ("TN-KRR", "KRR", "Karur", "கரூர்", "Central", 10.9601, 78.0766),
        ("TN-KRI", "KRI", "Krishnagiri", "கிருஷ்ணகிரி", "West", 12.5186, 78.2137),
        ("TN-MDU", "MDU", "Madurai", "மதுரை", "South", 9.9252, 78.1198),
        ("TN-MYL", "MYL", "Mayiladuthurai", "மயிலாடுதுறை", "Delta", 11.1025, 79.6519),
        ("TN-NGP", "NGP", "Nagapattinam", "நாகப்பட்டினம்", "Delta", 10.7672, 79.8449),
        ("TN-NMK", "NMK", "Namakkal", "நாமக்கல்", "West", 11.2189, 78.1677),
        ("TN-NLG", "NLG", "Nilgiris", "நீலகிரி", "West", 11.4916, 76.7337),
        ("TN-PBL", "PBL", "Perambalur", "பெரம்பலூர்", "Central", 11.2342, 78.8807),
        ("TN-PDK", "PDK", "Pudukkottai", "புதுக்கோட்டை", "Central", 10.3797, 78.8208),
        ("TN-RMD", "RMD", "Ramanathapuram", "ராமநாதபுரம்", "South", 9.3639, 78.8395),
        ("TN-RNP", "RNP", "Ranipet", "ராணிப்பேட்டை", "North", 12.9222, 79.3333),
        ("TN-SLM", "SLM", "Salem", "சேலம்", "West", 11.6643, 78.1460),
        ("TN-SVG", "SVG", "Sivaganga", "சிவகங்கை", "South", 9.8433, 78.4809),
        ("TN-TKS", "TKS", "Tenkasi", "தென்காசி", "South", 8.9594, 77.3161),
        ("TN-TNJ", "TNJ", "Thanjavur", "தஞ்சாவூர்", "Delta", 10.7870, 79.1378),
        ("TN-THN", "THN", "Theni", "தேனி", "South", 10.0104, 77.4768),
        ("TN-TTH", "TTH", "Thoothukudi", "தூத்துக்குடி", "South", 8.7642, 78.1348),
        ("TN-TRY", "TRY", "Tiruchirappalli", "திருச்சிராப்பள்ளி", "Central", 10.7905, 78.7047),
        ("TN-TNV", "TNV", "Tirunelveli", "திருநெல்வேலி", "South", 8.7139, 77.7567),
        ("TN-TPT", "TPT", "Tirupattur", "திருப்பத்தூர்", "North", 12.4950, 78.5678),
        ("TN-TPR", "TPR", "Tiruppur", "திருப்பூர்", "West", 11.1085, 77.3411),
        ("TN-TVR", "TVR", "Tiruvallur", "திருவள்ளூர்", "North", 13.1439, 79.9089),
        ("TN-TVM", "TVM", "Tiruvannamalai", "திருவண்ணாமலை", "North", 12.2253, 79.0747),
        ("TN-TVU", "TVU", "Tiruvarur", "திருவாரூர்", "Delta", 10.7727, 79.6368),
        ("TN-VLR", "VLR", "Vellore", "வேலூர்", "North", 12.9165, 79.1325),
        ("TN-VPM", "VPM", "Viluppuram", "விழுப்புரம்", "North", 11.9401, 79.4861),
        ("TN-VNR", "VNR", "Virudhunagar", "விருதுநகர்", "South", 9.5680, 77.9624),
    ]
    for did, code, en, ta, region, lat, lng in districts:
        db.add(District(id=did, code=code, name_en=en, name_ta=ta, region=region, lat=lat, lng=lng))
    db.flush()

    # 2. Departments (Secretariat & Line Depts consolidated with KYG)
    depts = [
        ("DEPT-ITDS", "ITDS", "AI, IT & Digital Services Department", "செயற்கை நுண்ணறிவு, தகவல் தொழில்நுட்பம் மற்றும் டிஜிட்டல் சேவைகள் துறை", "SECRETARIAT", "itds", "https://it.tn.gov.in", "Directorate of e-Governance (DeG)"),
        ("DEPT-MAWS", "MAWS", "Municipal Administration & Water Supply", "நகராட்சி நிர்வாகம் மற்றும் குடிநீர் வழங்கல் துறை", "SECRETARIAT", "maws", "https://tnurbantree.tn.gov.in", "Commissioner of Municipal Administration"),
        ("DEPT-HWY", "HWY", "Highways & Minor Ports Department", "நெடுஞ்சாலைகள் மற்றும் சிறு துறைமுகங்கள் துறை", "LINE", "highways", "https://tnhighways.tn.gov.in", "Chief Engineer (Highways)"),
        ("DEPT-HFW", "HFW", "Health & Family Welfare Department", "மருத்துவம் மற்றும் மக்கள் நல்வாழ்வுத் துறை", "SECRETARIAT", "health", "https://tnhealth.tn.gov.in", "Director of Public Health"),
        ("DEPT-SED", "SED", "School Education Department", "பள்ளிக்கல்வித் துறை", "SECRETARIAT", "school-education", "https://tnschools.gov.in", "Director of School Education"),
        ("DEPT-REV", "REV", "Revenue & Disaster Management", "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை", "SECRETARIAT", "revenue", "https://eservices.tn.gov.in", "Commissioner of Revenue Administration"),
        ("DEPT-AGR", "AGR", "Agriculture & Farmers Welfare", "வேளாண்மை மற்றும் உழவர் நலத்துறை", "LINE", "agriculture", "https://tnagrisnet.tn.gov.in", "Director of Agriculture"),
        ("DEPT-MM", "MM", "Mudhalvarin Mugavari (Public Grievances)", "முதல்வரின் முகவரி துறை", "SECRETARIAT", "mudhalvarin-mugavari", "https://cmhelpline.tnega.org", "Special Officer, Mudhalvarin Mugavari"),
    ]
    for d_id, code, en, ta, dtype, slug, kyg, fid in depts:
        db.add(
            Department(
                id=d_id,
                code=code,
                name_en=en,
                name_ta=ta,
                dept_type=dtype,
                slug=slug,
                kyg_legacy_url=kyg,
                data_fiduciary_name=fid,
            )
        )
    db.flush()

    # 3. Anti-Rot Position / Person / Assignment Graph
    positions = [
        ("POS-CMO-SEC", "Secretary to Chief Minister", "முதல்வரின் செயலாளர்", "DEPT-MM", None, "CMO", None, "044-25672345", "cmo@tn.gov.in", "044-25670001", False),
        ("POS-COLL-MDU", "District Collector, Madurai", "மாவட்ட ஆட்சியர், மதுரை", "DEPT-REV", "TN-MDU", "COLLECTOR", "POS-CMO-SEC", "0452-2531110", "collrmdu@nic.in", "0452-2531111", False),
        ("POS-NODAL-MAWS-MDU", "Nodal Officer, TWAD Water Supply (Madurai)", "முதன்மை அலுவலர், குடிநீர் வாரியம் (மதுரை)", "DEPT-MAWS", "TN-MDU", "NODAL", "POS-COLL-MDU", "0452-2534400", "nodal.twad.mdu@tn.gov.in", "0452-2534401", False),
        ("POS-FIELD-MAWS-MDU", "Assistant Executive Engineer, TWAD Madurai North", "உதவி செயற்பொறியாளர், குடிநீர் வாரியம் மதுரை வடக்கு", "DEPT-MAWS", "TN-MDU", "FIELD", "POS-NODAL-MAWS-MDU", "0452-2534422", "aee.twad.mdu@tn.gov.in", None, False),
        ("POS-NODAL-HWY-CBE", "Divisional Engineer (Highways), Coimbatore", "கோட்டப் பொறியாளர் (நெடுஞ்சாலை), கோவை", "DEPT-HWY", "TN-CBE", "NODAL", "POS-CMO-SEC", "0422-2301200", "de.hwy.cbe@tn.gov.in", "0422-2301201", False),
        ("POS-FIELD-HWY-CBE", "Assistant Divisional Engineer, Avinashi Corridor", "உதவி கோட்டப் பொறியாளர், அவிநாசி சாலை", "DEPT-HWY", "TN-CBE", "FIELD", "POS-NODAL-HWY-CBE", "0422-2301215", "ade.avinashi@tn.gov.in", None, False),
        ("POS-NODAL-HFW-CHN", "Deputy Director of Health Services, Chennai", "துணை இயக்குநர், மருத்துவ சேவைகள், சென்னை", "DEPT-HFW", "TN-CHN", "NODAL", "POS-CMO-SEC", "044-24321000", "ddhs.chn@tn.gov.in", None, False),
        ("POS-NODAL-SED-VACANT", "Chief Educational Officer, Ramanathapuram (VACANT)", "முதன்மை கல்வி அலுவலர், ராமநாதபுரம் (காலிப்பணியிடம்)", "DEPT-SED", "TN-RMD", "NODAL", "POS-CMO-SEC", "04567-230111", "ceo.rmd@tn.gov.in", None, True),
    ]
    for pid, en, ta, dept, dist, tier, rep, ph, em, camp, vac in positions:
        db.add(
            Position(
                id=pid, title_en=en, title_ta=ta, department_id=dept, district_id=dist,
                role_tier=tier, reports_to_position_id=rep, office_phone=ph,
                office_email=em, camp_office_phone=camp, is_vacant=vac,
            )
        )

    persons = [
        ("PER-01", "Thiru. R. Karthikeyan, IAS", "திரு. இரா. கார்த்திகேயன், இ.ஆ.ப.", "IAS", "+91-00000-00001", "cmo@tn.gov.in"),
        ("PER-02", "Tmt. S. Meenakshi, IAS", "திருமதி. ச. மீனாட்சி, இ.ஆ.ப.", "IAS", "+91-00000-00002", "collrmdu@nic.in"),
        ("PER-03", "Er. M. Senthil Kumar", "பொறி. மு. செந்தில் குமார்", "TNEngg", "+91-00000-00003", "nodal.twad.mdu@tn.gov.in"),
        ("PER-04", "Er. P. Vigneshwaran", "பொறி. ப. விக்னேஸ்வரன்", "TNEngg", "+91-00000-00004", "aee.twad.mdu@tn.gov.in"),
        ("PER-05", "Er. K. Balasubramanian", "பொறி. க. பாலசுப்பிரமணியன்", "TNHwy", "+91-00000-00005", "de.hwy.cbe@tn.gov.in"),
        ("PER-06", "Dr. A. Kavitha", "மரு. அ. கவிதா", "TNMed", "+91-00000-00006", "ddhs.chn@tn.gov.in"),
    ]
    for per_id, en, ta, cadre, cug, em in persons:
        db.add(Person(id=per_id, full_name_en=en, full_name_ta=ta, cadre=cadre, cug_mobile=cug, official_email=em))

    assignments = [
        ("ASG-01", "POS-CMO-SEC", "PER-01", "2025-05-01", "G.O.(Rt) No. 112/2025"),
        ("ASG-02", "POS-COLL-MDU", "PER-02", "2025-08-15", "G.O.(Rt) No. 418/2025"),
        ("ASG-03", "POS-NODAL-MAWS-MDU", "PER-03", "2025-03-10", "G.O.(Rt) No. 201/2025"),
        ("ASG-04", "POS-FIELD-MAWS-MDU", "PER-04", "2025-06-01", "Proc. 88/TWAD/2025"),
        ("ASG-05", "POS-NODAL-HWY-CBE", "PER-05", "2025-04-01", "G.O.(Rt) No. 244/2025"),
        ("ASG-06", "POS-NODAL-HFW-CHN", "PER-06", "2025-07-01", "G.O.(Rt) No. 319/2025"),
    ]
    for aid, pos, per, sdate, go_ref in assignments:
        db.add(PositionAssignment(id=aid, position_id=pos, person_id=per, start_date=sdate, go_order_ref=go_ref))
    db.flush()

    # 4. Demo Users across all RBAC Roles
    demo_users = [
        ("USR-CIT-VER", "Anitha Subramanian", "Citizen #4821", "XXXXXX9012", "9840019012", "AADHAAR_EKYC", hash_salted("VID-9840019012"), "CITIZEN_VERIFIED", "TN-MDU", None, None),
        ("USR-CIT-REG", "Prakash Rajendran", "Citizen #1092", "XXXXXX4411", "9840014411", "MOBILE_OTP", None, "CITIZEN_REGISTERED", "TN-CBE", None, None),
        ("USR-NODAL", "Er. M. Senthil Kumar (Nodal Officer)", None, "XXXXXX3003", "9444030003", "OFFICIAL_SSO", hash_salted("OFF-NODAL-01"), "NODAL_OFFICER", "TN-MDU", "DEPT-MAWS", "POS-NODAL-MAWS-MDU"),
        ("USR-DPMU", "Lakshmi Narayanan (DPMU Admin)", None, "XXXXXX6001", "9444060001", "OFFICIAL_SSO", hash_salted("OFF-DPMU-01"), "DEPT_ADMIN_DPMU", "TN-CHN", "DEPT-ITDS", None),
        ("USR-CADM", "Aravindhan K (Content Admin - Draft)", None, "XXXXXX6003", "9444060003", "OFFICIAL_SSO", hash_salted("OFF-CADM-01"), "CONTENT_ADMIN", "TN-CHN", "DEPT-ITDS", None),
        ("USR-MOD", "Deepa Sundaram (AI Moderator)", None, "XXXXXX6002", "9444060002", "OFFICIAL_SSO", hash_salted("OFF-MOD-01"), "AI_MODERATOR", "TN-CHN", "DEPT-MM", None),
        ("USR-COLL", "Tmt. S. Meenakshi, IAS (Collector)", None, "XXXXXX2002", "9444020002", "OFFICIAL_SSO", hash_salted("OFF-COLL-01"), "DISTRICT_COLLECTOR", "TN-MDU", "DEPT-REV", "POS-COLL-MDU"),
        ("USR-EXEC", "Thiru. R. Karthikeyan, IAS (CMO)", None, "XXXXXX0001", "9444010001", "OFFICIAL_SSO", hash_salted("OFF-CMO-01"), "EXECUTIVE_VIEWER", None, "DEPT-MM", "POS-CMO-SEC"),
        ("USR-LA", "Under Secretary, Legislative Assembly", None, "XXXXXX7001", "9444070001", "OFFICIAL_SSO", hash_salted("OFF-LA-01"), "LA_SECRETARIAT", "TN-CHN", "DEPT-MM", None),
        ("USR-ADMIN", "State Nodal Super Admin (TNeGA)", None, "XXXXXX9999", "9444099999", "OFFICIAL_SSO", hash_salted("OFF-ADMIN-01"), "SUPER_ADMIN", "TN-CHN", "DEPT-ITDS", None),
    ]
    for uid, name, alias, mm, raw_m, prov, kyc, role, dist, dept, pos in demo_users:
        db.add(
            User(
                id=uid, full_name=name, display_alias=alias, mobile_masked=mm,
                mobile_hash=hash_salted(raw_m), auth_provider=prov,
                kyc_verified_hash=kyc, role=role, district_id=dist,
                department_id=dept, position_id=pos,
            )
        )
    db.flush()

    # 5. Government Orders (Active + Superseded for RAG & Data Hygiene)
    gos = [
        ("GO-31-2026", "G.O.(Ms) No. 31", "DEPT-ITDS", "Establishment of Vetri Tamil Nadu & Makkal Arangam Dual Civic Platform", "வெற்றி தமிழ்நாடு மற்றும் மக்கள் அரங்கம் தளம் அமைத்தல்", "2026-11-24", "ACTIVE", None,
         "Establishes Vetri Tamil Nadu and Makkal Arangam with 10,000 signature Government consideration, 5,00,000 signature Legislative Assembly 1-day discussion, 1-year project auto-archive, and AI/NLP bilingual moderation."),
        ("GO-142-2025", "G.O.(Ms) No. 142", "DEPT-MAWS", "Combined Drinking Water Supply Quality & OHT Commissioning SLA Norms", "கூட்டுக் குடிநீர் திட்டம் மற்றும் மேல்நிலைத் தொட்டி செயல்பாட்டு விதிகள்", "2025-07-18", "ACTIVE", None,
         "Mandates TWAD Board and Municipal Corporations to commission overhead tanks within 30 days of trial run and publish weekly water-quality test logs."),
        ("GO-88-2025", "G.O.(Ms) No. 88", "DEPT-HWY", "Highways Corridor Safety Audit & Utility Shifting Inter-Departmental Protocol", "நெடுஞ்சாலை பாதுகாப்பு தணிக்கை மற்றும் மின் கம்பம் மாற்றுதல் வழிகாட்டுதல்", "2025-04-12", "ACTIVE", None,
         "Requires joint inspection by Highways, TANGEDCO, and Forest Dept within 15 days for stalled urban road widening packages."),
        ("GO-19-2021", "G.O.(Ms) No. 19 (Superseded)", "DEPT-MAWS", "Legacy Urban Water Tariff & Grievance Redressal Guidelines 2021", "பழைய நகர்ப்புற குடிநீர் வழிகாட்டுதல் 2021", "2021-02-10", "SUPERSEDED", "GO-142-2025",
         "Superseded by G.O.(Ms) No. 142/2025."),
    ]
    for gid, num, dept, ten, tta, dt, st, sup, summ in gos:
        db.add(
            GODocument(
                id=gid, go_number=num, department_id=dept, title_en=ten, title_ta=tta,
                issued_date=dt, status=st, superseded_by_go_id=sup,
                summary_en=summ, full_text=f"{num} — {ten}. {summ}",
                pdf_url=f"/api/v1/vetri/gos/{gid}",
            )
        )
        db.add(
            DocumentChunk(
                id=f"CHK-{gid}", source_type="GO", source_id=gid, chunk_index=0,
                language="en", content=f"{num}: {ten}. {tta or ''}. {summ}",
                metadata_json=json.dumps({"go_number": num, "status": st, "department_id": dept}),
                is_active=(st == "ACTIVE"),
            )
        )

    # 6. Schemes
    schemes = [
        ("SCH-WATER-01", "TN-CWSS-2026", "DEPT-MAWS", "Kalaignar Urban & Rural Combined Drinking Water Mission", "கலைஞர் நகர்ப்புற மற்றும் ஊரக கூட்டுக் குடிநீர் திட்டம்",
         "24x7 metered safe drinking water infrastructure, overhead tanks, and pipeline modernization across TN districts.",
         "தமிழ்நாடு முழுவதும் பாதுகாப்பான குடிநீர் குழாய் மற்றும் மேல்நிலை நீர்த்தேக்கத் தொட்டி நவீனமயமாக்கல்.",
         ["drinking_water", "civic"], 1450.0, "ACTIVE", "G.O.(Ms) No. 142"),
        ("SCH-HWY-01", "CM-RDP-2026", "DEPT-HWY", "Chief Minister's Road Development Programme (CMRDP)", "முதல்வரின் சாலை மேம்பாட்டுத் திட்டம்",
         "Four-laning, bypass bridges, and stormwater drainage on high-density state highways.",
         "மாநில நெடுஞ்சாலைகளில் நான்கு வழிச் சாலை, மேம்பாலம் மற்றும் மழைநீர் வடிகால் மேம்பாடு.",
         ["roads", "transport"], 2200.0, "ACTIVE", "G.O.(Ms) No. 88"),
        ("SCH-HFW-01", "MTM-2026", "DEPT-HFW", "Makkalai Thedi Maruthuvam & Urban PHC Upgrade", "மக்களைத் தேடி மருத்துவம் மற்றும் நகர்ப்புற ஆரம்ப சுகாதார நிலைய மேம்பாடு",
         "Doorstep chronic-care medicine delivery and 24x7 upgraded Primary Health Centres.",
         "வீடு தேடி மருந்து வழங்கல் மற்றும் 24 மணி நேர ஆரம்ப சுகாதார நிலைய மேம்பாடு.",
         ["health"], 980.0, "ACTIVE", "G.O.(Ms) No. 31"),
        ("SCH-SED-01", "ILLAM-EDU-2026", "DEPT-SED", "Smart Classroom & Government School Infrastructure Upgrade", "அரசுப் பள்ளி திறன் வகுப்பறை மற்றும் கட்டமைப்பு மேம்பாடு",
         "Hi-tech STEM labs, sanitation blocks, and compound walls across Government Higher Secondary Schools.",
         "அரசு மேல்நிலைப் பள்ளிகளில் திறன் வகுப்பறை, ஆய்வகம் மற்றும் அடிப்படை வசதிகள்.",
         ["education"], 1120.0, "ACTIVE", "G.O.(Ms) No. 31"),
    ]
    for sid, code, dept, ten, tta, den, dta, tags, bud, st, go_ref in schemes:
        db.add(
            Scheme(
                id=sid, code=code, department_id=dept, title_en=ten, title_ta=tta,
                description_en=den, description_ta=dta, life_event_tags_json=json.dumps(tags),
                budget_crore=bud, status=st, go_reference=go_ref,
            )
        )
    db.flush()

    # 7. Projects (Including Budget-vs-Rating Gap, Ongoing, Completed <1yr, and Completed >365d AUTO-ARCHIVED)
    projects = [
        # High-budget project with low citizen rating (triggers BUDGET_VS_RATING gap)
        ("VTN-PRJ-2026-001", "SCH-WATER-01", "DEPT-MAWS", ["DEPT-REV"], "POS-NODAL-MAWS-MDU", "POS-FIELD-MAWS-MDU", "TN-MDU", "Madurai North", "Madurai North",
         "Madurai North Combined Drinking Water OHT & Pipeline Phase-II", "மதுரை வடக்கு கூட்டுக் குடிநீர் மேல்நிலைத் தொட்டி மற்றும் குழாய் திட்டம் கட்டம்-II",
         "Construction of 18 LL overhead tank and 42 km distribution mains serving 14 wards in Madurai North.",
         "மதுரை வடக்கு 14 வார்டுகளுக்கு 18 லட்சம் லிட்டர் மேல்நிலை நீர்த்தேக்கத் தொட்டி மற்றும் 42 கி.மீ குழாய் இணைப்பு.",
         "TWAD Board", 480_000_000, 450_000_000, 92.0, 64.0, "2025-01-15", "2026-09-30", None, "ONGOING", 9.951, 78.132, 1.9, 18, 12, 46),
        # Highways corridor with Forest/Utility co-owner bottleneck
        ("VTN-PRJ-2026-002", "SCH-HWY-01", "DEPT-HWY", ["DEPT-REV"], "POS-NODAL-HWY-CBE", "POS-FIELD-HWY-CBE", "TN-CBE", "Coimbatore North", "Kavundampalayam",
         "Avinashi–Neelambur Elevated Corridor & Stormwater Drain", "அவிநாசி–நீலாம்பூர் உயர்மட்ட சாலை மற்றும் மழைநீர் வடிகால்",
         "6.4 km elevated arterial corridor widening with pedestrian subways and flood-proof drains.",
         "6.4 கி.மீ உயர்மட்ட சாலை விரிவாக்கம் மற்றும் மழைநீர் வடிகால் அமைப்பு.",
         "TN Highways Wing", 1_650_000_000, 1_500_000_000, 74.0, 58.0, "2024-11-01", "2026-12-31", None, "ONGOING", 11.045, 77.052, 2.3, 24, 31, 49),
        # Well-rated active Health project
        ("VTN-PRJ-2026-003", "SCH-HFW-01", "DEPT-HFW", [], "POS-NODAL-HFW-CHN", None, "TN-CHN", "Mylapore", "Mylapore",
         "Chennai Urban 24x7 Diagnostic & Maternal PHC Modernization", "சென்னை நகர்ப்புற 24 மணி நேர ஆரம்ப சுகாதார நிலைய நவீனமயமாக்கல்",
         "Upgraded lab diagnostics, digital ECG, and maternal emergency wing across 12 urban PHCs.",
         "12 நகர்ப்புற ஆரம்ப சுகாதார நிலையங்களில் நவீன பரிசோதனை மற்றும் மகப்பேறு அவசரப் பிரிவு.",
         "TNMSC", 180_000_000, 180_000_000, 88.0, 86.0, "2025-03-01", "2026-12-20", None, "ONGOING", 13.033, 80.268, 4.5, 41, 89, 7),
        # Recently completed (<1 year) — still open for citizen evaluation
        ("VTN-PRJ-2026-004", "SCH-SED-01", "DEPT-SED", [], "POS-NODAL-SED-VACANT", None, "TN-TRY", "Srirangam", "Srirangam",
         "Tiruchirappalli Government Schools Hi-Tech STEM Lab Rollout", "திருச்சி அரசுப் பள்ளிகள் உயர்தொழில்நுட்ப ஆய்வகத் திட்டம்",
         "35 Government Higher Secondary Schools equipped with broadband robotics and science labs.",
         "35 அரசு மேல்நிலைப் பள்ளிகளில் அறிவியல் மற்றும் ரோபாட்டிக்ஸ் ஆய்வகங்கள்.",
         "Samagra Shiksha TN", 95_000_000, 95_000_000, 100.0, 100.0, "2025-01-10", "2026-04-30", _iso_days_ago(140), "COMPLETED", 10.856, 78.693, 4.2, 22, 64, 9),
        # Completed >365 days ago -> AUTO-ARCHIVED (Read-Only per G.O.(Ms) No. 31)
        ("VTN-PRJ-2024-099", "SCH-HWY-01", "DEPT-HWY", [], "POS-NODAL-HWY-CBE", None, "TN-TNJ", "Thanjavur", "Thanjavur",
         "Thanjavur Ring Road Phase-I Strengthening (2024)", "தஞ்சாவூர் சுற்றுச்சாலை கட்டம்-I வலுப்படுத்தல் (2024)",
         "Completed 18 km bituminous strengthening and LED street-lighting along Thanjavur Ring Road.",
         "தஞ்சாவூர் சுற்றுச்சாலை 18 கி.மீ தார்ச்சாலை மற்றும் எல்.இ.டி தெருவிளக்குப் பணிகள்.",
         "TN Highways Wing", 240_000_000, 240_000_000, 100.0, 100.0, "2023-06-01", "2025-08-15", _iso_days_ago(420), "ARCHIVED", 10.787, 79.137, 4.1, 35, 72, 11),
    ]
    for (
        pid, sid, dept, co_depts, nodal, field, dist, taluk, const,
        ten, tta, sen, sta, agency, est, sanc, fin, phy, sd, ed, comp, st,
        lat, lng, avg_r, r_cnt, sup, opp
    ) in projects:
        db.add(
            Project(
                id=pid, scheme_id=sid, department_id=dept, co_owner_dept_ids_json=json.dumps(co_depts),
                nodal_position_id=nodal, field_position_id=field, district_id=dist,
                taluk=taluk, constituency=const, title_en=ten, title_ta=tta,
                summary_en=sen, summary_ta=sta, implementing_agency=agency,
                est_cost_inr=est, sanctioned_amount_inr=sanc,
                financial_progress_pct=fin, physical_progress_pct=phy,
                start_date=sd, expected_end_date=ed, completed_at=comp,
                archived_at=_iso_days_ago(55) if st == "ARCHIVED" else None,
                status=st, geo_lat=lat, geo_lng=lng,
                avg_rating=avg_r, rating_count=r_cnt, support_count=sup, oppose_count=opp,
            )
        )
    db.flush()

    # Assets (4th tier)
    db.add_all([
        Asset(id="AST-001", project_id="VTN-PRJ-2026-001", asset_type="WATER_TANK", name_en="Sellur 18 LL Overhead Tank", name_ta="செல்லூர் 18 லட்சம் லிட்டர் மேல்நிலைத் தொட்டி", condition_status="UNDER_CONSTRUCTION"),
        Asset(id="AST-002", project_id="VTN-PRJ-2026-001", asset_type="PIPELINE", name_en="K.Pudur–Sellur 42km Main Line", name_ta="கே.புதூர்–செல்லூர் 42 கி.மீ பிரதான குழாய்", condition_status="CRITICAL"),
        Asset(id="AST-003", project_id="VTN-PRJ-2026-002", asset_type="ROAD", name_en="Avinashi Km 12–18 Elevated Deck", name_ta="அவிநாசி கி.மீ 12–18 உயர்மட்டப் பாலம்", condition_status="UNDER_CONSTRUCTION"),
        Asset(id="AST-004", project_id="VTN-PRJ-2026-003", asset_type="PHC", name_en="Mylapore Upgraded 24x7 Urban PHC", name_ta="மயிலாப்பூர் 24 மணி நேர ஆரம்ப சுகாதார நிலையம்", condition_status="GOOD"),
    ])

    # e-Services (KYG Consolidation — includes 1 referencing superseded G.O. for Data Hygiene Scanner)
    db.add_all([
        GovService(id="SRV-001", department_id="DEPT-MAWS", title_en="New Drinking Water Tap Connection", title_ta="புதிய குடிநீர் குழாய் இணைப்பு", life_event_category="drinking_water", sla_days=15, linked_go_id="GO-19-2021"),
        GovService(id="SRV-002", department_id="DEPT-REV", title_en="Community / Nativity / Income Certificate", title_ta="சாதி / இருப்பிட / வருமான சான்றிதழ்", life_event_category="certificates", sla_days=7, linked_go_id="GO-31-2026"),
        GovService(id="SRV-003", department_id="DEPT-HFW", title_en="Makkalai Thedi Maruthuvam Home Registration", title_ta="மக்களைத் தேடி மருத்துவம் இல்லப் பதிவு", life_event_category="health", sla_days=5, linked_go_id="GO-31-2026"),
        GovService(id="SRV-004", department_id="DEPT-HWY", title_en="Road Safety & Drainage Fault Report", title_ta="சாலை பாதுகாப்பு மற்றும் வடிகால் புகார்", life_event_category="roads", sla_days=10, linked_go_id="GO-88-2025"),
    ])

    # 8. SLA Configurations
    db.add_all([
        SLAConfiguration(id="SLA-DEFAULT", department_id=None, category=None, first_response_days=3, resolution_days=15, tier1_10k_response_days=15),
        SLAConfiguration(id="SLA-MAWS", department_id="DEPT-MAWS", category="Drinking Water", first_response_days=2, resolution_days=10, tier1_10k_response_days=10),
        SLAConfiguration(id="SLA-HWY", department_id="DEPT-HWY", category="Roads & Highways", first_response_days=3, resolution_days=15, tier1_10k_response_days=15),
    ])

    # 9. Root-Cause Clusters
    db.add_all([
        RootCauseCluster(
            id="CLU-MDU-WATER", district_id="TN-MDU", department_id="DEPT-MAWS",
            linked_project_id="VTN-PRJ-2026-001", blocker_tag="OHT_COMMISSIONING_DELAY",
            title_en="38 Madurai North water demands converge on uncommissioned Sellur OHT (92% funds released, valve & power feeder pending)",
            title_ta="மதுரை வடக்கு 38 குடிநீர் கோரிக்கைகள் செல்லூர் மேல்நிலைத் தொட்டி செயல்பாட்டு தாமதத்துடன் தொடர்புடையவை",
            member_demand_count=38, total_signatures=11420, status="OPEN",
        ),
        RootCauseCluster(
            id="CLU-CBE-HWY", district_id="TN-CBE", department_id="DEPT-HWY",
            linked_project_id="VTN-PRJ-2026-002", blocker_tag="UTILITY_SHIFTING_NOC",
            title_en="22 Avinashi corridor flood/traffic demands blocked by pending TANGEDCO utility shifting & drainage NOC",
            title_ta="அவிநாசி சாலை 22 போக்குவரத்து புகார்கள் மின்கம்பம் மாற்றுதல் அனுமதி தாமதத்தால் தேக்கம்",
            member_demand_count=22, total_signatures=10250, status="DIRECTIVE_ISSUED",
        ),
    ])

    # 10. Makkal Arangam Petitions & Demands
    # Includes: (a) 9,999 signatures -> next sign crosses 10K Tier-1 LIVE!
    #           (b) 499,999 signatures -> next sign crosses 5L Tier-2 Assembly LIVE!
    #           (c) Already breached SLA + Disputed/Reopened ATR
    demands = [
        ("DEM-001", "MA-2026-000101", "USR-CIT-VER", False, "FORUM_PETITION", "Drinking Water", "VTN-PRJ-2026-001", "DEPT-MAWS", "POS-NODAL-MAWS-MDU", "TN-MDU", "Madurai North",
         "Immediate Commissioning of Sellur 18LL Overhead Tank & Daily Water Supply",
         "Despite 92% budget utilization on Madurai North Combined Drinking Water Phase-II, wards 12–25 receive water only once in 5 days due to uncommissioned Sellur OHT.",
         "Commission Sellur OHT within 15 days and publish daily ward-level supply schedule.",
         "en", "CLU-MDU-WATER", 9999, "NONE", "APPROVED", "ACTION_IN_PROGRESS", 88.0, _iso_days_ago(2), True, 1),
        ("DEM-002", "MA-2026-000102", "USR-CIT-VER", False, "FORUM_PETITION", "Roads & Highways", "VTN-PRJ-2026-002", "DEPT-HWY", "POS-NODAL-HWY-CBE", "TN-CBE", "Coimbatore North",
         "Expedite Avinashi–Neelambur Stormwater Drain & Safe Service Lanes Before Monsoon",
         "Ongoing elevated corridor construction without completed stormwater drains causes severe waterlogging and 45-minute commuter delays daily.",
         "Complete utility shifting with TANGEDCO and open flood-free service lanes within 30 days.",
         "en", "CLU-CBE-HWY", 12450, "TIER_1_10K_GOVT", "APPROVED", "AWAITING_SENIOR_APPROVAL", 82.0, _iso_days_ahead(1), False, 0),
        ("DEM-003", "MA-2026-000103", "USR-CIT-VER", False, "FORUM_PETITION", "Education & Youth", None, "DEPT-SED", "POS-NODAL-SED-VACANT", "TN-CHN", "Statewide",
         "Statewide Bilingual AI & Digital Literacy Curriculum + Lab Maintenance Charter in All Govt Schools",
         "Citizens across 38 districts request a dedicated Legislative Assembly debate to mandate permanent lab technicians and Tamil-English AI literacy in all Government Higher Secondary Schools.",
         "1-Day Legislative Assembly discussion and G.O. sanctioning dedicated STEM lab technicians statewide.",
         "en", None, 499999, "TIER_1_10K_GOVT", "APPROVED", "UNDER_REVIEW", 94.0, _iso_days_ahead(3), False, 0),
        ("DEM-004", "MA-2026-000104", "USR-CIT-REG", True, "GRIEVANCE", "Drinking Water", None, "DEPT-MAWS", "POS-NODAL-MAWS-MDU", "TN-RMD", "Paramakudi",
         "Severe Drinking Water Coverage Gap in 8 Ramanathapuram Coastal Hamlets",
         "No active combined water supply pipeline project covers 8 coastal hamlets in Paramakudi; residents rely on private tankers daily.",
         "Sanction pipeline extension under Kalaignar Combined Drinking Water Mission.",
         "en", None, 1840, "NONE", "APPROVED", "ASSIGNED", 76.0, _iso_days_ago(4), True, 0),
        ("DEM-005", "MA-2026-000105", "USR-CIT-VER", False, "SUGGESTION", "Health", "VTN-PRJ-2026-003", "DEPT-HFW", "POS-NODAL-HFW-CHN", "TN-CHN", "Mylapore",
         "Extend Evening Outpatient Diagnostic Hours at Upgraded Urban PHCs Till 8 PM",
         "Working daily-wage citizens benefit greatly from upgraded urban PHCs; extending lab sample collection till 8 PM will double utilization.",
         "Pilot 8 PM diagnostic shift across 12 Chennai urban PHCs.",
         "en", None, 620, "NONE", "APPROVED", "ATR_PUBLISHED", 42.0, _iso_days_ahead(9), False, 0),
    ]
    for (
        did, tid, auth, pseudo, stype, cat, lproj, dept, pos, dist, taluk,
        title, body, outc, lang, clu, sigs, tier, mod_st, life_st, prio, sla_due, breached, reopens
    ) in demands:
        db.add(
            DemandOrPetition(
                id=did, tracking_id=tid, author_id=auth, is_pseudonymous_public=pseudo,
                submission_type=stype, category=cat, linked_project_id=lproj,
                department_id=dept, assigned_position_id=pos, district_id=dist, taluk=taluk,
                title=title, body=body, desired_outcome=outc, language=lang,
                normalized_en=f"{title}. {body}", root_cause_cluster_id=clu,
                signature_count=sigs, escalation_tier=tier, moderation_status=mod_st,
                lifecycle_status=life_st, priority_score=prio, sla_due_at=sla_due,
                sla_breached=breached, reopen_count=reopens,
                created_at=_iso_days_ago(6), updated_at=_iso_days_ago(0),
            )
        )
        db.add(
            SubmissionStatusHistory(
                id=f"HIST-{did}-1", demand_id=did, from_status="SUBMITTED",
                to_status=life_st, actor_user_id=auth, remarks="Initial routing via Vetri Linking Layer",
                changed_at=_iso_days_ago(5),
            )
        )
    db.flush()

    # Sample published ATRs (1 disputed/reopened on DEM-001, 1 positive on DEM-005)
    db.add_all([
        ActionTakenReport(
            id="ATR-001", demand_id="DEM-001", nodal_officer_id="USR-NODAL", position_id="POS-NODAL-MAWS-MDU",
            summary_en="Valve inspection scheduled; tanker supply arranged temporarily.",
            summary_ta="வால்வு ஆய்வு திட்டமிடப்பட்டுள்ளது; தற்காலிக டேங்கர் குடிநீர் வழங்கப்பட்டது.",
            evidence_summary="Inspection Memo #441 (no commissioning date provided).",
            ai_draft_assisted=False, citizen_verification_status="DISPUTED",
            citizen_dispute_reason="Water still not restored to wards 14–18; no concrete commissioning date.",
            published_at=_iso_days_ago(3),
        ),
        ActionTakenReport(
            id="ATR-002", demand_id="DEM-005", nodal_officer_id="USR-NODAL", position_id="POS-NODAL-HFW-CHN",
            summary_en="Directorate of Public Health approved pilot extended diagnostic hours (7 AM – 8 PM) across 6 Chennai urban PHCs starting next month.",
            summary_ta="சென்னையில் 6 நகர்ப்புற ஆரம்ப சுகாதார நிலையங்களில் காலை 7 முதல் இரவு 8 மணி வரை பரிசோதனை நேரம் நீட்டிக்கப்பட்டுள்ளது.",
            evidence_summary="DPH Circular No. 892/2026 attached.",
            ai_draft_assisted=True, citizen_verification_status="PENDING",
            published_at=_iso_days_ago(1),
        ),
    ])

    # Sample Vetri TN Feedback & Comments
    db.add_all([
        FeedbackComment(
            id="FB-001", target_type="PROJECT", target_id="VTN-PRJ-2026-001", author_id="USR-CIT-VER",
            stance="OPPOSE", rating_overall=2, rating_quality=2, rating_timeliness=1, rating_accessibility=2,
            body="92% funds spent on paper, yet Sellur overhead tank is not supplying daily water. Need immediate field audit.",
            language="en", sentiment="NEGATIVE", sentiment_score=-0.78, moderation_status="APPROVED",
        ),
        FeedbackComment(
            id="FB-002", target_type="PROJECT", target_id="VTN-PRJ-2026-003", author_id="USR-CIT-VER",
            stance="SUPPORT", rating_overall=5, rating_quality=5, rating_timeliness=4, rating_accessibility=5,
            body="மயிலாப்பூர் நகர்ப்புற ஆரம்ப சுகாதார நிலையத்தில் டிஜிட்டல் இசிஜி மற்றும் இலவச பரிசோதனை மிகச்சிறப்பாக உள்ளது.",
            language="ta", sentiment="POSITIVE", sentiment_score=0.91, moderation_status="APPROVED",
        ),
    ])

    # Sample HITL Moderation Queue item
    db.add(
        ModerationResult(
            id="MOD-HITL-001", entity_type="COMMENT", entity_id="FB-001",
            model_name="vetri-bilingual-guard-v1", prompt_version="art19-v1.0",
            detected_language="en", decision="HITL_HOLD", reason_code="BORDERLINE_TONE_REVIEW",
            confidence_score=0.62, appeal_status="NONE",
        )
    )

    # Sample Executive Directive (7-stage closure loop)
    db.add(
        Directive(
            id="DIR-001", directive_code="DIR-2026-0014", source_type="CLUSTER", source_id="CLU-CBE-HWY",
            issued_by_position_id="POS-CMO-SEC", assigned_position_id="POS-NODAL-HWY-CBE",
            title="Joint Highways–TANGEDCO Utility Shifting Clearance for Avinashi Drain",
            action_required="Conduct joint site inspection with TANGEDCO Superintending Engineer and submit signed shifting schedule within 72 hours.",
            evidence_required="Joint signed minutes + geo-tagged site clearance photos.",
            stage="MILESTONE_IN_PROGRESS", due_date=_iso_days_ahead(2), readiness_status="PENDING_INPUT",
        )
    )

    # Sample Escalation
    db.add(
        Escalation(
            id="ESC-001", demand_id="DEM-002", escalation_type="TIER_1_10K",
            from_position_id="POS-NODAL-HWY-CBE", to_position_id="POS-CMO-SEC",
            signature_snapshot=10000, notes="Crossed 10,000 verified citizen signatures — auto-queued for formal Govt consideration.",
        )
    )

    # Sample Notification
    db.add(
        Notification(
            id="NOTIF-001", user_id="USR-CIT-VER", channel="IN_APP",
            title_en="Official ATR Published on Your Suggestion (MA-2026-000105)",
            title_ta="உங்கள் பரிந்துரைக்கு அதிகாரப்பூர்வ நடவடிக்கை அறிக்கை (ATR) வெளியிடப்பட்டது",
            body_en="Chennai Urban PHC extended hours pilot approved. Please verify resolution.",
            body_ta="சென்னை நகர்ப்புற சுகாதார நிலைய நேர நீட்டிப்பு அங்கீகரிக்கப்பட்டது.",
            deep_link="/makkal/DEM-005", dedup_key="atr-DEM-005-USR-CIT-VER",
        )
    )

    # Sample Data Quality Exceptions
    db.add_all([
        DataQualityException(
            id="DQE-001", exception_type="GHOST_VACANCY", entity_type="POSITION", entity_id="POS-NODAL-SED-VACANT",
            description="Nodal Position 'Chief Educational Officer, Ramanathapuram' is marked VACANT with active linked demands.",
        ),
        DataQualityException(
            id="DQE-002", exception_type="SUPERSEDED_GO", entity_type="SERVICE", entity_id="SRV-001",
            description="Active e-Service 'New Drinking Water Tap Connection' still cites superseded G.O.(Ms) No. 19 (2021) instead of G.O.(Ms) No. 142 (2025).",
        ),
    ])

    # Sample DPMU CMS Content Page
    db.add(
        ContentPage(
            id="CMS-001", department_id="DEPT-ITDS", slug="go-ms-31-citizen-charter",
            title_en="G.O.(Ms) No. 31 Citizen Participation Charter",
            title_ta="அரசாணை எண். 31 மக்கள் பங்கேற்பு சாசனம்",
            body_en="Citizens can track projects on Vetri Tamil Nadu, raise linked demands on Makkal Arangam, trigger Government consideration at 10,000 signatures, and trigger a 1-day Legislative Assembly debate at 5,00,000 signatures.",
            body_ta="குடிமக்கள் வெற்றி தமிழ்நாடு தளத்தில் திட்டங்களை கண்காணிக்கவும், மக்கள் அரங்கத்தில் கோரிக்கை வைக்கவும், 10,000 கையொப்பங்களில் அரசு பரிசீலனை மற்றும் 5,00,000 கையொப்பங்களில் சட்டமன்ற விவாதத்தைத் தூண்டவும் முடியும்.",
            workflow_status="PUBLISHED", version=1, updated_by="USR-DPMU",
        )
    )

    # Seed Feature Flags (all gated off by default per BRD §11.7)
    from app.models.entities import (
        ContentPageVersion,
        CrossDepartmentCase,
        DataSource,
        DecisionRecord,
        EvidenceRecord,
        FeatureFlag,
    )

    flags = [
        ("GUEST_SUBMISSION_ENABLED", False, "Allow unauthenticated guest submissions (default OFF per GO anti-anonymity)"),
        ("AADHAAR_EKYC_ENABLED", False, "Enable live UIDAI Aadhaar e-KYC gateway (non-Aadhaar fallback active when OFF)"),
        ("EMAIL_ENABLED", False, "Enable outbound email notifications"),
        ("WHATSAPP_ENABLED", False, "Enable WhatsApp Business notifications (pending GoTN approval)"),
        ("ASSEMBLY_EXPORT_ENABLED", False, "Enable 5-Lakh petition export to Legislative Assembly Secretariat"),
    ]
    for k, v, desc in flags:
        db.add(FeatureFlag(key=k, value=v, description=desc, changed_by="SYSTEM"))

    # Seed Evidence Provenance (E1-E6), Cross-Dept Blocker Case, Decision Register, Data Sources & CMS Version
    db.add(
        EvidenceRecord(
            id="EVD-001", entity_type="PROJECT", entity_id="VTN-PRJ-2026-001",
            evidence_class="E2", source_dept="TWAD Board / MAWS", source_ref="TWAD-PRG-2026-Q3-MDU",
            verified_at=_iso_days_ago(4), integrity_hash=hash_salted("TWAD-PRG-2026-Q3-MDU"),
        )
    )
    db.add(
        CrossDepartmentCase(
            id="XDC-001",
            title="Avinashi–Neelambur Stormwater Drain & TANGEDCO Utility Shifting Blocker",
            lead_department_id="DEPT-HWY",
            lead_position_id="POS-NODAL-HWY-CBE",
            supporting_dept_ids_json=json.dumps(["DEPT-REV", "DEPT-MAWS"]),
            blocker_summary="14 HT electric poles and 2 stormwater culverts require joint TANGEDCO + Revenue clearance before monsoon.",
            recovery_plan="Joint site inspection on Monday; 15-day shifting schedule per G.O.(Ms) No. 88.",
            escalation_level="SECRETARY",
            status="OPEN",
        )
    )
    db.add(
        DecisionRecord(
            id="DEC-001",
            meeting_ref="CS-REVIEW-2026-W49",
            authority_position_id="POS-CMO-SEC",
            issue="Sellur 18LL Overhead Tank uncommissioned despite 92% financial progress",
            decision="Direct TWAD Nodal Officer & Madurai Collector to complete valve testing and publish commissioning date within 7 days.",
            conditions="Geo-tagged field verification mandatory before closing linked Makkal Arangam demands.",
            next_review_date=_iso_days_ahead(7),
            linked_directive_id="DIR-001",
        )
    )
    db.add_all([
        DataSource(id="DS-TWAD", system_name="TWAD Water Works MIS", department_id="DEPT-MAWS", steward_name="DD Statistics, MAWS", frequency="DAILY", last_success_at=_iso_days_ago(1), record_count=1420, status="HEALTHY"),
        DataSource(id="DS-HWY", system_name="TN Highways Project Tracker", department_id="DEPT-HWY", steward_name="SE Planning, Highways", frequency="WEEKLY", last_success_at=_iso_days_ago(19), record_count=840, status="DELAYED"),
        DataSource(id="DS-SED", system_name="EMIS School Lab Inventory", department_id="DEPT-SED", steward_name="State EMIS Coordinator", frequency="MONTHLY", last_success_at=_iso_days_ago(45), record_count=0, status="FAILED"),
    ])
    db.add(
        ContentPageVersion(
            id="CMSV-001", page_id="CMS-001", version=1,
            title_en="G.O.(Ms) No. 31 Citizen Participation Charter",
            title_ta="அரசாணை எண். 31 மக்கள் பங்கேற்பு சாசனம்",
            body_en="Citizens can track projects on Vetri Tamil Nadu, raise linked demands on Makkal Arangam, trigger Government consideration at 10,000 signatures, and trigger a 1-day Legislative Assembly debate at 5,00,000 signatures.",
            body_ta="குடிமக்கள் வெற்றி தமிழ்நாடு தளத்தில் திட்டங்களை கண்காணிக்கவும், மக்கள் அரங்கத்தில் கோரிக்கை வைக்கவும், 10,000 கையொப்பங்களில் அரசு பரிசீலனை மற்றும் 5,00,000 கையொப்பங்களில் சட்டமன்ற விவாதத்தைத் தூண்டவும் முடியும்.",
            saved_by="USR-DPMU",
        )
    )

    # Mark all seeded entities is_demo=True for strict production provenance safety
    for model_cls in (Department, Position, Person, Scheme, Project, Asset, GovService, GODocument, DemandOrPetition):
        db.query(model_cls).update({"is_demo": True})

    db.commit()
    rebuild_fts5(db)
