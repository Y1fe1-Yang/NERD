
import { Player, PlayerAttributes, GameEvent, EventOption, EventEffectType, JobTier, CareerState, AcademicDegree, CivilRank, AcademicStage, CompanyType, IndustryTrend } from '../types';

/**
 * Box-Muller transform to generate normally distributed random numbers.
 */
const boxMuller = (mean: number, stdDev: number): number => {
  let u1 = 0, u2 = 0;
  while (u1 === 0) u1 = Math.random();
  while (u2 === 0) u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z0 * stdDev + mean;
};

const clamp = (val: number, min: number, max: number): number => {
  return Math.min(Math.max(val, min), max);
};

/**
 * Generates initial attributes.
 */
const generateAttributes = (iq: number): PlayerAttributes => {
  const baseGpa = 2.0 + (iq - 80) * 0.05;
  const effortNoise = Math.random() - 0.5;
  let gpa = clamp(baseGpa + effortNoise, 1.0, 4.0);
  gpa = Math.round(gpa * 100) / 100;

  const englishScore = (iq - 80) + (gpa * 15);
  let english = 0;
  if (englishScore > 90) english = 3;
  else if (englishScore > 65) english = 2;
  else if (englishScore > 35) english = 1;

  let research = 0;
  let hasTopPaper = false;
  if (gpa > 3.5 && Math.random() < 0.7) research = Math.floor(Math.random() * 2) + 1;
  else if (gpa > 3.0 && Math.random() < 0.3) research = 1;
  
  if (iq > 130 && Math.random() < 0.2) {
    research += 1;
    hasTopPaper = true;
  }

  let internRoll = Math.random(); 
  if (gpa > 3.7) internRoll -= 0.15;
  let internships = 0;
  if (internRoll > 0.8) internships = 3;
  else if (internRoll > 0.5) internships = 2;
  else if (internRoll > 0.2) internships = 1;

  return {
    gpa,
    english,
    internships,
    research,
    hasTopPaper,
    hasDelayedUndergrad: false,
    reputation: hasTopPaper ? 50 : 0, 
    academicStage: 'None',
    hasPartner: false,
    academic: {
      degree: 'Bachelor',
      currentYear: 0,
      maxYears: 0,
      publications: 0,
      researchPoints: 0,
      advisorFavor: 50 
    },
    career: {
      path: 'None',
      role: 'None',
      tier: JobTier.Intern,
      civilRank: CivilRank.Clerk,
      salary: 0,
      assets: 0,
      experience: 0,
      isUnemployed: true,
      politicalCapital: 0,
      corruption: 0,
      hasCriminalRecord: false,
      companyType: 'None',
      stockOptions: 0,
      industryTrend: 'Boom', // Default
      stress: 0
    }
  };
};

export const generatePlayer = (): Player => {
  const iq = Math.round(clamp(boxMuller(100, 15), 45, 145));
  const lifespan = Math.round(clamp(boxMuller(75, 10), 45, 105));
  const attributes = generateAttributes(iq);

  return {
    age: 21,
    iq,
    lifespan,
    isAlive: true,
    attributes,
    settings: {
        showProbability: false
    },
    lifeLog: [],
    totalSacrificed: 0
  };
};

// Enhanced Calculation with Modifiers
export const calculateSuccessRate = (player: Player, option: EventOption, costYears: number = 0): number => {
  const iq = player.iq;
  const baseChance = option.baseChance;
  
  let modifier = 0;
  
  // 1. IQ Modifier
  modifier += (iq - 100) * 0.5;
  
  // 2. Sacrifice Modifier
  modifier += costYears * (iq / 50.0);

  // 3. Corporate Entry Specific Modifiers (Resume Screening)
  if (option.id === 'join_bigtech' || option.id === 'join_startup') {
      // GPA Bonus
      if (player.attributes.gpa > 3.5) modifier += 10;
      else if (player.attributes.gpa < 3.0) modifier -= 10;

      // Internship Bonus (Crucial for Corporate)
      if (player.attributes.internships > 0) modifier += 20;
      
      // Industry Trend Penalty
      if (player.attributes.career.industryTrend === 'Bust') modifier -= 20; // Hiring Freeze
      if (player.attributes.career.industryTrend === 'Boom') modifier += 10;
  }

  // 4. Civil Service Specific
  if (option.id === 'civil_service') {
      if (player.attributes.english >= 2) modifier += 5;
  }

  // 5. Age Penalty for Entry Level Jobs
  if ((option.id === 'join_bigtech' || option.id === 'join_startup') && player.age > 30) {
      modifier -= (player.age - 30) * 5; // -5% per year after 30 for entry level
  }

  return Math.min(Math.max(baseChance + modifier, 0), 99);
};

export const checkSuccess = (finalChance: number): boolean => {
  return Math.random() * 100 < finalChance;
};

export const getProbabilityLabel = (chance: number, showExact: boolean): string => {
    if (showExact) return `(${Math.round(chance)}%)`;
    if (chance >= 90) return '(十拿九稳)';
    if (chance >= 70) return '(胜券在握)';
    if (chance >= 50) return '(五五开)';
    if (chance >= 30) return '(颇具挑战)';
    if (chance >= 10) return '(九死一生)';
    return '(希望渺茫)';
};

export const getLifeStatus = (lifespan: number): string => {
    if (lifespan > 80) return "老当益壮";
    if (lifespan > 60) return "精神矍铄";
    if (lifespan > 40) return "正值壮年";
    if (lifespan > 20) return "身体尚可";
    if (lifespan > 10) return "略显疲态";
    return "风烛残年";
};

// --- Helper Functions ---

export const checkAcademicEligibility = (gpa: number): 1 | 2 | 3 => {
    if (gpa >= 3.6) return 1; 
    if (gpa >= 3.0) return 2; 
    return 3;                 
};

export const calculatePhdApplicationChance = (player: Player, baseChance: number): number => {
    const rp = player.attributes.academic.researchPoints;
    const surplus = Math.max(0, rp - 5.0); 
    return Math.min(99, baseChance + (surplus * 10));
}

export const getRandomAcademicEventId = (stage: AcademicStage): string | null => {
    const events: string[] = [];
    events.push('academic_event_citation');
    const isMentor = ['PostDoc', 'Lecturer', 'AssocProf', 'Professor', 'Academician'].includes(stage);
    
    if (isMentor) {
        events.push('academic_event_disaster');
        if (stage !== 'PostDoc') {
            events.push('academic_event_visit');
        }
    }
    if (events.length === 0) return null;
    return events[Math.floor(Math.random() * events.length)];
};

export const getJobTitle = (tier: JobTier): string => {
    switch (tier) {
        case JobTier.Layoff: return '失业 / 灵活就业';
        case JobTier.Intern: return '实习生 / 试用期';
        case JobTier.Junior: return '初级工程师 (P5)';
        case JobTier.Senior: return '高级工程师 (P6/P7)';
        case JobTier.Manager: return '技术专家 / 经理 (P8)';
        case JobTier.Director: return '总监 (P9)';
        case JobTier.CTO: return '首席技术官 (CTO)';
        default: return '打工人';
    }
};

export const getCivilTitle = (rank: CivilRank): string => {
    switch (rank) {
        case CivilRank.Clerk: return '科员 (Clerk)';
        case CivilRank.SectionChief: return '科长 / 乡镇长 (Section Chief)';
        case CivilRank.DivisionDirector: return '处长 / 县长 (Division Director)';
        case CivilRank.BureauDirector: return '厅局级 / 市长 (Bureau Director)';
        case CivilRank.Minister: return '省部级 / 封疆大吏 (Minister)';
        default: return '公务员';
    }
}

export const getBaseSalary = (tier: JobTier, companyType: CompanyType): number => {
    let multiplier = 1.0;
    if (companyType === 'BigTech') multiplier = 1.5;
    if (companyType === 'Startup') multiplier = 0.8; // Low base, high stock
    if (companyType === 'Outsource') multiplier = 0.6;

    switch (tier) {
        case JobTier.Layoff: return 0;
        case JobTier.Intern: return 10 * multiplier;
        case JobTier.Junior: return 25 * multiplier;
        case JobTier.Senior: return 50 * multiplier;
        case JobTier.Manager: return 80 * multiplier;
        case JobTier.Director: return 150 * multiplier;
        case JobTier.CTO: return 300 * multiplier;
        default: return 10;
    }
};

export const getCivilBaseSalary = (rank: CivilRank): number => {
    switch (rank) {
        case CivilRank.Clerk: return 12;
        case CivilRank.SectionChief: return 18;
        case CivilRank.DivisionDirector: return 25;
        case CivilRank.BureauDirector: return 35;
        case CivilRank.Minister: return 50;
        default: return 12;
    }
}

export const getRandomCivilEventId = (): string => {
    const events = ['civil_event_alignment', 'civil_event_secondment', 'civil_event_bribe'];
    return events[Math.floor(Math.random() * events.length)];
};

export const generateIndustryTrend = (): IndustryTrend => {
    const rand = Math.random();
    if (rand < 0.2) return 'Bust';
    if (rand < 0.6) return 'Stable';
    return 'Boom';
}

// --- Effect Logic ---

