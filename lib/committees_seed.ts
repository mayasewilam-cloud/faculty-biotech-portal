export interface FacultyCommittee {
  id: number;
  code: string;
  name: string;
  name_ar: string;
  category: 'statutory' | 'standing' | 'council' | 'delegation' | 'accreditation' | 'quality_assurance';
  decree_ref: string;
  chair_id: number;
  chair_name: string;
  chair_title: string;
  rapporteur_id: number;
  rapporteur_name: string;
  rapporteur_title: string;
  description: string;
  mandates: string[];
  pillar_code: string;
  pillar_name: string;
  icon: string;
  color: string;
  members: {
    user_id: number;
    name: string;
    title: string;
    role: string;
    department: string;
  }[];
}

export const OFFICIAL_FACULTY_COMMITTEES: FacultyCommittee[] = [
  {
    id: 1,
    code: 'QAAC',
    name: 'Accreditation & Quality Assurance Standing Committee',
    name_ar: 'لجنة الجودة والاعتماد الأكاديمي الدائمة',
    category: 'standing',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Statutory institutional committee tasked with driving NAQAAE national and international accreditation, institutional self-study reports, and learning outcome benchmarks across all biotechnology academic programs.',
    mandates: [],
    pillar_code: 'E',
    pillar_name: 'Quality Assurance & Institutional Accreditation',
    icon: '🎓',
    color: '#3b82f6',
    members: []
  },
  {
    id: 2,
    code: 'ECB',
    name: 'Examinations, Moderation & Control Board',
    name_ar: 'لجنة الامتحانات والمراجعة والكنترول المركزي',
    category: 'statutory',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official faculty statutory board responsible for exam security, question bank adherence, practical lab assessment timetables, double-marking protocols, and semester grading audit trails.',
    mandates: [],
    pillar_code: 'C',
    pillar_name: 'Academic Preparation & Examination Moderation',
    icon: '📝',
    color: '#10b981',
    members: []
  },
  {
    id: 3,
    code: 'LBSC',
    name: 'Laboratories, Research Stations & Biosafety Standing Committee',
    name_ar: 'لجنة المعامل والمحطات البحثية والسلامة الحيوية',
    category: 'standing',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official standing committee regulating laboratory safety, chemical waste containment, PCR and automated sequencer calibration logs, and hands-on laboratory infrastructure across Building G.',
    mandates: [],
    pillar_code: 'F',
    pillar_name: 'Laboratories & Practical Training Infrastructure',
    icon: '🧪',
    color: '#f59e0b',
    members: []
  },
  {
    id: 4,
    code: 'CSPC',
    name: 'Curriculum & Academic Study Plans Standing Committee',
    name_ar: 'لجنة المناهج والخطط الدراسية وتطوير البرامج',
    category: 'standing',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official faculty committee governing the review, benchmarking, and development of undergraduate biotechnology degree tracks, credit-hour distributions, and international equivalency standards.',
    mandates: [],
    pillar_code: 'B',
    pillar_name: 'Curriculum Benchmarking & Program Architecture',
    icon: '📚',
    color: '#8b5cf6',
    members: []
  },
  {
    id: 5,
    code: 'PSRC',
    name: 'Postgraduate Studies & Scientific Research Council',
    name_ar: 'مجلس الدراسات العليا والبحوث العلمية بالكلية',
    category: 'council',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official governance council overseeing Master and Doctoral candidate registrations, ethical research approvals, scientific publication incentives in Q1 journals, and biotechnology patent filings.',
    mandates: [],
    pillar_code: 'G',
    pillar_name: 'Scientific Research & Postgraduate Studies',
    icon: '🔬',
    color: '#ec4899',
    members: []
  },
  {
    id: 6,
    code: 'SAAC',
    name: 'Student Affairs & Academic Advising Standing Committee',
    name_ar: 'لجنة شؤون التعليم والطلاب والإرشاد الأكاديمي',
    category: 'standing',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official committee monitoring student academic standing, intervention plans for students on academic probation, lab section quotas, student scientific societies, and academic appeals.',
    mandates: [],
    pillar_code: 'D',
    pillar_name: 'Student Academic Advising & Support Services',
    icon: '👥',
    color: '#06b6d4',
    members: []
  },
  {
    id: 7,
    code: 'CSEDC',
    name: 'Community Service & Environmental Development Committee',
    name_ar: 'لجنة خدمة المجتمع وتنمية البيئة والتواصل المجتمعي',
    category: 'standing',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Official faculty committee managing industrial biotechnology internships, high school experimental days, environmental awareness seminars, and community biotechnology applications.',
    mandates: [],
    pillar_code: 'A',
    pillar_name: 'Planning, Outreach & Community Engagement',
    icon: '🌍',
    color: '#14b8a6',
    members: []
  },
  {
    id: 8,
    code: 'PDEC',
    name: 'Presidential Delegation Team',
    name_ar: 'فريق الوفود الرئاسية بالجامعة',
    category: 'delegation',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Faculty representatives who meet with the University President as official delegations. Members can declare their participation here to coordinate delegation briefings and presidential meeting records.',
    mandates: [],
    pillar_code: 'A',
    pillar_name: 'Executive Leadership & Presidential Coordination',
    icon: '🤝',
    color: '#8b5cf6',
    members: []
  },
  {
    id: 9,
    code: 'NAT',
    name: 'National Accreditation Team',
    name_ar: 'فريق الاعتماد القومي (NAQAAE)',
    category: 'accreditation',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'National Accreditation Team responsible for delivering accreditation awareness, self-study preparation, and compliance sessions to faculty staff and students.',
    mandates: [],
    pillar_code: 'E',
    pillar_name: 'National Accreditation & Institutional Compliance',
    icon: '🏅',
    color: '#2563eb',
    members: []
  },
  {
    id: 10,
    code: 'QAT',
    name: 'Quality Assurance Team',
    name_ar: 'فريق ضمان الجودة بالكلية',
    category: 'quality_assurance',
    decree_ref: '',
    chair_id: 0,
    chair_name: '',
    chair_title: '',
    rapporteur_id: 0,
    rapporteur_name: '',
    rapporteur_title: '',
    description: 'Quality Assurance Team responsible for delivering rubric design, ILO/CLO mapping, course file, and quality assurance training sessions to faculty staff and students.',
    mandates: [],
    pillar_code: 'B',
    pillar_name: 'Quality Assurance & Academic Standards',
    icon: '✅',
    color: '#10b981',
    members: []
  }
];
