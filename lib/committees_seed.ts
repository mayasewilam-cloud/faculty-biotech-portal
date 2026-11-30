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
    decree_ref: 'Faculty Council Decree #104 - Statutory NAQAAE Mandate',
    chair_id: 6496,
    chair_name: 'Prof. Dr. Gehan Safwat',
    chair_title: 'Dean of Faculty',
    rapporteur_id: 6591,
    rapporteur_name: 'Prof. Dr. Amr Ageez',
    rapporteur_title: 'Vice Dean for Academic Affairs',
    description: 'Statutory institutional committee tasked with driving NAQAAE national and international accreditation, institutional self-study reports, and learning outcome benchmarks across all biotechnology academic programs.',
    mandates: [
      'Comprehensive Course Learning Outcome (CLO) & Program Learning Outcome (PLO) matrix mapping',
      'Annual Institutional Self-Study Dossier compilation for NAQAAE accreditation renewal',
      'Quality audit on semester practical and theoretical examination blueprints',
      'Departmental quality assurance file reviews and continuous improvement action plans'
    ],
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
    decree_ref: 'Faculty Council Statutory Bylaw - Article 42',
    chair_id: 7065,
    chair_name: 'Prof. Dr. Ahmed Aref',
    chair_title: 'Head of Examination Control Board',
    rapporteur_id: 14237,
    rapporteur_name: 'Assoc. Prof. Dr. Mostafa El-Deeb',
    rapporteur_title: 'Control Board Secretary & Senior Examiner',
    description: 'Official faculty statutory board responsible for exam security, question bank adherence, practical lab assessment timetables, double-marking protocols, and semester grading audit trails.',
    mandates: [
      'Secured question bank deposition and sealed examination envelope protocols',
      'Mandatory double-marking (second marking) sample verification across passed scripts',
      'Midterm and final practical examination laboratory schedule orchestration',
      'Control board ledger audit and official grade ratification for the Faculty Board'
    ],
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
    decree_ref: 'University Biosafety & Lab Operations Standard - Decree #88',
    chair_id: 13480,
    chair_name: 'Prof. Dr. Khaled El-Din',
    chair_title: 'Director of Central Research Labs',
    rapporteur_id: 6835,
    rapporteur_name: 'Assoc. Prof. Dr. Sherif Shawky',
    rapporteur_title: 'Senior Biosafety Officer',
    description: 'Official standing committee regulating laboratory safety, chemical waste containment, PCR and automated sequencer calibration logs, and hands-on laboratory infrastructure across Building G.',
    mandates: [
      'Biosafety Level 1 and Level 2 laboratory containment certification and compliance',
      'Routine autoclave, electrophoresis station, and PCR thermocycler calibration audits',
      'Hazardous biochemical waste disposal protocol enforcement',
      'Teaching assistant and research assistant laboratory safety orientation and licensing'
    ],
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
    decree_ref: 'Academic Council Charter - Article 18',
    chair_id: 14191,
    chair_name: 'Prof. Dr. Rania Amer',
    chair_title: 'Senior Professor of Molecular Biology',
    rapporteur_id: 13537,
    rapporteur_name: 'Assoc. Prof. Dr. Nehal Fahmy',
    rapporteur_title: 'Head of Curriculum Development',
    description: 'Official faculty committee governing the review, benchmarking, and development of undergraduate biotechnology degree tracks, credit-hour distributions, and international equivalency standards.',
    mandates: [
      'Periodic review and modern updates to molecular genetics, bioinformatics, and plant tissue curricula',
      'Integration of modern biotechnology industry competencies and computational genomics',
      'Course prerequisite structure monitoring and syllabus modernization',
      'Validation of practical-to-theoretical contact hour ratios across all semesters'
    ],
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
    decree_ref: 'University Research Board Mandate #54',
    chair_id: 6496,
    chair_name: 'Prof. Dr. Gehan Safwat',
    chair_title: 'Dean of Faculty',
    rapporteur_id: 13480,
    rapporteur_name: 'Prof. Dr. Khaled El-Din',
    rapporteur_title: 'Research Committee Secretary',
    description: 'Official governance council overseeing Master and Doctoral candidate registrations, ethical research approvals, scientific publication incentives in Q1 journals, and biotechnology patent filings.',
    mandates: [
      'Dissertation defense board approvals and external examiner appointments',
      'Review of biotechnology research protocols for institutional bioethics clearance',
      'Allocation of faculty competitive research seed funds and equipment utilization grants',
      'Tracking faculty peer-reviewed publication metrics in international high-impact journals'
    ],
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
    decree_ref: 'Faculty Student By-Laws - Resolution #31',
    chair_id: 6591,
    chair_name: 'Prof. Dr. Amr Ageez',
    chair_title: 'Vice Dean for Academic Affairs',
    rapporteur_id: 6417,
    rapporteur_name: 'Dr. Tamer Salem',
    rapporteur_title: 'Chief Academic Advisor',
    description: 'Official committee monitoring student academic standing, intervention plans for students on academic probation, lab section quotas, student scientific societies, and academic appeals.',
    mandates: [
      'Proactive monitoring of student CGPA thresholds and academic warning interventions',
      'Adjudication of student petitions, excused absences, and practical lab makeup sessions',
      'Coordination of faculty advisors assigned to undergraduate cohorts',
      'Promotion of student scientific activities, biotechnology exhibitions, and conferences'
    ],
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
    decree_ref: 'University Social Engagement Statute #19',
    chair_id: 14237,
    chair_name: 'Assoc. Prof. Dr. Mostafa El-Deeb',
    chair_title: 'Associate Professor & Community Lead',
    rapporteur_id: 12698,
    rapporteur_name: 'Dr. Radwa Ahmed',
    rapporteur_title: 'Outreach & Internship Coordinator',
    description: 'Official faculty committee managing industrial biotechnology internships, high school experimental days, environmental awareness seminars, and community biotechnology applications.',
    mandates: [
      'Annual High School Students Experimental Day coordination and biotechnology outreach',
      'Industrial training and internship placement with pharmaceutical and biotechnology partners',
      'Environmental biosafety awareness workshops and local community health campaigns',
      'Alumni tracking, career fair participation, and graduate employability enhancement'
    ],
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
    decree_ref: 'Dean Executive Mandate - University Presidency Liaison',
    chair_id: 6496,
    chair_name: 'Prof. Dr. Gehan Safwat',
    chair_title: 'Dean of Faculty',
    rapporteur_id: 6591,
    rapporteur_name: 'Prof. Dr. Amr Ageez',
    rapporteur_title: 'Vice Dean for Academic Affairs',
    description: 'Faculty representatives who meet with the University President as official delegations. Members can declare their participation here to coordinate delegation briefings and presidential meeting records.',
    mandates: [
      'Represent the Faculty of Biotechnology in official meetings with the University President',
      'Prepare pre-presidential briefing dossiers and post-presidential action follow-ups',
      'Coordinate strategic faculty proposals and executive approvals with University leadership'
    ],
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
    decree_ref: 'NAQAAE Institutional & Program Accreditation Mandate',
    chair_id: 6496,
    chair_name: 'Prof. Dr. Gehan Safwat',
    chair_title: 'Dean of Faculty',
    rapporteur_id: 6591,
    rapporteur_name: 'Prof. Dr. Amr Ageez',
    rapporteur_title: 'Vice Dean for Academic Affairs',
    description: 'National Accreditation Team responsible for delivering accreditation awareness, self-study preparation, and compliance sessions to faculty staff and students.',
    mandates: [
      'Deliver National Accreditation (NAQAAE) orientation and awareness sessions to staff and students',
      'Guide departments on accreditation standards, evidence files, and self-study documentation',
      'Track national accreditation readiness milestones and peer-review visits'
    ],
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
    decree_ref: 'Faculty Quality Assurance Unit Charter',
    chair_id: 6496,
    chair_name: 'Prof. Dr. Gehan Safwat',
    chair_title: 'Dean of Faculty',
    rapporteur_id: 6591,
    rapporteur_name: 'Prof. Dr. Amr Ageez',
    rapporteur_title: 'Vice Dean for Academic Affairs',
    description: 'Quality Assurance Team responsible for delivering rubric design, ILO/CLO mapping, course file, and quality assurance training sessions to faculty staff and students.',
    mandates: [
      'Deliver Quality Assurance training, rubric design, and course specification sessions to people',
      'Support faculty with ILO/CLO alignment, exam blueprints, and continuous improvement reports',
      'Publish session materials and official records of QA briefings'
    ],
    pillar_code: 'B',
    pillar_name: 'Quality Assurance & Academic Standards',
    icon: '✅',
    color: '#10b981',
    members: []
  }
];