export const applyEventEffect = (player: Player, effect?: EventEffectType): Player => {
  if (!effect || effect === 'none') return player;

  const newAttrs = { ...player.attributes };
  const newAcademic = { ...newAttrs.academic };
  const newCareer = { ...newAttrs.career };
  let newLifespan = player.lifespan;
  let newAge = player.age;
  let newIsAlive = player.isAlive;
  let newDeathReason = player.deathReason;

  if ((newCareer.path === 'Corporate' || newCareer.path === 'Civil') && !newCareer.isUnemployed && effect.includes('_year_')) {
      newCareer.experience += 1;
      
      // Randomize Industry Trend every 3 years
      if (newCareer.path === 'Corporate' && newCareer.experience % 3 === 0) {
          newCareer.industryTrend = generateIndustryTrend();
      }
  }

  // --- CORPORATE 2.0 LOGIC HELPERS ---
  const handleCorporateLayoffCheck = (riskModifier: number) => {
      let baseRisk = 0.05; // 5% base
      if (newCareer.industryTrend === 'Bust') baseRisk += 0.15;
      if (newCareer.industryTrend === 'Boom') baseRisk -= 0.03;
      if (newCareer.companyType === 'Startup') baseRisk += 0.10;
      if (newCareer.companyType === 'Outsource') baseRisk += 0.20;

      // The 35 Year Wall
      if (newAge >= 35 && newCareer.tier < JobTier.Manager) {
          baseRisk += 0.30; // Massive penalty
      }

      const totalRisk = clamp(baseRisk + riskModifier, 0, 0.9);
      if (Math.random() < totalRisk) {
          newCareer.isUnemployed = true;
          newCareer.role = 'Unemployed';
          newCareer.tier = JobTier.Layoff;
          newCareer.salary = 0;
          newCareer.path = 'None'; // Kicked out
          // Reset Stocks if not vested
          if (newCareer.companyType === 'Startup') {
              newCareer.stockOptions = 0; // Bankrupt or left before IPO
          }
      }
  };

  const handleStockGrant = (amount: number) => {
      if (newCareer.companyType === 'Startup' || newCareer.companyType === 'BigTech') {
          newCareer.stockOptions += amount;
      }
  };

  // EUREKA MECHANIC
  const handleEurekaCheck = (bonusType: 'small' | 'large' | 'mentor') => {
      let chance = 0.05;
      if (bonusType === 'mentor' && newAcademic.advisorFavor > 80) {
          chance = 0.40;
      }
      if (Math.random() < chance) {
          newAttrs.reputation += bonusType === 'mentor' ? 50 : 200;
          newAcademic.publications += 5; 
          newAcademic.researchPoints += bonusType === 'mentor' ? 10 : 20; 
          newLifespan += 2; 
          newAttrs.hasTopPaper = true;
          return true;
      }
      return false;
  };

  // Promotion Checks
  const checkPostDocPromotion = () => {
      if (newAcademic.currentYear >= 2) {
          if (newAcademic.researchPoints > 15) {
              newAttrs.academicStage = 'Lecturer';
              newAcademic.currentYear = 0;
              newAcademic.researchPoints = 0; 
              newAcademic.advisorFavor = 50; 
              newAttrs.reputation += 100;
          } else {
              newAttrs.academicStage = 'None';
              newCareer.isUnemployed = true;
              newCareer.role = 'Unemployed';
              newCareer.tier = JobTier.Layoff;
          }
      }
  };

  const checkTenurePromotion = () => {
      if (newAcademic.currentYear >= 6) {
          if (newAcademic.researchPoints > 80) {
              newAttrs.academicStage = 'AssocProf';
              newAcademic.currentYear = 0;
              newAcademic.advisorFavor = 50; 
              newAttrs.reputation += 300;
              if (newAge < 38) newAttrs.reputation += 500; 
          } else {
              newAttrs.academicStage = 'None';
              newCareer.path = 'Corporate';
              newCareer.role = 'Expert'; 
              newCareer.tier = JobTier.Manager;
              newCareer.companyType = 'BigTech';
              newCareer.salary = getBaseSalary(JobTier.Manager, 'BigTech');
              newCareer.isUnemployed = false;
          }
      }
  };

  const updateTitles = () => {
      if (newAttrs.academicStage === 'AssocProf' && newAttrs.reputation > 800) {
           newAttrs.academicStage = 'Professor';
      }
  };

  const handleCivilPromotionCheck = () => {
      const age = player.age;
      const rank = newCareer.civilRank;
      const cap = newCareer.politicalCapital;
      
      let reqCap = 9999;
      let reqAgeLimit = 100;

      if (rank === CivilRank.Clerk) { reqCap = 50; reqAgeLimit = 35; }
      else if (rank === CivilRank.SectionChief) { reqCap = 150; reqAgeLimit = 45; }
      else if (rank === CivilRank.DivisionDirector) { reqCap = 400; reqAgeLimit = 55; }
      else if (rank === CivilRank.BureauDirector) { reqCap = 800; reqAgeLimit = 65; }

      if (age >= reqAgeLimit) {
          newCareer.politicalCapital = Math.max(0, newCareer.politicalCapital - 5);
          return; 
      }

      if (cap >= reqCap) {
          const nextRank = rank + 1;
          newCareer.civilRank = nextRank;
          newCareer.role = getCivilTitle(nextRank);
          newCareer.salary = getCivilBaseSalary(nextRank);
          newCareer.politicalCapital -= Math.floor(reqCap * 0.5); 
          newAttrs.reputation += 100;
      }
  };

  const handleCivilInvestigationCheck = () => {
      const riskChance = newCareer.corruption * 0.5; 
      const roll = Math.random() * 100;
      if (roll < riskChance) {
          newCareer.isUnemployed = true;
          newCareer.role = 'Prisoner'; 
          newCareer.assets = 0; 
          newCareer.corruption = 0; 
          newCareer.civilRank = CivilRank.Clerk; 
          newCareer.hasCriminalRecord = true; 
      }
  };

  switch (effect) {
    // Phase Starters
    case 'start_master':
      newAcademic.degree = 'Master';
      newAcademic.currentYear = 0;
      newAcademic.maxYears = 5; 
      newAcademic.publications = 0;
      newAcademic.researchPoints = 0;
      newAcademic.advisorFavor = 50;
      newAttrs.academicStage = 'Master Student'; 
      newCareer.role = 'None'; 
      break;
    case 'enter_shennan':
      newAcademic.degree = 'Master';
      newAcademic.currentYear = 0;
      newAcademic.maxYears = 3; 
      newAcademic.publications = 0;
      newAcademic.researchPoints = 0; 
      newAttrs.academicStage = 'Shennan Student'; 
      newCareer.role = 'None';
      break;
    case 'start_phd_direct':
      newAcademic.degree = 'PhD';
      newAcademic.currentYear = 0;
      newAcademic.maxYears = 8; 
      newAcademic.publications = 0;
      newAcademic.researchPoints = 0;
      newAcademic.advisorFavor = 50;
      newAttrs.academicStage = 'PhD Student';
      newAttrs.reputation += 20; 
      newCareer.role = 'None';
      break;
    case 'start_phd_normal':
      newAcademic.degree = 'PhD';
      newAcademic.currentYear = 0;
      newAcademic.maxYears = 8;
      newAcademic.publications = 0;
      newAcademic.researchPoints = 0;
      newAcademic.advisorFavor = 50;
      newAttrs.academicStage = 'PhD Student';
      newCareer.role = 'None';
      break;
    
    // Mentor / Academic Career Starters
    case 'start_postdoc':
        newAttrs.academicStage = 'PostDoc';
        newAcademic.currentYear = 0;
        newAcademic.researchPoints = 0;
        newAcademic.advisorFavor = 50; 
        newCareer.salary = 30; 
        newCareer.role = 'PostDoc Researcher';
        break;
    
    // Mentor Actions
    case 'mentor_push_student':
        newAcademic.currentYear += 1;
        newAcademic.researchPoints += 8; 
        newAcademic.advisorFavor = Math.max(0, newAcademic.advisorFavor - 25); 
        if (newAcademic.advisorFavor < 20) {
            if (Math.random() < 0.15) {
                newIsAlive = false;
                newDeathReason = "长期被压榨的博士生终于崩溃了。他在深夜走进你的办公室，手里拿着实验用的锤子... 你被物理消灭了。";
            }
        }
        if (newAttrs.academicStage === 'PostDoc') checkPostDocPromotion();
        if (newAttrs.academicStage === 'Lecturer') checkTenurePromotion();
        if (newAttrs.academicStage === 'AssocProf' || newAttrs.academicStage === 'Professor') updateTitles();
        break;

    case 'mentor_guide_research':
        newAcademic.currentYear += 1;
        newLifespan -= 1; 
        newAcademic.researchPoints += 3; 
        newAcademic.advisorFavor = Math.min(100, newAcademic.advisorFavor + 15); 
        handleEurekaCheck('mentor'); 
        if (newAttrs.academicStage === 'PostDoc') checkPostDocPromotion();
        if (newAttrs.academicStage === 'Lecturer') checkTenurePromotion();
        if (newAttrs.academicStage === 'AssocProf' || newAttrs.academicStage === 'Professor') updateTitles();
        break;

    case 'mentor_networking':
        newAcademic.currentYear += 1;
        newLifespan -= 2;
        newCareer.assets -= 5;
        newAttrs.reputation += 15;
        newAcademic.researchPoints += Math.random() * 20; 
        if (newAttrs.academicStage === 'PostDoc') checkPostDocPromotion();
        if (newAttrs.academicStage === 'Lecturer') checkTenurePromotion();
        if (newAttrs.academicStage === 'AssocProf' || newAttrs.academicStage === 'Professor') updateTitles();
        break;
    
    // Random Academic Events
    case 'academic_visit_go':
        newLifespan += 1;
        newAttrs.reputation += 20;
        newCareer.assets -= 5;
        break;
    case 'academic_visit_stay':
        newLifespan -= 1;
        newAcademic.researchPoints += 5;
        break;
    case 'academic_cite_comply':
        newAcademic.researchPoints += 5;
        newAttrs.reputation -= 5; 
        break;
    case 'academic_cite_refuse':
        newAttrs.reputation += 5;
        newLifespan -= 1;
        break;
    case 'academic_disaster_blame':
        newAcademic.advisorFavor = Math.max(0, newAcademic.advisorFavor - 50); 
        break;
    case 'academic_disaster_pay':
        newCareer.assets -= 20;
        newLifespan -= 1;
        newAcademic.advisorFavor += 10;
        break;

    // --- CORPORATE 2.0 ENTRIES ---
    case 'join_startup':
        newCareer.path = 'Corporate';
        newCareer.companyType = 'Startup';
        newCareer.tier = JobTier.Junior;
        newCareer.role = 'Startup Hacker';
        newCareer.salary = 15; // Low base
        newCareer.stockOptions = 500; // High hopes
        newCareer.isUnemployed = false;
        newAttrs.academicStage = 'None';
        break;
    case 'join_bigtech':
        newCareer.path = 'Corporate';
        newCareer.companyType = 'BigTech';
        newCareer.tier = JobTier.Junior;
        newCareer.role = 'Software Engineer (L3)';
        newCareer.salary = 40; // High base
        newCareer.stockOptions = 50;
        newCareer.isUnemployed = false;
        newAttrs.academicStage = 'None';
        break;
    case 'join_outsource':
        newCareer.path = 'Corporate';
        newCareer.companyType = 'Outsource';
        newCareer.tier = JobTier.Intern; // Hard to promote
        newCareer.role = 'Outsource Staff';
        newCareer.salary = 12;
        newCareer.stockOptions = 0;
        newCareer.isUnemployed = false;
        newAttrs.academicStage = 'None';
        break;
    case 'headhunt_expert':
        newCareer.path = 'Corporate';
        newCareer.companyType = 'BigTech';
        newCareer.tier = JobTier.Director;
        newCareer.role = 'Chief Scientist (P9)';
        newCareer.salary = 150;
        newCareer.stockOptions = 2000;
        newCareer.isUnemployed = false;
        newAttrs.academicStage = 'None';
        break;
    case 'civil_parachute':
        newCareer.path = 'Corporate';
        newCareer.companyType = 'BigTech';
        newCareer.tier = JobTier.Director;
        newCareer.role = 'VP of Gov Relations';
        newCareer.salary = 120;
        newCareer.stockOptions = 1000;
        newCareer.isUnemployed = false;
        newAttrs.academicStage = 'None';
        break;
    case 'join_gig_worker':
        newCareer.path = 'Freelance';
        newCareer.role = 'Delivery Rider';
        newCareer.tier = JobTier.Layoff;
        newCareer.salary = 8;
        newCareer.isUnemployed = false;
        break;
    
    // --- CORPORATE 2.0 LOOPS ---
    case 'startup_sprint':
        newLifespan -= 2;
        newCareer.assets += newCareer.salary;
        handleStockGrant(50); // Earn more stock
        if (Math.random() < 0.1) { // 10% chance to boost IPO value or trigger funding
             newCareer.stockOptions += 200; // Funding round
        }
        handleCorporateLayoffCheck(0.05); // High risk
        break;
    case 'startup_coast':
        newCareer.assets += newCareer.salary;
        handleCorporateLayoffCheck(0.15); // Company might run out of cash
        break;
    case 'startup_ipo':
        // Wealth Freedom
        const sharePrice = Math.random() * 0.5 + 0.1; // 0.1 to 0.6 per option
        const wealth = Math.floor(newCareer.stockOptions * sharePrice);
        newCareer.assets += wealth;
        newCareer.stockOptions = 0; // Vested
        newAttrs.reputation += 50;
        newCareer.tier = JobTier.CTO; // Post-IPO founder status
        break;
    case 'startup_bankrupt':
        newCareer.stockOptions = 0;
        newCareer.isUnemployed = true;
        newCareer.role = 'Unemployed';
        break;
        
    case 'bigtech_work_cow': // Stable
        newCareer.assets += newCareer.salary;
        handleCorporateLayoffCheck(-0.05); // Safe
        break;
    case 'bigtech_work_new': // Risk/Reward
        newCareer.assets += newCareer.salary;
        handleStockGrant(20);
        if (Math.random() < 0.3) {
            // Promo
            if (newCareer.tier < JobTier.Director) {
                newCareer.tier += 1;
                newCareer.role = getJobTitle(newCareer.tier);
                newCareer.salary = getBaseSalary(newCareer.tier, 'BigTech');
            }
        }
        handleCorporateLayoffCheck(0.10); // Project might get cut
        break;
    case 'bigtech_politics':
        newLifespan -= 1;
        newCareer.assets += newCareer.salary;
        handleCorporateLayoffCheck(-0.20); // Very safe
        break;
    case 'corporate_35_crisis':
        // This is a forced trigger logic usually, but if called as effect:
        newCareer.salary = Math.floor(newCareer.salary * 0.7); // Pay cut to stay
        newLifespan -= 1; // Humiliation
        break;


    // Civil Entries
    case 'civil_entry':
        newCareer.path = 'Civil';
        newCareer.civilRank = CivilRank.Clerk;
        newCareer.role = getCivilTitle(CivilRank.Clerk);
        newCareer.salary = getCivilBaseSalary(CivilRank.Clerk);
        newCareer.politicalCapital = 0;
        newCareer.corruption = 0;
        newAttrs.academicStage = 'None';
        break;
    case 'switch_to_civil_talent':
        newCareer.path = 'Civil';
        if (newAcademic.degree === 'PhD') {
            newCareer.civilRank = CivilRank.SectionChief;
            newCareer.politicalCapital = 40;
        } else {
            newCareer.civilRank = CivilRank.Clerk;
            newCareer.politicalCapital = 20;
        }
        newCareer.role = getCivilTitle(newCareer.civilRank);
        newCareer.salary = getCivilBaseSalary(newCareer.civilRank);
        newAttrs.academicStage = 'None';
        break;

    // Shennan Loop
    case 'shennan_life_partner':
        newAttrs.hasPartner = true;
        newLifespan += 1; 
        newAcademic.currentYear += 1;
        break;
    case 'shennan_life_research':
        newAcademic.publications += 1;
        newLifespan += 0.5; 
        newAcademic.currentYear += 1;
        break;

    // Academic Loop
    case 'master_research_normal':
        newAcademic.currentYear += 1;
        newLifespan -= 2; 
        newAcademic.researchPoints += 2.5 + Math.random() * 0.5;
        newAcademic.advisorFavor += Math.random() > 0.5 ? 2 : -2; 
        handleEurekaCheck('small');
        break;
    case 'master_balance':
        newAcademic.currentYear += 1;
        newLifespan -= 1;
        newAcademic.researchPoints += 1.7; 
        break;
    case 'undergrad_delay':
        newAge += 1;
        newLifespan -= 1;
        newAttrs.gpa = 2.7;
        newAttrs.hasDelayedUndergrad = true;
        break;
    case 'phd_research_deep':
        newAcademic.currentYear += 1;
        newLifespan -= 3; 
        newAcademic.researchPoints += 3.0 + Math.random() * 2;
        newAcademic.advisorFavor -= 5; 
        handleEurekaCheck('large');
        break;
    case 'phd_work_boss':
        newAcademic.currentYear += 1;
        newLifespan -= 1; 
        newAcademic.researchPoints += 0.1;
        newAcademic.advisorFavor += 15; 
        break;
    case 'eureka_moment':
        newAttrs.reputation += 300;
        newAcademic.publications += 5;
        newAcademic.researchPoints += 20;
        newLifespan += 2; 
        newAttrs.hasTopPaper = true;
        break;
    case 'master_delay':
    case 'phd_delay':
        newAcademic.currentYear += 1;
        newLifespan -= 2; 
        break;

    // Civil Loop
    case 'civil_year_work':
        newLifespan -= 1;
        newCareer.politicalCapital += 5;
        newCareer.corruption = Math.max(0, newCareer.corruption - 1);
        newCareer.assets += newCareer.salary;
        handleCivilPromotionCheck();
        handleCivilInvestigationCheck();
        break;
    case 'civil_year_network':
        newLifespan -= 3;
        newCareer.politicalCapital += 15;
        newCareer.corruption += 2;
        newCareer.assets += newCareer.salary - 2; 
        handleCivilPromotionCheck();
        handleCivilInvestigationCheck();
        break;
    case 'civil_year_corrupt':
        newCareer.politicalCapital += 30;
        newCareer.corruption += 15;
        newCareer.assets += newCareer.salary + 50; 
        handleCivilPromotionCheck();
        handleCivilInvestigationCheck();
        break;
    case 'civil_year_flat':
        newLifespan += 1;
        newCareer.politicalCapital = Math.max(0, newCareer.politicalCapital - 5);
        newCareer.corruption = Math.max(0, newCareer.corruption - 5); 
        newCareer.assets += newCareer.salary;
        handleCivilInvestigationCheck();
        break;
    
    // Civil Random
    case 'civil_alignment_success_boss':
        newCareer.politicalCapital += 50;
        break;
    case 'civil_alignment_success_second':
        newCareer.politicalCapital += 80;
        break;
    case 'civil_alignment_fail':
        newCareer.politicalCapital = 0; 
        break;
    case 'civil_alignment_neutral':
        newCareer.politicalCapital = Math.max(0, newCareer.politicalCapital - 10);
        break;
    case 'civil_secondment_go':
        newLifespan -= 3;
        newCareer.politicalCapital += 40;
        break;
    case 'civil_secondment_stay':
        newCareer.politicalCapital = Math.max(0, newCareer.politicalCapital - 5);
        break;
    case 'civil_bribe_take':
        newCareer.assets += 20;
        newCareer.corruption += 20;
        break;
    case 'civil_bribe_reject':
        newCareer.corruption = Math.max(0, newCareer.corruption - 5);
        break;
    case 'civil_investigation_pass':
        newCareer.corruption = Math.floor(newCareer.corruption / 2);
        newCareer.politicalCapital = 0; 
        newCareer.assets = Math.floor(newCareer.assets * 0.2); 
        break;
    case 'civil_investigation_fail':
        newCareer.isUnemployed = true;
        newCareer.role = 'Prisoner';
        newCareer.assets = 0;
        newCareer.hasCriminalRecord = true;
        break;
    case 'prison_release':
        newAge += 3;
        newLifespan -= 3;
        newCareer.isUnemployed = true;
        newCareer.role = 'Unemployed';
        newCareer.tier = JobTier.Layoff;
        break;

    // Progression
    case 'academic_year_pass':
      newAcademic.currentYear += 1;
      break;
    
    // Legacy Outcomes
    case 'master_expulsion':
        newAcademic.degree = 'Bachelor';
        newAcademic.currentYear = 0;
        newAcademic.maxYears = 0;
        newAttrs.academicStage = 'None';
        newCareer.path = 'Corporate';
        newCareer.role = 'Intern'; 
        newCareer.tier = JobTier.Intern;
        newCareer.salary = 10;
        newLifespan -= 5; 
        break;
    case 'phd_expulsion':
      newAcademic.degree = 'Master'; 
      newAcademic.currentYear = 0;
      newAcademic.maxYears = 0;
      newAttrs.academicStage = 'None';
      newCareer.path = 'Corporate'; 
      newCareer.role = 'Unemployed'; 
      newCareer.tier = JobTier.Layoff;
      newCareer.salary = 0; 
      newCareer.isUnemployed = true;
      newLifespan -= 5; 
      break;
    case 'corporate_layoff':
      newCareer.path = 'Corporate';
      newCareer.role = 'Delivery Rider';
      newCareer.tier = JobTier.Layoff;
      newCareer.salary = 0; 
      newCareer.isUnemployed = true;
      break;
    case 'master_graduate':
      newAcademic.degree = 'Master';
      break;
    case 'phd_graduate':
      newAcademic.degree = 'PhD';
      newAttrs.academicStage = 'None'; 
      newAttrs.reputation += 100;
      break;

    // Legacy Effects
    case 'gain_reputation_small':
      {
         const isEureka = handleEurekaCheck('small');
         if (!isEureka) {
             newAttrs.reputation += 50;
             newAcademic.publications += 1; 
         }
      }
      break;
    case 'become_lecturer':
      newAttrs.academicStage = 'Lecturer';
      newAttrs.reputation += 50;
      break;
    case 'become_professor':
      newAttrs.academicStage = 'Professor';
      newAttrs.reputation += 150;
      break;
    case 'become_academician':
      newAttrs.academicStage = 'Academician';
      newAttrs.reputation = 1000;
      break;
    case 'lecturer_rot':
      newAttrs.academicStage = 'Lecturer';
      newAttrs.reputation -= 20;
      break;
  }

  newAttrs.academic = newAcademic;
  newAttrs.career = newCareer;
  return { ...player, attributes: newAttrs, lifespan: newLifespan, age: newAge, isAlive: newIsAlive, deathReason: newDeathReason };
};

