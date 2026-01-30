
export type AcademicStage = 'None' | 'Bachelor' | 'Master Student' | 'PhD Student' | 'Shennan Student' | 'PostDoc' | 'Lecturer' | 'AssocProf' | 'Professor' | 'Academician';
export type AcademicDegree = 'None' | 'Bachelor' | 'Master' | 'PhD';

// New Career Types
export type CareerPath = 'None' | 'Civil' | 'Corporate' | 'Freelance';

// 0: Intern, 1: Junior, 2: Senior, 3: Manager, 4: Director, -1: Layoff/Unemployed
export enum JobTier {
  Layoff = -1,
  Intern = 0,
  Junior = 1,
  Senior = 2,
  Manager = 3,
  Director = 4,
  CTO = 5
}

// 0: Clerk, 1: SectionChief, 2: DivisionDirector, 3: BureauDirector, 4: Minister
export enum CivilRank {
  Clerk = 0,          // 科员
  SectionChief = 1,   // 科长 (乡镇长)
  DivisionDirector = 2, // 处长 (县长)
  BureauDirector = 3, // 厅局级 (市长/厅长)
  Minister = 4        // 省部级
}

export type CareerRole = 
  | 'None' 
  | 'Unemployed' 
  | 'Delivery Rider' 
  | 'Clerk' // 科员
  | 'Section Chief' // 科长
  | 'Division Director' // 处长
  | 'Junior Engineer' 
  | 'Senior Engineer' 
  | 'Expert' 
  | 'CTO'
  | string; // Allow dynamic strings

export interface AcademicState {
  degree: AcademicDegree;
  currentYear: number;
  maxYears: number; // Hard limit before expulsion
  publications: number;
  researchPoints: number; // 科研点数 (Float 1 decimal)
  advisorFavor: number;   // When Student: 导师好感. When Mentor: 学生情绪 (Student Sanity)
}

export type CompanyType = 'Startup' | 'BigTech' | 'Outsource' | 'None';
export type IndustryTrend = 'Boom' | 'Stable' | 'Bust'; // New

export interface CareerState {
  path: CareerPath;
  role: CareerRole;
  tier: JobTier;      // 职级 (企业)
  civilRank: CivilRank; // 职级 (体制内)
  salary: number;     // 年薪 (万)
  assets: number;     // 总资产 (万)
  experience: number; // 工龄
  isUnemployed: boolean;
  // Civil Specific
  politicalCapital: number; // 政治资本/人脉
  corruption: number;       // 腐败/风险值 (0-100)
  hasCriminalRecord: boolean; // 犯罪记录 (影响再就业)
  // Corporate 2.0
  companyType: CompanyType;
  stockOptions: number; // 期权 (Paper money)
  industryTrend: IndustryTrend;
  stress: number;
}

export interface PlayerAttributes {
  gpa: number;
  english: number; // 0: Fail, 1: Pass, 2: CET-6 High, 3: TOEFL/IELTS God
  internships: number;
  research: number;
  hasTopPaper: boolean; 
  hasDelayedUndergrad: boolean;
  // Academic Attributes
  reputation: number; // 0 - 1000
  academicStage: AcademicStage;
  academic: AcademicState;
  hasPartner: boolean; // New: For Shennan line
  // Career Attributes
  career: CareerState;
}

export interface GameSettings {
  showProbability: boolean;
}

export interface LifeLogEntry {
  age: number;
  text: string;
  type: 'normal' | 'success' | 'fail' | 'sacrifice' | 'death' | 'achievement';
}

export interface Player {
  age: number;
  iq: number;
  lifespan: number;
  isAlive: boolean;
  deathReason?: string; // New: For handling specific death scenarios like Lab Murder
  attributes: PlayerAttributes;
  settings: GameSettings;
  // Life Review
  lifeLog: LifeLogEntry[];
  totalSacrificed: number;
}

// --- Event System Types ---

export type EventEffectType = 
  | 'none' 
  | 'start_master' 
  | 'start_phd_direct' 
  | 'start_phd_normal' 
  | 'academic_year_pass' 
  | 'phd_expulsion' 
  | 'master_expulsion' 
  | 'master_graduate' 
  | 'phd_graduate' 
  | 'gain_reputation_small' 
  | 'gain_reputation_medium'
  | 'gain_reputation_large' 
  | 'gain_internship'
  | 'become_lecturer'
  | 'become_professor' 
  | 'become_academician'
  | 'switch_to_civil_talent'  // Logic: High bonus for PhD
  | 'civil_entry' // Normal entry
  | 'lecturer_rot'
  | 'corporate_layoff'
  // Corporate Effects 2.0
  | 'join_startup'
  | 'join_bigtech'
  | 'join_outsource'
  | 'startup_sprint'      // High risk, high stock potential
  | 'startup_coast'       // Low risk
  | 'startup_ipo'         // The Jackpot
  | 'startup_bankrupt'    // The Crash
  | 'bigtech_work_cow'    // Stable
  | 'bigtech_work_new'    // High risk/reward project
  | 'bigtech_politics'    // PPT logic
  | 'bigtech_layoff_check' // Random layoff
  | 'headhunt_expert'     // Academic -> Corp High Tier
  | 'civil_parachute'     // Civil -> Corp High Tier
  | 'corporate_35_crisis' // Forced Age Check
  | 'join_gig_worker'     // Flexible
  // Civil Effects
  | 'civil_year_work'      // 埋头苦干
  | 'civil_year_network'   // 酒局应酬
  | 'civil_year_corrupt'   // 权钱交易
  | 'civil_year_flat'      // 明哲保身
  | 'civil_investigation_pass' // 软着陆
  | 'civil_investigation_fail' // 铁窗泪
  | 'prison_release' // 刑满释放
  // Civil Random Events Effects
  | 'civil_alignment_success_boss'
  | 'civil_alignment_success_second'
  | 'civil_alignment_fail'
  | 'civil_alignment_neutral'
  | 'civil_secondment_go'
  | 'civil_secondment_stay'
  | 'civil_bribe_take'
  | 'civil_bribe_reject'
  // Shennan & Eureka Effects
  | 'enter_shennan'
  | 'shennan_life_partner' 
  | 'shennan_life_research' 
  | 'eureka_moment' 
  | 'master_delay' 
  | 'phd_delay' 
  // Academic Actions
  | 'master_research_normal'
  | 'phd_research_deep'
  | 'phd_work_boss'
  | 'undergrad_delay'
  | 'master_balance'
  // Mentor / Post-PhD Effects
  | 'start_postdoc'
  | 'start_tenure_track'
  | 'postdoc_year_pass' 
  | 'tenure_year_pass'  
  | 'mentor_push_student' 
  | 'mentor_guide_research' 
  | 'mentor_networking' 
  // Academic Random Events
  | 'academic_visit_go'
  | 'academic_visit_stay'
  | 'academic_cite_comply'
  | 'academic_cite_refuse'
  | 'academic_disaster_blame'
  | 'academic_disaster_pay';

export interface EventOption {
  id: string;
  label: string;
  description?: string;
  baseChance: number; 
  successText: string;
  failText: string;
  // Event Chaining
  nextEventIdSuccess?: string; 
  nextEventIdFail?: string;
  effect?: EventEffectType; 
  failEffect?: EventEffectType; 
  reqReputation?: number; 
  reqAge?: number; 
  maxAge?: number;
  forbidCriminalRecord?: boolean; 
  reqResearchPoints?: number; 
  reqAdvisorFavor?: number; 
  isGrind?: boolean; // Anti-Grind Easter Egg Flag
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  options: EventOption[];
}