export const EVENTS: Record<string, GameEvent> = {
  'junior_choice': {
    id: 'junior_choice',
    title: '人生抉择',
    description: '大学本科毕业在即。你看着手中的简历，必须做出决定。是继续在象牙塔里深造，还是进入社会的大染缸？',
    options: [
      {
        id: 'enter_academic_path',
        label: '学术深造 (Academic Path)',
        description: '看看你的绩点(GPA)能申请到什么学校。',
        baseChance: 100,
        successText: '',
        failText: '',
        effect: 'none',
        nextEventIdSuccess: 'junior_choice', 
        nextEventIdFail: 'junior_choice'
      },
      {
        id: 'civil_service',
        label: '考公 (Civil Service)',
        description: '千军万马过独木桥，寻求一份稳定的体制内工作。(38岁截止)',
        baseChance: 5,
        maxAge: 38,
        successText: '【上岸】你成功在数千人中脱颖而出，获得了一份令人羡慕的体制内编制。',
        failText: '【落榜】行测的分数让你绝望，申论更是云里雾里。',
        effect: 'civil_entry',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'junior_choice'
      },
      {
        id: 'job_hunt',
        label: '找工作 (Corporate)',
        description: '直接进入社会。选择你的第一份工作。',
        baseChance: 100,
        successText: '【入职】你开始了打工人生。',
        failText: '',
        effect: 'none',
        nextEventIdSuccess: 'corporate_entry_choice',
        nextEventIdFail: 'junior_choice'
      }
    ]
  },
  
  // --- CORPORATE ENTRY & LOOPS ---
  'corporate_entry_choice': {
      id: 'corporate_entry_choice',
      title: '职场起点',
      description: '你拿到了几个不同类型的Offer。这决定了你未来的路是“富贵险中求”还是“温水煮青蛙”。',
      options: [
          {
              id: 'join_startup',
              label: '独角兽创业公司 (Startup)',
              description: '【高风险/期权】996，底薪一般，但承诺了大量期权。',
              baseChance: 40, // NERFED
              successText: '【入伙】CEO给你画了个大饼，你信了。',
              failText: '【被拒】由于缺乏经验，你没能通过面试。',
              effect: 'join_startup',
              nextEventIdSuccess: 'corporate_startup_loop',
              nextEventIdFail: 'corporate_job_hunt_fail'
          },
          {
              id: 'join_bigtech',
              label: '互联网大厂 (Big Tech)',
              description: '【稳定/内卷】高底薪，福利好，但面试极难。',
              baseChance: 30, // NERFED
              successText: '【工牌】你晒出了大厂工牌，朋友圈纷纷点赞。',
              failText: '【挂了】手撕红黑树没写出来。简历被挂。',
              effect: 'join_bigtech',
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_job_hunt_fail'
          },
          {
              id: 'join_outsource',
              label: '外包公司 (OD)',
              description: '【低起点】大厂外包，同工不同酬。',
              baseChance: 80,
              successText: '【外包】虽然没有正式编制，但好歹有份工作。',
              failText: '【被拒】连外包都没要你。',
              effect: 'join_outsource',
              nextEventIdSuccess: 'corporate_outsource_loop',
              nextEventIdFail: 'corporate_job_hunt_fail'
          }
      ]
  },

  'corporate_job_hunt_fail': {
      id: 'corporate_job_hunt_fail',
      title: '求职失利',
      description: '你的简历如石沉大海，或者在面试中被无情淘汰。社会给你上了第一课：这里不相信眼泪。',
      options: [
          {
              id: 'hunt_retry',
              label: '继续投递',
              description: '不甘心。海投简历。寿命-1。',
              baseChance: 50,
              successText: '【机会】终于有公司给了你面试机会。',
              failText: '【焦虑】依然没有回音。',
              effect: 'none',
              nextEventIdSuccess: 'corporate_entry_choice',
              nextEventIdFail: 'corporate_job_hunt_fail'
          },
          {
              id: 'hunt_lowball',
              label: '将就一下',
              description: '去外包或者小公司先干着。',
              baseChance: 100,
              successText: '【入职】先解决生存问题。',
              failText: '',
              effect: 'join_outsource',
              nextEventIdSuccess: 'corporate_outsource_loop',
              nextEventIdFail: 'corporate_outsource_loop'
          },
          {
              id: 'hunt_gap',
              label: 'Gap Year',
              description: '休息一年。逃避可耻但有用。寿命+1，年龄+1。',
              baseChance: 100,
              successText: '【调整】你花光了积蓄旅游了一圈。',
              failText: '',
              effect: 'undergrad_delay', // Reusing delay effect for age/life trade
              nextEventIdSuccess: 'corporate_entry_choice',
              nextEventIdFail: 'corporate_entry_choice'
          }
      ]
  },

  'corporate_startup_loop': {
      id: 'corporate_startup_loop',
      title: '创业维艰',
      description: '公司在生死线上挣扎。你要么财务自由，要么失业。',
      options: [
          {
              id: 'startup_sprint',
              label: '全员冲刺 (All-in)',
              description: '【燃烧生命】为了赶版本通宵达旦。寿命-2，增加期权价值。',
              baseChance: 70, // Nerfed from 90
              successText: '【上线】产品按时上线，投资人很满意。',
              failText: '【Bug】由于过于疲劳，上线出现了重大事故。',
              effect: 'startup_sprint',
              nextEventIdSuccess: 'corporate_startup_loop',
              nextEventIdFail: 'corporate_startup_loop',
              isGrind: true
          },
          {
              id: 'startup_coast',
              label: '按部就班',
              description: '【稳健】保存体力。但公司可能因为现金流断裂而倒闭。',
              baseChance: 80, // Nerfed
              successText: '【存活】公司又苟延残喘了一年。',
              failText: '【裁员】公司业务收缩，你被优化了。',
              effect: 'startup_coast',
              nextEventIdSuccess: 'corporate_startup_loop',
              nextEventIdFail: 'layoff_end'
          },
          {
              id: 'check_ipo',
              label: '期待上市 (IPO)',
              description: '【极低概率】公司敲钟，期权变现。',
              baseChance: 5,
              successText: '【财富自由】纳斯达克敲钟！你的期权变成了千万资产！',
              failText: '【梦碎】上市申请被驳回，或者C轮融资失败。',
              effect: 'startup_ipo',
              nextEventIdSuccess: 'legendary_end',
              nextEventIdFail: 'corporate_startup_loop'
          }
      ]
  },

  'corporate_bigtech_loop': {
      id: 'corporate_bigtech_loop',
      title: '大厂风云',
      description: '围城里的人想出去。你要面对KPI、361考核和复杂的办公室政治。',
      options: [
          {
              id: 'bigtech_core',
              label: '维护核心业务',
              description: '【现金牛】维护老代码。稳健，难晋升。',
              baseChance: 90, // Nerfed
              successText: '【安稳】没有任何事故，但也毫无亮点。',
              failText: '【背锅】老系统出了故障，你成了替罪羊。',
              effect: 'bigtech_work_cow',
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_bigtech_loop'
          },
          {
              id: 'bigtech_new',
              label: '转岗新业务 (AI/Web3)',
              description: '【高风险/高回报】风口项目。容易晋升，也容易整条线被裁。',
              baseChance: 50, // Nerfed
              successText: '【起飞】项目成了爆款，你升职加薪。',
              failText: '【试错】项目被砍，整个部门面临裁员风险。',
              effect: 'bigtech_work_new',
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_bigtech_loop',
              isGrind: true
          },
          {
              id: 'bigtech_ppt',
              label: '向上管理 (PPT)',
              description: '【政治】不写代码，只写汇报。寿命-1，极低裁员风险。',
              baseChance: 80, // Nerfed
              successText: '【汇报】老板对你的大局观非常欣赏。',
              failText: '【露馅】技术细节被问住了，场面尴尬。',
              effect: 'bigtech_politics',
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_bigtech_loop'
          }
      ]
  },
  
  'corporate_outsource_loop': {
      id: 'corporate_outsource_loop',
      title: '外包生涯',
      description: '没有任何福利，没有归属感。你时刻想转正，但机会渺茫。',
      options: [
          {
              id: 'outsource_work',
              label: '埋头苦干',
              description: '希望能被甲方看中。',
              baseChance: 90,
              successText: '【日结】又干了一年。',
              failText: '【清退】项目结束，外包团队解散。',
              effect: 'bigtech_work_cow', // Reuse stable logic
              nextEventIdSuccess: 'corporate_outsource_loop',
              nextEventIdFail: 'layoff_end'
          },
          {
              id: 'outsource_jump',
              label: '跳槽',
              description: '试图跳出外包圈。',
              baseChance: 15, // Nerfed hard
              successText: '【上岸】你终于拿到了一家正经公司的Offer。',
              failText: '【歧视】面试官看到你的外包经历，摇了摇头。',
              effect: 'join_bigtech', // Treat as joining tier 1
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_outsource_loop'
          }
      ]
  },
  'corporate_35_crisis': {
      id: 'corporate_35_crisis',
      title: '35岁危机',
      description: 'HR找你谈话了。公司架构调整，你所在的部门被合并了。你看着桌上的离职协议。',
      options: [
          {
              id: 'crisis_layoff',
              label: '接受N+1',
              description: '体面离开。',
              baseChance: 100,
              successText: '【失业】你抱着纸箱离开了奋斗了多年的大楼。',
              failText: '',
              effect: 'corporate_layoff',
              nextEventIdSuccess: 'layoff_end',
              nextEventIdFail: 'layoff_end'
          },
          {
              id: 'crisis_stay',
              label: '降薪留任',
              description: '【屈辱】薪资-30%，职级不变。',
              baseChance: 40,
              successText: '【苟住】你接受了侮辱性的条款，保住了工作。',
              failText: '【被裁】公司坚持要裁掉你。',
              effect: 'corporate_35_crisis', // Implements pay cut
              nextEventIdSuccess: 'corporate_bigtech_loop', // Back to loop
              nextEventIdFail: 'layoff_end'
          }
      ]
  },

  // --- ACADEMIC ---
  'academic_selection_tier_1': {
      id: 'academic_selection_tier_1',
      title: '推免资格 (Tier 1)',
      description: '你的绩点 (GPA >= 3.6) 非常优异。你获得了保研资格，甚至可以尝试直博。',
      options: [
          {
            id: 'start_phd_direct',
            label: '直博 (Direct PhD)',
            description: '【高风险】一步到位攻读博士。学制短但毕业门槛极高。',
            baseChance: 100, 
            successText: '【保送】你选择了直博。前路漫漫，好自为之。',
            failText: '',
            effect: 'start_phd_direct',
            nextEventIdSuccess: 'phd_ongoing',
            nextEventIdFail: 'junior_choice',
            isGrind: true
          },
          {
            id: 'start_master_exempt',
            label: '保送硕士 (Master Exempt)',
            description: '【稳健】保留了继续深造或工作的选择权。',
            baseChance: 100,
            successText: '【录取】你保送了本校的研究生。',
            failText: '',
            effect: 'start_master',
            nextEventIdSuccess: 'master_ongoing',
            nextEventIdFail: 'junior_choice'
          },
          {
            id: 'give_up_academic',
            label: '放弃深造',
            description: '还是去工作吧。',
            baseChance: 100,
            successText: '',
            failText: '',
            effect: 'none',
            nextEventIdSuccess: 'junior_choice', 
            nextEventIdFail: 'junior_choice'
          }
      ]
  },
  'academic_selection_tier_2': {
      id: 'academic_selection_tier_2',
      title: '推免资格 (Tier 2)',
      description: '你的绩点 (3.0 <= GPA < 3.6) 还不错。你获得了硕士保送资格，但直博资格不够。',
      options: [
          {
            id: 'start_master_exempt',
            label: '保送硕士 (Master Exempt)',
            description: '【稳健】不需要参加残酷的统考。',
            baseChance: 100,
            successText: '【录取】你成功保研。',
            failText: '',
            effect: 'start_master',
            nextEventIdSuccess: 'master_ongoing',
            nextEventIdFail: 'junior_choice'
          },
          {
            id: 'give_up_academic',
            label: '放弃深造',
            description: '还是去工作吧。',
            baseChance: 100,
            successText: '',
            failText: '',
            effect: 'none',
            nextEventIdSuccess: 'junior_choice', 
            nextEventIdFail: 'junior_choice'
          }
      ]
  },
  'academic_selection_tier_3': {
      id: 'academic_selection_tier_3',
      title: '考研抉择 (Tier 3)',
      description: '你的绩点 (GPA < 3.0) 不足以上岸保研。如果你想深造，必须参加全国研究生入学统一考试。',
      options: [
          {
            id: 'start_master',
            label: '参加统考 (Entrance Exam)',
            description: '【需通过考试】千军万马过独木桥。若落榜，可能有调剂机会。',
            baseChance: 40, 
            successText: '【录取】你考上了研究生。努力有了回报。',
            failText: '【落榜】你连国家线都没过。',
            effect: 'start_master',
            nextEventIdSuccess: 'master_ongoing',
            nextEventIdFail: 'junior_choice',
            isGrind: true
          },
          {
            id: 'give_up_academic',
            label: '放弃深造',
            description: '太累了，直接工作。',
            baseChance: 100,
            successText: '',
            failText: '',
            effect: 'none',
            nextEventIdSuccess: 'junior_choice', 
            nextEventIdFail: 'junior_choice'
          }
      ]
  },
  'undergrad_delay_event': {
      id: 'undergrad_delay_event',
      title: '【本科延毕】',
      description: '你的绩点过低 (GPA < 2.6) 或挂科过多，无法按时毕业。你必须留级一年重修。这不仅消耗了你的寿命，也让你在后续的竞争中处于劣势。',
      options: [
          {
              id: 'delay_confirm',
              label: '接受现实',
              description: '年龄+1，寿命-1，GPA重置为2.7。',
              baseChance: 100,
              successText: '【重修】你看着同班同学都毕业了，心里五味杂陈。',
              failText: '',
              effect: 'undergrad_delay',
              nextEventIdSuccess: 'junior_choice',
              nextEventIdFail: 'junior_choice'
          }
      ]
  },
  
  // Master Loop
  'master_ongoing': {
    id: 'master_ongoing',
    title: '硕士生涯',
    description: '正统学术道路。标准学制3年。你需要积累足够的【科研点数】(Research Points > 5.0) 才能申请毕业。若第5年结束仍未毕业，将被【强制退学】。',
    options: [
      {
        id: 'master_research',
        label: '潜心科研 (Research)',
        description: '【高投入】整天泡在实验室刷点数。RP+2.5~3.0, 寿命-2。',
        baseChance: 80,
        successText: '【进展】实验数据还不错，论文有了雏形。',
        failText: '【卡壳】实验反复失败，你很焦虑。',
        effect: 'master_research_normal',
        nextEventIdSuccess: 'master_ongoing', 
        nextEventIdFail: 'master_ongoing',
        isGrind: true
      },
      {
        id: 'master_balance',
        label: '科研生活平衡 (WLB)',
        description: '【稳健】按部就班。RP+1.7 (3年刚好5.1), 寿命-1。',
        baseChance: 100,
        successText: '【规律】你保持着朝九晚五的节奏，进度稳定。',
        failText: '',
        effect: 'master_balance',
        nextEventIdSuccess: 'master_ongoing',
        nextEventIdFail: 'master_ongoing'
      },
      {
        id: 'master_graduate_try',
        label: '申请答辩 (Graduate)',
        description: '需科研点数 > 5.0。',
        reqResearchPoints: 5.0,
        baseChance: 60, 
        successText: '【通过】答辩委员会全票通过。你毕业了。',
        failText: '【延毕】你的论文盲审未过。延期一年。',
        effect: 'master_graduate',
        failEffect: 'master_delay',
        nextEventIdSuccess: 'master_graduation_choice',
        nextEventIdFail: 'master_ongoing'
      }
    ]
  },

  // PhD Loop
  'phd_ongoing': {
    id: 'phd_ongoing',
    title: '博士生涯',
    description: '【地狱难度】标准学制4年。毕业要求：科研点数 > 20 且 导师好感 > 60。8年未毕业将被【清退】。',
    options: [
      {
        id: 'phd_deep_research',
        label: '潜心科研 (Deep Research)',
        description: '【燃烧生命】不帮老板干杂活，只搞学术。科研点数+++，导师好感--，寿命-3。',
        baseChance: 40,
        successText: '【突破】你在孤独的探索中找到了光。',
        failText: '【瓶颈】头发掉了一把，进度条却纹丝不动。老板对你的"不合群"表示不满。',
        effect: 'phd_research_deep',
        nextEventIdSuccess: 'phd_ongoing',
        nextEventIdFail: 'phd_ongoing',
        isGrind: true
      },
      {
        id: 'phd_work_boss',
        label: '给老板打工 (Work for Boss)',
        description: '【生存之道】帮导师做横向项目、报销贴票。科研点数无，导师好感+++，寿命-1。',
        baseChance: 90,
        successText: '【红人】老板拍着你的肩膀说："好好干，我不会亏待你的。"',
        failText: '【受气】干了杂活还得背锅。',
        effect: 'phd_work_boss',
        nextEventIdSuccess: 'phd_ongoing',
        nextEventIdFail: 'phd_ongoing'
      },
      {
        id: 'phd_graduate_attempt',
        label: '申请答辩 (Graduate)',
        description: '需 科研点数 > 20 且 导师好感 > 60 (老板签字放人)。',
        reqResearchPoints: 20,
        reqAdvisorFavor: 60,
        baseChance: 50,
        successText: '【博士毕业】你终于熬出头了！你获得了博士学位！',
        failText: '【盲审挂了】专家认为你的工作量不足。延毕一年。',
        effect: 'phd_graduate',
        failEffect: 'phd_delay',
        nextEventIdSuccess: 'phd_graduation_choice',
        nextEventIdFail: 'phd_ongoing'
      },
      {
        id: 'phd_quit',
        label: '退学 (及时止损)',
        description: '实在读不下去了。现在的学历算硕士(如果以前有)或本科。',
        baseChance: 100,
        successText: '【解脱】你办理了退学手续。虽然浪费了几年，但人还活着。',
        failText: '',
        effect: 'phd_expulsion', 
        nextEventIdSuccess: 'social_crossroads', 
        nextEventIdFail: 'social_crossroads'
      }
    ]
  },
  
  // Post-Doc
  'postdoc_ongoing': {
      id: 'postdoc_ongoing',
      title: '博后生涯',
      description: '临时工的尴尬身份。你只有2年时间。如果不能积累足够的成果 (>15 RP)，出站即失业。',
      options: [
          {
              id: 'mentor_push',
              label: '压榨学生 (Push Students)',
              description: '【效率至上】RP+8, 学生情绪-25。若情绪<20，有致死风险。',
              baseChance: 100,
              successText: '【压榨】你盯着学生出了一篇好文章。学生看你的眼神充满了恐惧。',
              failText: '',
              effect: 'mentor_push_student',
              nextEventIdSuccess: 'postdoc_ongoing',
              nextEventIdFail: 'layoff_end',
              isGrind: true
          },
          {
              id: 'mentor_guide',
              label: '指导科研 (Guide)',
              description: '【良性循环】RP+3, 寿命-1, 学生情绪+15。有机会触发尤里卡。',
              baseChance: 100,
              successText: '【师徒】你和学生深入探讨了课题。',
              failText: '',
              effect: 'mentor_guide_research',
              nextEventIdSuccess: 'postdoc_ongoing',
              nextEventIdFail: 'layoff_end'
          },
          {
              id: 'mentor_network',
              label: '学术社交 (Network)',
              description: '【混圈子】资产-5, 寿命-2, RP波动大(0~20), 声望+15。',
              baseChance: 100,
              successText: '【应酬】你在会议上认识了几位大牛。',
              failText: '',
              effect: 'mentor_networking',
              nextEventIdSuccess: 'postdoc_ongoing',
              nextEventIdFail: 'layoff_end'
          }
      ]
  },

  // Tenure
  'tenure_track_ongoing': {
      id: 'tenure_track_ongoing',
      title: '非升即走 (Tenure Track)',
      description: '你成为了讲师。6年内必须积累 >80 RP 才能晋升副教授。否则解聘。',
      options: [
          {
              id: 'mentor_push_tenure',
              label: '压榨学生 (Push)',
              description: '【高产出/高风险】为了留下来，你顾不了那么多了。',
              baseChance: 100,
              successText: '【产出】实验室的灯彻夜通明。',
              failText: '',
              effect: 'mentor_push_student',
              nextEventIdSuccess: 'tenure_track_ongoing',
              nextEventIdFail: 'layoff_end',
              isGrind: true
          },
          {
              id: 'mentor_guide_tenure',
              label: '指导科研 (Guide)',
              description: '【稳健】',
              baseChance: 100,
              successText: '【积累】一步一个脚印。',
              failText: '',
              effect: 'mentor_guide_research',
              nextEventIdSuccess: 'tenure_track_ongoing',
              nextEventIdFail: 'layoff_end'
          },
          {
              id: 'mentor_network_tenure',
              label: '跑项目 (Network)',
              description: '【声望/经费】',
              baseChance: 100,
              successText: '【社交】你喝了很多酒，拉来了一些横向课题。',
              failText: '',
              effect: 'mentor_networking',
              nextEventIdSuccess: 'tenure_track_ongoing',
              nextEventIdFail: 'layoff_end'
          }
      ]
  },

  // Professor Hub
  'prof_lab_hub': {
      id: 'prof_lab_hub',
      title: '教授生涯',
      description: '你已经拿到了终身教职 (Tenured)。现在的目标是冲击优青、杰青，甚至院士。',
      options: [
          {
              id: 'prof_push',
              label: '压榨团队',
              description: '保持高产出。注意学生情绪。',
              baseChance: 100,
              successText: '【流水线】你的实验室像工厂一样高效运转。',
              failText: '',
              effect: 'mentor_push_student',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub',
              isGrind: true
          },
          {
              id: 'prof_guide',
              label: '培养人才',
              description: '希望能培养出下一个自己。',
              baseChance: 100,
              successText: '【传承】看着学生成才，你很欣慰。',
              failText: '',
              effect: 'mentor_guide_research',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub'
          },
          {
              id: 'prof_network',
              label: '运作帽子',
              description: '冲击杰青/院士需要极高的声望。',
              baseChance: 100,
              successText: '【运作】你在学术圈的影响力越来越大。',
              failText: '',
              effect: 'mentor_networking',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub'
          },
          {
              id: 'vote_academician',
              label: '参选院士',
              description: '【终极目标】需教授职称，声望>2000, RP>500。',
              reqReputation: 2000,
              reqResearchPoints: 500,
              baseChance: 5,
              successText: '【登顶】你当选了中国科学院/工程院院士！',
              failText: '【落选】差一点点。明年再来。',
              effect: 'become_academician',
              nextEventIdSuccess: 'legendary_end',
              nextEventIdFail: 'prof_lab_hub'
          }
      ]
  },

  // Civil Loop
  'civil_ongoing': {
    id: 'civil_ongoing',
    title: '仕途生涯',
    description: '身在公门修行。每一年你都要面临灵魂的拷问：是做事、做人，还是捞钱？时刻谨记：35岁不升科长，45岁不升处长，仕途便已终结。',
    options: [
      {
        id: 'civil_work',
        label: '埋头苦干 (写材料)',
        description: '【稳健】你熬夜写完了一篇领导讲话稿。身体被掏空(寿命-1)，但胜在安稳(资本+5)。',
        baseChance: 90,
        successText: '【辛劳】材料写得不错，领导口头表扬了一番。',
        failText: '【白干】功劳被领导抢走了，黑锅你背了。',
        effect: 'civil_year_work',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'civil_ongoing',
        isGrind: true
      },
      {
        id: 'civil_network',
        label: '酒局应酬 (拉关系)',
        description: '【进取】推杯换盏之间，你和领导称兄道弟。肝脏在隐隐作痛(寿命-3)，花钱(资产-2)换前程(资本+15)。',
        baseChance: 80,
        successText: '【长袖善舞】在酒桌上，你认了一位老领导做干爹。人脉广了。',
        failText: '【喝伤了】喝到胃出血，结果对方只是把你当小丑。',
        effect: 'civil_year_network',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'civil_ongoing'
      },
      {
        id: 'civil_corrupt',
        label: '权钱交易 (走捷径)',
        description: '【高风险】原则值几个钱？你看着账户里的数字(资产+50)，把良心锁进了抽屉。资本+30，腐败+15。',
        baseChance: 70, 
        successText: '【心跳】看着保险柜里的金条，你感到了前所未有的充实。',
        failText: '【胆怯】事到临头你怂了，没敢收。',
        effect: 'civil_year_corrupt',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'civil_ongoing'
      },
      {
        id: 'civil_flat',
        label: '明哲保身 (喝茶看报)',
        description: '【回血】你推掉了所有的局，在办公室泡了一壶枸杞茶。命保住了(寿命+1)，但仕途也停滞了(资本-5)。',
        baseChance: 100,
        successText: '【安逸】一杯茶，一张报纸，美好的一天过去了。',
        failText: '',
        effect: 'civil_year_flat',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'civil_ongoing'
      }
    ]
  },
  
  // Shennan & Others
  'master_adjustment_offer': {
      id: 'master_adjustment_offer',
      title: '【调剂复试通知】',
      description: '你报考的院校没有录取你，但是“深南市高等技术研究院”发来了调剂意向。',
      options: [
          {
              id: 'shennan_accept',
              label: '接受调剂',
              description: '去南方看看海也好。',
              baseChance: 100,
              successText: '【南下】你坐上了前往深南市的列车。湿润的海风吹拂着你的脸庞。',
              failText: '',
              effect: 'enter_shennan',
              nextEventIdSuccess: 'master_shennan_daily',
              nextEventIdFail: 'master_shennan_daily'
          },
          {
              id: 'shennan_reject',
              label: '拒绝',
              description: '宁缺毋滥，直接工作。',
              baseChance: 100,
              successText: '【放弃】你撕掉了调剂通知书，转身投入了招聘市场。',
              failText: '',
              effect: 'none',
              nextEventIdSuccess: 'junior_choice', 
              nextEventIdFail: 'junior_choice'
          }
      ]
  },
  'master_shennan_daily': {
      id: 'master_shennan_daily',
      title: '深南日常',
      description: '你来到了深南市。空气湿润，导师放养。',
      options: [
          {
              id: 'shennan_love',
              label: '恋爱与生活',
              description: '在实验室没人的下午，你们在海边散步。久违的平静。',
              baseChance: 100,
              successText: '【温馨】你们一起做了顿晚饭，讨论着未来的计划。',
              failText: '',
              effect: 'shennan_life_partner',
              nextEventIdSuccess: 'master_shennan_daily',
              nextEventIdFail: 'master_shennan_daily'
          },
          {
              id: 'shennan_study',
              label: '稍微学一点',
              description: '为了毕业，偶尔也要装装样子。',
              baseChance: 90,
              successText: '【进度】导师对你的进度表示满意。',
              failText: '',
              effect: 'shennan_life_research',
              nextEventIdSuccess: 'master_shennan_daily',
              nextEventIdFail: 'master_shennan_daily'
          },
          {
              id: 'shennan_grad',
              label: '申请毕业',
              description: '三年之期已到。是时候结束这段美好的象牙塔时光了。',
              baseChance: 100,
              reqAge: 24, 
              successText: '【毕业】你顺利拿到了硕士学位。更重要的是，你收获了生活。',
              failText: '',
              effect: 'master_graduate',
              nextEventIdSuccess: 'shennan_happy_end',
              nextEventIdFail: 'shennan_happy_end'
          }
      ]
  },
  'shennan_happy_end': {
      id: 'shennan_happy_end',
      title: '结局: 深南故事',
      description: '你和伴侣留在了深南市。你们进入了当地的一家科技企业，虽然没有大富大贵，但周末可以去海边露营，晚上可以一起打游戏。你在这个充满内卷的时代，找到了一片属于自己的绿洲。',
      options: []
  },
  'master_graduation_choice': {
    id: 'master_graduation_choice',
    title: '硕士毕业抉择',
    description: '三年的硕士生涯结束了。你必须决定接下来的去向。',
    options: [
      {
        id: 'apply_phd_master',
        label: '申请读博 (Apply PhD)',
        description: '继续深造。科研点数溢出越多，申请成功率越高。',
        baseChance: 40,
        successText: '【录取】导师看中了你的科研潜力。欢迎来到地狱。',
        failText: '【被拒】你的学术成果太少了，没人要。',
        effect: 'start_phd_normal',
        nextEventIdSuccess: 'phd_ongoing',
        nextEventIdFail: 'corporate_entry_choice' 
      },
      {
        id: 'master_work',
        label: '大厂就业 (P5/P6)',
        description: '拿着硕士学历去大厂。起薪比本科高。',
        baseChance: 80,
        successText: '【SP Offer】你拿到了Special Offer (高级工程师)。',
        failText: '【普通Offer】行情不好，勉强找到工作。',
        effect: 'join_bigtech',
        nextEventIdSuccess: 'corporate_bigtech_loop',
        nextEventIdFail: 'corporate_entry_choice'
      },
      {
        id: 'master_civil',
        label: '考公 (人才引进)',
        description: '硕士学历走人才引进，定级副科/科长。',
        baseChance: 30,
        successText: '【上岸】你通过了人才引进面试 (定级副科)。',
        failText: '【落榜】还是要笔试，你挂了。',
        effect: 'switch_to_civil_talent',
        nextEventIdSuccess: 'civil_ongoing',
        nextEventIdFail: 'layoff_end'
      }
    ]
  },
  'phd_graduation_choice': {
      id: 'phd_graduation_choice',
      title: '博士毕业去向',
      description: '你拿到了博士学位。前面的路分叉了：是继续在学术圈卷，还是去工业界变现，或者去体制内当官？',
      options: [
          {
              id: 'go_postdoc',
              label: '做博后 (PostDoc)',
              description: '【学术起步】暂时没有教职，先做博后积累成果。',
              baseChance: 80,
              successText: '【进站】你进入了流动站，开始打怪升级。',
              failText: '【没人要】你的成果太差，连博后都找不到。',
              effect: 'start_postdoc',
              nextEventIdSuccess: 'postdoc_ongoing',
              nextEventIdFail: 'corporate_entry_choice'
          },
          {
              id: 'go_industry_phd',
              label: '去大厂 (Expert)',
              description: '去大厂做算法专家/研究员。起薪极高 (50w+)。',
              baseChance: 90,
              successText: '【入职】你成为了公司里的Technical Leader。',
              failText: '',
              effect: 'headhunt_expert',
              nextEventIdSuccess: 'corporate_bigtech_loop',
              nextEventIdFail: 'corporate_entry_choice'
          },
          {
              id: 'go_civil_phd',
              label: '人才引进 (副处/正科)',
              description: '走人才绿色通道进入体制内。',
              baseChance: 80,
              successText: '【公示】你成为了重点培养的干部。',
              failText: '',
              effect: 'switch_to_civil_talent',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing'
          }
      ]
  },
  'phd_expelled_event': {
    id: 'phd_expelled_event',
    title: '【强制清退】',
    description: '红头文件下达了。由于你在规定年限内（8年）未能完成学业，学校决定予以退学处理。',
    options: [
      {
        id: 'expelled_rethink',
        label: '寻找出路',
        description: '你拿着肄业证书，站在校门口发呆。',
        baseChance: 100,
        successText: '【迷茫】你走进了人才市场。',
        failText: '',
        effect: 'none',
        nextEventIdSuccess: 'social_crossroads',
        nextEventIdFail: 'social_crossroads'
      }
    ]
  },
  'master_expelled_event': {
    id: 'master_expelled_event',
    title: '【硕士清退】',
    description: '你在学校混了太久（>5年），既没有科研成果也没有毕业。学校依规对你进行了清退。',
    options: [
        {
            id: 'master_expel_work',
            label: '接受现实',
            description: '去上班吧，哪怕是实习生。',
            baseChance: 100,
            successText: '【重新开始】你把这几年的经历从简历上抹去。',
            failText: '',
            effect: 'none',
            nextEventIdSuccess: 'corporate_entry_choice',
            nextEventIdFail: 'corporate_entry_choice'
        }
    ]
  },
  'social_crossroads': {
      id: 'social_crossroads',
      title: '社会十字路口',
      description: '你站在人生的十字路口。摸了摸口袋，那张多年前的毕业证已经泛黄。你不再年轻，社会对你的包容度也在降低。',
      options: [
        {
            id: 'restart_civil',
            label: '考公 / 事业编',
            description: '不论过去如何，编制依然是尽头。需35岁以下且无犯罪记录。',
            maxAge: 35,
            forbidCriminalRecord: true,
            baseChance: 5,
            successText: '【上岸】浪子回头金不换。你虽然年纪大了点，但还是考上了。',
            failText: '【落榜】你和一群00后坐在考场里，感觉格格不入。',
            effect: 'civil_entry',
            nextEventIdSuccess: 'civil_ongoing',
            nextEventIdFail: 'social_crossroads'
        },
        {
            id: 'restart_corporate',
            label: '重返职场',
            description: '去企业找份工作。如果你有案底，大厂会直接拒收。',
            forbidCriminalRecord: true,
            baseChance: 30, 
            successText: '【入职】凭借过去的经验，你找到了一份还凑合的工作。',
            failText: '【被拒】猎头听完你的经历，礼貌地挂断了电话。',
            effect: 'join_outsource', 
            nextEventIdSuccess: 'corporate_outsource_loop',
            nextEventIdFail: 'social_crossroads'
        },
        {
            id: 'restart_academic',
            label: '考研 / 考博',
            description: '大龄读研。这需要极大的勇气。',
            maxAge: 40,
            baseChance: 20,
            successText: '【录取】导师佩服你的毅力。',
            failText: '【被拒】导师觉得你年龄太大了，跟不上节奏。',
            effect: 'start_master',
            nextEventIdSuccess: 'master_ongoing',
            nextEventIdFail: 'social_crossroads'
        },
        {
            id: 'freelance_gig',
            label: '灵活就业 (兜底)',
            description: '送外卖、开滴滴、做保安。不问出处，不问过往。',
            baseChance: 100,
            successText: '【上路】你穿戴整齐，骑上了电动车。风吹在脸上，很凉。',
            failText: '',
            effect: 'corporate_layoff', 
            nextEventIdSuccess: 'layoff_end', 
            nextEventIdFail: 'layoff_end'
        }
      ]
  },
  'academician_path_c': {
    id: 'academician_path_c',
    title: '阶段 C: 冲击院士',
    description: '学者的最高荣誉。需要声望 > 800，年龄 > 45。',
    options: [
      {
        id: 'vote_academician',
        label: '院士增选',
        reqReputation: 800,
        reqAge: 45,
        baseChance: 1,
        successText: '【国士无双】你当选了！',
        failText: '【落选】耗尽了心血。',
        effect: 'become_academician',
        nextEventIdSuccess: 'legendary_end',
        nextEventIdFail: 'academician_path_c'
      }
    ]
  },
  'civil_life_start': { id: 'civil_life_start', title: '体制内生涯', description: '稳定的工作。', options: [] },
  'lecturer_life': { id: 'lecturer_life', title: '普通教师', description: '平淡的一生。', options: [] },
  'layoff_end': { 
      id: 'layoff_end', 
      title: '失业 / 灵活就业', 
      description: '你失去了稳定的工作。房贷、生活费像大山一样压过来。', 
      options: [
          {
            id: 'go_crossroads',
            label: '寻找新机会',
            description: '无论如何，生活还要继续。',
            baseChance: 100,
            successText: '你擦干眼泪，再次出发。',
            failText: '',
            effect: 'none',
            nextEventIdSuccess: 'social_crossroads',
            nextEventIdFail: 'social_crossroads'
          }
      ] 
  },
  'civil_prison_end': { 
      id: 'civil_prison_end', 
      title: '结局: 铁窗泪', 
      description: '你拥有了金山银山，最后却只换来了一副银手镯。', 
      options: [
          {
              id: 'prison_out',
              label: '刑满释放',
              description: '三年后，你走出了监狱大门。外面的世界已经变了。你有了案底，政治权利被剥夺。',
              baseChance: 100,
              successText: '【重获自由】空气是甜的，但生活是苦的。',
              failText: '',
              effect: 'prison_release',
              nextEventIdSuccess: 'social_crossroads',
              nextEventIdFail: 'social_crossroads'
          }
      ] 
  },
  'civil_investigation_event': {
    id: 'civil_investigation_event',
    title: '【纪委调查】',
    description: '纪委监察组找你谈话了。“请你在规定的时间、规定的地点，交代清楚你的问题。” 这是一场生死劫。',
    options: [
      {
        id: 'civil_confess',
        label: '坦白从宽',
        description: '争取宽大处理。',
        baseChance: 20, 
        successText: '【软着陆】鉴于你态度良好且有立功表现，组织决定给予党内严重警告处分，降级留用。你的政治生涯结束了，但人还活着。',
        failText: '【铁窗泪】在那份忏悔书上按下手印时，你想起了22岁那年考公上岸的下午。你拥有了金山银山，最后却只换来了一副银手镯。',
        effect: 'civil_investigation_pass', 
        nextEventIdSuccess: 'civil_retired',
        nextEventIdFail: 'civil_prison_end'
      },
      {
        id: 'civil_deny',
        label: '负隅顽抗',
        description: '“我没有问题！这是诬陷！”',
        baseChance: 5,
        successText: '【奇迹】证据链不足，你竟然蒙混过关了。但你的冷汗已经湿透了后背。',
        failText: '【严惩】你被移送司法机关。数罪并罚。',
        effect: 'civil_investigation_pass',
        nextEventIdSuccess: 'civil_ongoing', 
        nextEventIdFail: 'civil_prison_end'
      }
    ]
  },
  'civil_event_alignment': {
      id: 'civil_event_alignment',
      title: '【站队风波】',
      description: '老领导退二线了，新来的一把手和二把手斗得不可开交。单位里气氛压抑，你必须做出选择。',
      options: [
          {
              id: 'align_boss',
              label: '投靠一把手',
              description: '【成功率50%】紧跟核心。成功资本+50，失败资本清零。',
              baseChance: 50,
              successText: '【得势】你赌对了。一把手对你委以重任。',
              failText: '【清洗】一把手把你当成了弃子，或者他自己在斗争中输了。你被边缘化。',
              effect: 'civil_alignment_success_boss',
              failEffect: 'civil_alignment_fail',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing',
              isGrind: true
          },
          {
              id: 'align_second',
              label: '投靠二把手',
              description: '【成功率30%】富贵险中求。成功资本+80，失败资本清零。',
              baseChance: 30,
              successText: '【逆袭】二把手成功上位，你是头号功臣！',
              failText: '【惨败】二把手被调离了。你的处境非常尴尬。',
              effect: 'civil_alignment_success_second',
              failEffect: 'civil_alignment_fail',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing',
              isGrind: true
          },
          {
              id: 'align_neutral',
              label: '保持中立',
              description: '两边都不得罪，也两边都不讨好。资本-10。',
              baseChance: 100,
              successText: '【平稳】风波过去了。虽然没人提拔你，但也没人整你。',
              failText: '',
              effect: 'civil_alignment_neutral',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing'
          }
      ]
  },
  'civil_event_secondment': {
      id: 'civil_event_secondment',
      title: '【挂职锻炼】',
      description: '组织部门找你谈话，有一个去偏远山区扶贫挂职的机会，为期两年。条件艰苦。',
      options: [
          {
              id: 'secondment_go',
              label: '主动请缨',
              description: '环境恶劣(寿命-3)，但属于重点培养对象(资本+40)。',
              baseChance: 100,
              successText: '【归来】你晒黑了，也变瘦了。但履历上多了浓墨重彩的一笔。',
              failText: '',
              effect: 'civil_secondment_go',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing',
              isGrind: true
          },
          {
              id: 'secondment_stay',
              label: '委婉拒绝',
              description: '家里离不开人。资本-5。',
              baseChance: 100,
              successText: '【留任】你找了个借口推掉了。领导对你的印象分打折了。',
              failText: '',
              effect: 'civil_secondment_stay',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing'
          }
      ]
  },
  'civil_event_bribe': {
      id: 'civil_event_bribe',
      title: '【企业诱惑】',
      description: '负责招标的王总私下塞给你一张银行卡，说是“给孩子的茶水费”。卡里有 20 万。',
      options: [
          {
              id: 'bribe_take',
              label: '收下',
              description: '资产+20，腐败+20。',
              baseChance: 100,
              successText: '【笑纳】你不动声色地收下了卡。这就是权力的味道。',
              failText: '',
              effect: 'civil_bribe_take',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing'
          },
          {
              id: 'bribe_reject',
              label: '严词拒绝',
              description: '腐败-5。',
              baseChance: 100,
              successText: '【清廉】你把卡退了回去，并严厉批评了王总。',
              failText: '',
              effect: 'civil_bribe_reject',
              nextEventIdSuccess: 'civil_ongoing',
              nextEventIdFail: 'civil_ongoing'
          }
      ]
  },
  // Random Academic
  'academic_event_visit': {
      id: 'academic_event_visit',
      title: '【公派访学】',
      description: '学校提供了一个去海外顶尖高校访学一年的机会。',
      options: [
          {
              id: 'visit_go',
              label: '欣然前往 (Go Abroad)',
              description: '【回血/镀金】寿命+1，声望+20，资产-5。',
              baseChance: 100,
              successText: '【治愈】你在查尔斯河畔散步，在阿尔卑斯山滑雪。你的身心得到了久违的治愈。',
              failText: '',
              effect: 'academic_visit_go',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub'
          },
          {
              id: 'visit_stay',
              label: '留校搬砖 (Stay)',
              description: '【卷王】RP+5，寿命-1。',
              baseChance: 100,
              successText: '【劳模】你放弃了休假，选择继续在实验室卷。你是劳模，但也许也是个傻瓜。',
              failText: '',
              effect: 'academic_visit_stay',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub',
              isGrind: true
          }
      ]
  },
  'academic_event_citation': {
      id: 'academic_event_citation',
      title: '【审稿人的暗示】',
      description: '你投给顶刊的论文收到了审稿意见。Reviewer #2 暗示你：“本文引用文献不足”',
      options: [
          {
              id: 'cite_comply',
              label: '照做 (Comply)',
              description: '【出卖原则】RP+5，声望-5。',
              baseChance: 100,
              successText: '【妥协】你为了发文章出卖了原则。文章发出来了，但你觉得自己脏了。',
              failText: '',
              effect: 'academic_cite_comply',
              nextEventIdSuccess: 'master_ongoing', 
              nextEventIdFail: 'master_ongoing'
          },
          {
              id: 'cite_refuse',
              label: '硬刚 (Refuse)',
              description: '【风骨】论文被拒(寿命-1)，但声望+5。',
              baseChance: 100,
              successText: '【傲骨】你拒绝了学术不端。虽然文章没了，但你保留了风骨。',
              failText: '',
              effect: 'academic_cite_refuse',
              nextEventIdSuccess: 'master_ongoing',
              nextEventIdFail: 'master_ongoing'
          }
      ]
  },
  'academic_event_disaster': {
      id: 'academic_event_disaster',
      title: '【实验室事故】',
      description: '深夜，实验室的离心机/服务器突然冒出了黑烟。这是一起严重的责任事故，必须有人背锅。',
      options: [
          {
              id: 'disaster_blame',
              label: '甩锅学生 (Blame)',
              description: '【拉仇恨】学生情绪-50。极大增加被物理消灭的风险。',
              baseChance: 100,
              successText: '【推责】你痛斥了那个倒霉的学生。他低着头没说话，但眼神里闪过一丝寒光。',
              failText: '',
              effect: 'academic_disaster_blame',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub'
          },
          {
              id: 'disaster_pay',
              label: '自掏腰包 (Pay)',
              description: '【担当】资产-20，寿命-1，学生情绪+10。',
              baseChance: 100,
              successText: '【止损】你承担了赔偿责任。学生觉得你是个有担当的好老板。',
              failText: '',
              effect: 'academic_disaster_pay',
              nextEventIdSuccess: 'prof_lab_hub',
              nextEventIdFail: 'prof_lab_hub'
          }
      ]
  },
  'legendary_end': { id: 'legendary_end', title: '传奇落幕', description: '功成名就。', options: [] },
  'civil_retired': { id: 'civil_retired', title: '结局: 平安退休', description: '虽然没有大富大贵，但好在平安落地。你在公园里下着象棋，深藏功与名。', options: [] },
  'civil_minister_end': { id: 'civil_minister_end', title: '结局: 治国安邦', description: '你站在人民大会堂的台阶上，回望半生。你终于成为了那个掌控雷电的人。起风了。', options: [] }
};
