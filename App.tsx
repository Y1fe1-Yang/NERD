
import React, { useState, useEffect, useRef } from 'react';
import { Player, GameEvent, EventOption, AcademicStage, JobTier, CivilRank, LifeLogEntry } from './types';
import { generatePlayer, calculateSuccessRate, checkSuccess, EVENTS, applyEventEffect, getProbabilityLabel, getRandomCivilEventId, checkAcademicEligibility, calculatePhdApplicationChance, getRandomAcademicEventId, getJobTitle, getCivilTitle, getLifeStatus } from './services/gameLogic';
import { RefreshCw, User, Play, Briefcase, GraduationCap, Skull, CheckCircle2, ChevronRight, Hourglass, AlertTriangle, Award, Star, ArrowRightCircle, Ban, Coins, TrendingUp, Landmark, Siren, Heart, ThumbsUp, Microscope, Users, BookOpen, Scroll, Clock, Building2 } from 'lucide-react';

type GamePhase = 'identity' | 'dashboard' | 'event_result' | 'death_summary';

const App: React.FC = () => {
  const [player, setPlayer] = useState<Player | null>(null);
  const [gamePhase, setGamePhase] = useState<GamePhase>('identity');
  
  // Event State
  const [currentEvent, setCurrentEvent] = useState<GameEvent>(EVENTS['junior_choice']);
  const [selectedOption, setSelectedOption] = useState<EventOption | null>(null);
  const [eventResult, setEventResult] = useState<{success: boolean, text: string, nextEventId?: string} | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sacrificeYears, setSacrificeYears] = useState(1);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);

  // Easter Egg State
  const [grindStreak, setGrindStreak] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    setPlayer(generatePlayer());
  }, []);

  const handleRestart = () => {
    setPlayer(generatePlayer());
    setGamePhase('identity');
    setEventResult(null);
    setSacrificeYears(1);
    setRetryFeedback(null);
    setCurrentEvent(EVENTS['junior_choice']);
    setGrindStreak(0);
  };

  const handleEnterGame = () => {
      // Pre-check for Undergrad Delay (GPA check)
      if (player && player.attributes.gpa < 2.6) {
          setCurrentEvent(EVENTS['undergrad_delay_event']);
      }
      setGamePhase('dashboard');
  };

  const toggleProbabilitySettings = () => {
      if (player) {
          setPlayer({
              ...player,
              settings: { ...player.settings, showProbability: !player.settings.showProbability }
          });
      }
  };

  const triggerToast = (msg: string) => {
      setToastMessage(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
  }

  const logEvent = (p: Player, text: string, type: LifeLogEntry['type']) => {
      const newLog: LifeLogEntry = { age: p.age, text, type };
      return [...p.lifeLog, newLog];
  }

  const isOptionDisabled = (option: EventOption, player: Player) => {
      if (option.maxAge && player.age >= option.maxAge) return true;
      if (option.forbidCriminalRecord && player.attributes.career.hasCriminalRecord) return true;
      if (option.id === 'vote_academician' && player.attributes.academicStage !== 'Professor') return true;
      if (option.reqResearchPoints && player.attributes.academic.researchPoints < option.reqResearchPoints) return true;
      if (option.reqAdvisorFavor && player.attributes.academic.advisorFavor < option.reqAdvisorFavor) return true;
      return false;
  };

  const handleOptionClick = (option: EventOption) => {
    if (!player) return;

    if (isOptionDisabled(option, player)) {
        if (option.reqResearchPoints) alert(`科研点数不足! 需要 ${option.reqResearchPoints}, 当前 ${player.attributes.academic.researchPoints.toFixed(1)}`);
        else if (option.reqAdvisorFavor) alert(`导师好感度不足! 需要 ${option.reqAdvisorFavor}, 当前 ${player.attributes.academic.advisorFavor}`);
        else if (option.id === 'vote_academician') alert('需要教授职称才能参选院士!');
        return;
    }

    if (option.reqReputation && player.attributes.reputation < option.reqReputation) {
        alert(`声望不足！需要 ${option.reqReputation}`);
        return;
    }
    if (option.reqAge && player.age < option.reqAge) {
        alert(`资历不足！需要 ${option.reqAge} 岁`);
        return;
    }

    // --- ANTI-GRIND EASTER EGG ---
    if (option.isGrind) {
        const newStreak = grindStreak + 1;
        setGrindStreak(newStreak);
        if (newStreak > 3) {
            triggerToast("你卷牛魔呢？😰");
        }
    } else {
        setGrindStreak(0);
    }

    // --- INTERCEPT: ACADEMIC PATH SELECTION ---
    if (option.id === 'enter_academic_path') {
        const tier = checkAcademicEligibility(player.attributes.gpa);
        const tierEventId = `academic_selection_tier_${tier}`;
        setCurrentEvent(EVENTS[tierEventId] || EVENTS['academic_selection_tier_3']);
        return; 
    }
    
    // --- SPECIAL INTERCEPT: GIVE UP ACADEMIC ---
    if (option.id === 'give_up_academic') {
        setCurrentEvent(EVENTS['junior_choice']);
        return;
    }

    // Time Passing Logic
    let newAge = player.age + 1;
    let newLifespan = player.lifespan - 1;

    // --- FATAL DEATH CHECK ---
    if (newLifespan <= 0) {
       const deadPlayer = { 
           ...player, 
           age: newAge, 
           lifespan: 0, 
           isAlive: false,
           lifeLog: logEvent(player, `在 ${newAge} 岁这年，你的身体彻底透支了。`, 'death')
        };
       setPlayer(deadPlayer);
       // Instead of event_result, go to death_summary
       setGamePhase('death_summary');
       return;
    }

    let checkAcademic = { ...player.attributes.academic };
    
    // --- EXPULSION CHECK ---
    if ((checkAcademic.degree === 'PhD' || checkAcademic.degree === 'Master') && checkAcademic.currentYear >= checkAcademic.maxYears) {
        const effectId = checkAcademic.degree === 'PhD' ? 'phd_expulsion' : 'master_expulsion';
        const nextId = checkAcademic.degree === 'PhD' ? 'phd_expelled_event' : 'master_expelled_event';
        
        const expelledPlayer = applyEventEffect(player, effectId);
        expelledPlayer.age = newAge;
        expelledPlayer.lifespan = newLifespan;
        expelledPlayer.lifeLog = logEvent(expelledPlayer, `在${checkAcademic.degree}阶段耗费多年未果，被强制清退。`, 'fail');
        setPlayer(expelledPlayer);

        setEventResult({
            success: false,
            text: `【强制清退】你在${checkAcademic.degree}阶段耗费了 ${checkAcademic.currentYear} 年，依然未能毕业。学校下达了退学通知。你的一生被彻底改写。`,
            nextEventId: nextId
        });
        setGamePhase('event_result');
        return;
    }

    // Standard Processing
    let updatedPlayer = { ...player, age: newAge, lifespan: newLifespan };
    updatedPlayer.lifeLog = logEvent(updatedPlayer, `${newAge}岁：${option.label}`, 'normal');
    
    // Check for Retirement (Civil)
    if (newAge >= 60 && updatedPlayer.attributes.career.path === 'Civil') {
        const finalRank = updatedPlayer.attributes.career.civilRank;
        const isMinister = finalRank === CivilRank.Minister;
        updatedPlayer.lifeLog = logEvent(updatedPlayer, isMinister ? '光荣退休 (省部级)' : '平安退休', 'achievement');
        setPlayer(updatedPlayer);
        setEventResult({
            success: true,
            text: isMinister ? '你以正部级干部的身份光荣退休。' : '你办理了退休手续。',
            nextEventId: isMinister ? 'civil_minister_end' : 'civil_retired'
        });
        setGamePhase('event_result');
        return;
    }

    let initialChance = calculateSuccessRate(updatedPlayer, option, 0);
    if (option.id === 'apply_phd_master') {
        initialChance = calculatePhdApplicationChance(updatedPlayer, option.baseChance);
    }

    const isSuccess = checkSuccess(initialChance);

    // Apply Logic
    if (isSuccess) {
      let finalPlayer = applyEventEffect(updatedPlayer, option.effect);
      
      // Critical Death Check
      if (!finalPlayer.isAlive) {
          finalPlayer.lifeLog = logEvent(finalPlayer, finalPlayer.deathReason || '意外死亡', 'death');
          setPlayer(finalPlayer);
          setGamePhase('death_summary'); // Go to summary
          return;
      }

      let resultText = option.successText;
      let resultNextEventId = option.nextEventIdSuccess;
      let logText = `成功：${option.label}`;

      // Check Jailed
      if (finalPlayer.attributes.career.role === 'Prisoner') {
          finalPlayer.lifeLog = logEvent(finalPlayer, '因腐败问题被纪委带走调查，身陷囹圄。', 'fail');
          setPlayer(finalPlayer);
          setEventResult({
              success: false,
              text: '【落马】纪委专案组敲开了你的门。你辛苦一辈子积累的财富瞬间归零，下半生将在铁窗中度过。',
              nextEventId: 'civil_prison_end'
          });
          setGamePhase('event_result');
          return;
      }

      // Check Promotion
      if (finalPlayer.attributes.career.civilRank > updatedPlayer.attributes.career.civilRank) {
          const newRole = finalPlayer.attributes.career.role;
          resultText += ` 【晋升】你的政治资本积累到了临界点，组织决定提拔你为 ${newRole}！`;
          logText += ` -> 晋升 ${newRole}`;
          finalPlayer.lifeLog = logEvent(finalPlayer, `晋升为 ${newRole}`, 'achievement');
      }
      
      if (option.id === 'mentor_push' || option.id === 'mentor_guide' || option.id === 'mentor_network' || option.id === 'mentor_push_tenure' || option.id === 'mentor_guide_tenure' || option.id === 'mentor_network_tenure') {
          if (finalPlayer.attributes.academicStage !== updatedPlayer.attributes.academicStage && finalPlayer.attributes.academicStage !== 'None') {
              const stage = getStageLabel(finalPlayer.attributes.academicStage);
              resultText += `\n\n【晋升】恭喜！你的职称晋升为 ${stage}。`;
              logText += ` -> 晋升 ${stage}`;
              finalPlayer.lifeLog = logEvent(finalPlayer, `职称晋升为 ${stage}`, 'achievement');
              if (finalPlayer.attributes.academicStage === 'Lecturer') resultNextEventId = 'tenure_track_ongoing';
              if (finalPlayer.attributes.academicStage === 'AssocProf') resultNextEventId = 'prof_lab_hub';
          }
          if (finalPlayer.attributes.academicStage === 'None' && finalPlayer.attributes.career.isUnemployed) {
              setPlayer(finalPlayer);
              finalPlayer.lifeLog = logEvent(finalPlayer, '聘期考核失败，被解聘。', 'fail');
              setEventResult({
                  success: false,
                  text: "【考核失败】你的聘期已满，但成果未达标。学校不再续聘。你失业了。",
                  nextEventId: 'layoff_end'
              });
              setGamePhase('event_result');
              return;
          }
      }

      if (finalPlayer.attributes.career.civilRank === CivilRank.Minister) {
          resultText = '【登顶】中央的文件下来了。你被任命为省部级正职。你走到了仕途的终点。';
          resultNextEventId = 'civil_minister_end';
          finalPlayer.lifeLog = logEvent(finalPlayer, '仕途登顶，位极人臣。', 'achievement');
      }

      if (finalPlayer.attributes.hasTopPaper && !updatedPlayer.attributes.hasTopPaper) {
          resultText = "【尤里卡！】大脑被闪电击中！困扰你半年的难题迎刃而解！你发表了顶刊！";
          finalPlayer.lifeLog = logEvent(finalPlayer, '发表顶级期刊论文 (Eureka!)', 'achievement');
      }

      // Random Events
      if (currentEvent.id === 'civil_ongoing' && resultNextEventId === 'civil_ongoing') {
          if (Math.random() < 0.3) {
              resultNextEventId = getRandomCivilEventId();
              resultText += " \n\n【突发事件】平静的生活被打破了，你面临着新的抉择...";
          }
      }
      
      const isAcademicLoop = ['master_ongoing', 'phd_ongoing', 'postdoc_ongoing', 'tenure_track_ongoing', 'prof_lab_hub'].includes(currentEvent.id);
      if (isAcademicLoop && resultNextEventId === currentEvent.id) {
          if (Math.random() < 0.3) {
              const randomEventId = getRandomAcademicEventId(finalPlayer.attributes.academicStage);
              if (randomEventId) {
                  resultNextEventId = randomEventId;
                  resultText += " \n\n【学术插曲】科研路上总是充满了意外...";
              }
          }
      }

      // --- CORPORATE 35 CRISIS INTERCEPTOR ---
      const isCorporate = finalPlayer.attributes.career.path === 'Corporate';
      if (isCorporate && finalPlayer.age >= 35 && finalPlayer.attributes.career.tier < JobTier.Manager && currentEvent.id !== 'corporate_35_crisis') {
          if (Math.random() < 0.3) { // 30% chance each year to trigger crisis if conditions met
              resultNextEventId = 'corporate_35_crisis';
              resultText += " \n\n【35岁危机】HR突然找你谈话了...";
              finalPlayer.lifeLog = logEvent(finalPlayer, '遭遇35岁危机', 'fail');
          }
      }

      setPlayer(finalPlayer);
      setEventResult({
        success: true,
        text: resultText,
        nextEventId: resultNextEventId
      });
      setGamePhase('event_result');
    } else {
      // Logic for Failures
      let failPlayer = { ...updatedPlayer };
      failPlayer.lifeLog = logEvent(failPlayer, `失败：${option.label}`, 'fail');

      // Master Adjustment
      if (option.id === 'start_master') {
          const adjustmentChance = 30 + (player.attributes.gpa > 3.0 ? 20 : 0);
          const canAdjust = Math.random() * 100 < adjustmentChance;
          if (canAdjust) {
             setPlayer(failPlayer);
             setEventResult({
                 success: true, 
                 text: "你未能通过目标院校的复试分数线。正当你心灰意冷时，手机突然震动了一下...",
                 nextEventId: 'master_adjustment_offer'
             });
             setGamePhase('event_result');
             return;
          }
      }

      if (currentEvent.id === 'master_ongoing' || currentEvent.id === 'phd_ongoing') {
           if (option.failEffect) {
               failPlayer = applyEventEffect(failPlayer, option.failEffect);
           } else {
               failPlayer = applyEventEffect(failPlayer, 'academic_year_pass'); 
               failPlayer.lifespan -= 1; 
           }
      }
      
      // Corporate Fail handling
      if (currentEvent.id.includes('corporate_')) {
          if (option.failEffect) {
               failPlayer = applyEventEffect(failPlayer, option.failEffect);
          }
          setPlayer(failPlayer);
          setEventResult({
              success: false,
              text: option.failText,
              nextEventId: option.nextEventIdFail
          });
          setGamePhase('event_result');
          return; 
      }

      if (currentEvent.id === 'civil_investigation_event') {
          failPlayer = applyEventEffect(failPlayer, 'civil_investigation_fail');
          setPlayer(failPlayer);
          setEventResult({
               success: false,
               text: option.failText,
               nextEventId: 'civil_prison_end'
          });
          setGamePhase('event_result');
          return;
      }

      setPlayer(failPlayer);
      setSelectedOption(option);
      setSacrificeYears(1);
      setRetryFeedback(null);
      setIsModalOpen(true);
    }
  };

  const handleRetryConfirm = () => {
    if (!player || !selectedOption) return;

    const timeCost = 1;
    const totalLifespanCost = timeCost + sacrificeYears;
    const newAge = player.age + timeCost;
    const newLifespan = player.lifespan - totalLifespanCost;
    
    let checkAcademic = { ...player.attributes.academic };
    if (currentEvent.id === 'master_ongoing' || currentEvent.id === 'phd_ongoing') {
        checkAcademic.currentYear += 1;
    }

    if ((checkAcademic.degree === 'PhD' || checkAcademic.degree === 'Master') && checkAcademic.currentYear >= checkAcademic.maxYears) {
         const nextId = checkAcademic.degree === 'PhD' ? 'phd_expelled_event' : 'master_expelled_event';
         setEventResult({
            success: false,
            text: `【强制清退】在无休止的重试中，你耗尽了年限（${checkAcademic.currentYear}年）。学校下达了退学通知。`,
            nextEventId: nextId
        });
        setIsModalOpen(false);
        setGamePhase('event_result');
        return;
    }
    
    // Total Sacrificed Update
    const updatedPlayer = { 
        ...player, 
        age: newAge, 
        lifespan: newLifespan, 
        totalSacrificed: player.totalSacrificed + sacrificeYears 
    };
    updatedPlayer.attributes.academic = checkAcademic;
    
    // Log the sacrifice
    updatedPlayer.lifeLog = logEvent(updatedPlayer, `逆天改命：献祭 ${sacrificeYears} 年阳寿进行重试。`, 'sacrifice');

    setPlayer(updatedPlayer);

    if (selectedOption.id === 'civil_service' && newAge >= 38) {
         setEventResult({
            success: false,
            text: "38岁。公务员招录年龄限制是一道无法逾越的红线。你在家里蹲着考了十几年，彻底废了。",
            nextEventId: undefined
        });
        setIsModalOpen(false);
        setGamePhase('event_result');
        return;
    }

    if (newLifespan <= 0) {
        setPlayer({ ...updatedPlayer, isAlive: false, lifespan: 0 });
        setGamePhase('death_summary');
        return;
    }

    const finalChance = calculateSuccessRate(player, selectedOption, sacrificeYears);
    const isSuccess = checkSuccess(finalChance);

    if (isSuccess) {
        const finalPlayer = applyEventEffect(updatedPlayer, selectedOption.effect);
        finalPlayer.lifeLog = logEvent(finalPlayer, `重试成功：${selectedOption.label}`, 'success');
        setPlayer(finalPlayer);

        setEventResult({
            success: true,
            text: `${selectedOption.successText} (终于在 ${newAge} 岁时达成目标)`,
            nextEventId: selectedOption.nextEventIdSuccess
        });
        setIsModalOpen(false);
        setGamePhase('event_result');
    } else {
        setRetryFeedback(`[${newAge}岁] 再次失败...`);
    }
  };

  const handleGiveUp = () => {
    if (!selectedOption || !player) return;
    
    let failPlayer = player;
    failPlayer.lifeLog = logEvent(failPlayer, `放弃挣扎：${selectedOption.label}`, 'fail');
    
    if (selectedOption.failEffect) {
        failPlayer = applyEventEffect(player, selectedOption.failEffect);
        setPlayer(failPlayer);
    }

    setEventResult({
      success: false,
      text: selectedOption.failText,
      nextEventId: selectedOption.nextEventIdFail
    });
    setIsModalOpen(false);
    setGamePhase('event_result');
  };

  const handleContinue = () => {
    if (eventResult?.nextEventId && EVENTS[eventResult.nextEventId]) {
      setCurrentEvent(EVENTS[eventResult.nextEventId]);
      setGamePhase('dashboard');
      setEventResult(null);
    } 
  };
  
  const handleReChooseCareer = () => {
     setCurrentEvent(EVENTS['social_crossroads']); 
     setGamePhase('dashboard');
     setEventResult(null);
  }

  const getStageLabel = (stage: AcademicStage) => {
    switch(stage) {
      case 'None': return '无职称';
      case 'PhD Student': return '博士生';
      case 'Master Student': return '硕士生';
      case 'Lecturer': return '讲师 (青椒)';
      case 'AssocProf': return '副教授 (优青)';
      case 'Professor': return '教授 (杰青)';
      case 'PostDoc': return '博士后';
      case 'Academician': return '院士';
      case 'Shennan Student': return '深南研究生';
      default: return stage;
    }
  };

  if (!player) return <div className="flex h-screen items-center justify-center text-zinc-500">系统初始化中...</div>;

  const isAcademicActive = ['Master Student', 'PhD Student', 'Shennan Student', 'PostDoc', 'Lecturer', 'AssocProf', 'Professor', 'Academician'].includes(player.attributes.academicStage);
  const isStudent = ['Master Student', 'PhD Student', 'Shennan Student'].includes(player.attributes.academicStage);
  const isMentor = ['PostDoc', 'Lecturer', 'AssocProf', 'Professor', 'Academician'].includes(player.attributes.academicStage);
  
  const advisorLabel = isMentor ? '学生情绪' : '导师好感';
  const showAdvisorWarning = isMentor && player.attributes.academic.advisorFavor < 30;

  const normalYears = player.attributes.academic.degree === 'PhD' ? 4 : 3;
  const isDelayed = isStudent && player.attributes.academic.currentYear > normalYears;
  
  const hasCareer = player.attributes.career.role !== 'None';
  const isCivil = player.attributes.career.path === 'Civil';
  const isCorporate = player.attributes.career.path === 'Corporate';
  const isBachelor = player.attributes.academic.degree === 'Bachelor' || player.attributes.academic.degree === 'None';
  const isIndustryBust = player.attributes.career.industryTrend === 'Bust';

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 selection:bg-emerald-500/30 font-sans text-zinc-200">
      
      {/* Toast Notification */}
      {showToast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top fade-in duration-300">
              <div className="bg-red-500/90 text-white px-6 py-3 rounded-full font-bold shadow-2xl flex items-center gap-2 border border-red-400">
                  <Siren className="w-5 h-5 animate-bounce" />
                  {toastMessage}
              </div>
          </div>
      )}

      <main className="w-full max-w-lg mb-20">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-emerald-400 mb-2 font-mono">做题家模拟器</h1>
          <p className="text-zinc-500 text-sm uppercase tracking-widest">
              {gamePhase === 'death_summary' ? '人生走马灯' : (gamePhase === 'identity' ? '身份构建序列' : '人生模拟中')}
          </p>
        </header>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl relative transition-all duration-500">
          <div className="h-1 w-full bg-gradient-to-r from-emerald-600 to-teal-400" />
          <div className="p-8">
            
            {/* Identity Phase */}
            {gamePhase === 'identity' && (
              <div className="animate-in fade-in zoom-in duration-500">
                <h2 className="text-xl font-semibold text-zinc-100 flex items-center gap-2 mb-6 border-b border-zinc-800 pb-4">
                  <User className="w-5 h-5 text-emerald-500" /> 初始属性随机
                </h2>
                <div className="space-y-6">
                    <div className="flex justify-between items-center"><span className="text-zinc-400">年龄</span><span className="text-xl font-mono font-bold text-zinc-100">{player.age}</span></div>
                    <div className="flex justify-between items-center"><span className="text-zinc-400">IQ</span><span className={`text-xl font-mono font-bold ${player.iq>115?'text-yellow-400':'text-emerald-400'}`}>{player.iq}</span></div>
                    
                    <div className="pt-4 border-t border-zinc-800">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" checked={player.settings.showProbability} onChange={toggleProbabilitySettings} className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-900"/>
                            <span className="text-sm text-zinc-400 group-hover:text-zinc-200 transition-colors">开启详细概率显示 (Hardcore Mode)</span>
                        </label>
                    </div>
                </div>
                <div className="mt-8">
                  <button onClick={handleEnterGame} className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 rounded-lg font-bold transition-all"><Play className="w-5 h-5 fill-current" /> 进入人生</button>
                </div>
              </div>
            )}

            {/* Dashboard & Event Phase */}
            {(gamePhase === 'dashboard' || gamePhase === 'event_result') && (
              <div className="animate-in slide-in-from-right duration-500">
                {/* Stats Header */}
                <div className="grid grid-cols-4 gap-2 mb-6 pb-6 border-b border-zinc-800">
                   {/* Main Role Display */}
                   <div className="col-span-2 flex flex-col justify-center p-2 bg-zinc-950 rounded border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-wider">身份 / 职位</span>
                      <div className="font-bold text-zinc-200 text-sm truncate flex items-center gap-1">
                        {hasCareer ? player.attributes.career.role : getStageLabel(player.attributes.academicStage)}
                        {(player.attributes.academicStage !== 'None' || hasCareer) && <Award className="w-3 h-3 text-yellow-500" />}
                      </div>
                   </div>
                   <div className="col-span-1 flex flex-col items-center justify-center p-2 bg-zinc-950 rounded border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 mb-1">Age</span>
                      <span className="font-mono font-bold text-zinc-200">{player.age}</span>
                   </div>
                   <div className="col-span-1 flex flex-col items-center justify-center p-2 bg-zinc-950 rounded border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 mb-1">Health</span>
                      <span className={`font-bold text-xs ${player.lifespan < 20 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {getLifeStatus(player.lifespan)}
                      </span>
                   </div>
                   
                   {/* Attributes Bar */}
                   <div className="col-span-4 flex gap-2 overflow-x-auto pt-2 no-scrollbar">
                      <span className="px-2 py-1 bg-zinc-800 rounded text-[10px] text-zinc-400 whitespace-nowrap border border-zinc-700">IQ: {player.iq}</span>
                      
                      {player.attributes.academic.degree !== 'None' && (
                          <span className="px-2 py-1 bg-zinc-800 rounded text-[10px] text-zinc-400 whitespace-nowrap border border-zinc-700">
                             {player.attributes.academic.degree}
                          </span>
                      )}
                      
                      {isBachelor && player.attributes.academicStage === 'None' && !hasCareer && (
                          <span className="px-2 py-1 bg-zinc-800 rounded text-[10px] text-zinc-400 whitespace-nowrap border border-zinc-700">GPA: {player.attributes.gpa.toFixed(1)}</span>
                      )}

                      {(hasCareer || isMentor) && (
                          <>
                            <span className="px-2 py-1 bg-emerald-900/30 text-emerald-300 border border-emerald-800/50 rounded text-[10px] whitespace-nowrap flex items-center gap-1"><Coins className="w-3 h-3"/> 资产:{player.attributes.career.assets}w</span>
                            {!isCivil && <span className="px-2 py-1 bg-zinc-800 text-zinc-400 border border-zinc-700 rounded text-[10px] whitespace-nowrap flex items-center gap-1"><TrendingUp className="w-3 h-3"/> 年薪:{player.attributes.career.salary}w</span>}
                          </>
                      )}
                      
                      {isCivil && (
                          <>
                             <span className="px-2 py-1 bg-indigo-900/30 text-indigo-300 border border-indigo-800/50 rounded text-[10px] whitespace-nowrap flex items-center gap-1"><Landmark className="w-3 h-3"/> 政治资本:{player.attributes.career.politicalCapital}</span>
                             <span className={`px-2 py-1 border rounded text-[10px] whitespace-nowrap flex items-center gap-1 ${player.attributes.career.corruption > 20 ? 'bg-red-900/30 text-red-300 border-red-800/50' : 'bg-zinc-800 text-zinc-500 border-zinc-700'}`}>
                                 <Siren className="w-3 h-3"/> 纪律风险: {player.attributes.career.corruption > 50 ? '高' : player.attributes.career.corruption > 20 ? '中' : '低'}
                             </span>
                          </>
                      )}

                      {isCorporate && (
                          <>
                            <span className="px-2 py-1 bg-zinc-800 rounded text-[10px] text-zinc-400 whitespace-nowrap border border-zinc-700 flex items-center gap-1">
                                <Building2 className="w-3 h-3" /> {player.attributes.career.companyType}
                            </span>
                            {player.attributes.career.stockOptions > 0 && (
                                <span className="px-2 py-1 bg-amber-900/30 text-amber-300 border border-amber-800/50 rounded text-[10px] whitespace-nowrap flex items-center gap-1">
                                    <Scroll className="w-3 h-3" /> 期权:{player.attributes.career.stockOptions}
                                </span>
                            )}
                            {player.attributes.career.industryTrend === 'Boom' && (
                                <span className="px-2 py-1 bg-emerald-900/30 text-emerald-300 border border-emerald-800/50 rounded text-[10px] whitespace-nowrap">🔥 行业繁荣</span>
                            )}
                             {player.attributes.career.industryTrend === 'Bust' && (
                                <span className="px-2 py-1 bg-red-900/30 text-red-300 border border-red-800/50 rounded text-[10px] whitespace-nowrap">📉 行业寒冬</span>
                            )}
                          </>
                      )}

                      {player.attributes.reputation > 0 && <span className="px-2 py-1 bg-blue-900/30 text-blue-300 border border-blue-800/50 rounded text-[10px] whitespace-nowrap flex items-center gap-1"><Star className="w-3 h-3"/> 声望:{player.attributes.reputation}</span>}
                      {player.attributes.hasPartner && <span className="px-2 py-1 bg-pink-900/30 text-pink-300 border border-pink-800/50 rounded text-[10px] whitespace-nowrap flex items-center gap-1"><Heart className="w-3 h-3"/> 伴侣</span>}
                   </div>

                    {/* Academic Resource Bar */}
                    {isAcademicActive && player.attributes.academicStage !== 'Shennan Student' && (
                        <div className="col-span-4 mt-2 grid grid-cols-2 gap-2">
                             <div className="bg-zinc-950 border border-zinc-800 p-2 rounded flex flex-col justify-center">
                                 <div className="flex justify-between items-center text-[10px] text-zinc-400 mb-1">
                                     <span className="flex items-center gap-1"><Microscope className="w-3 h-3"/> 科研点数</span>
                                     <span className="font-mono text-zinc-200">{player.attributes.academic.researchPoints.toFixed(1)}</span>
                                 </div>
                                 <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                                     <div className="h-full bg-blue-500" style={{ width: `${Math.min((player.attributes.academic.researchPoints / (isStudent ? (player.attributes.academic.degree === 'Master' ? 5 : 20) : 100)) * 100, 100)}%` }}></div>
                                 </div>
                             </div>
                             <div className="bg-zinc-950 border border-zinc-800 p-2 rounded flex flex-col justify-center">
                                 <div className="flex justify-between items-center text-[10px] text-zinc-400 mb-1">
                                     <span className="flex items-center gap-1">
                                        {isMentor ? <Users className="w-3 h-3"/> : <ThumbsUp className="w-3 h-3"/>} 
                                        {advisorLabel}
                                     </span>
                                     <span className={`font-mono ${showAdvisorWarning ? 'text-red-500 font-bold animate-pulse' : 'text-zinc-200'}`}>{player.attributes.academic.advisorFavor}</span>
                                 </div>
                                 <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                                     <div 
                                        className={`h-full transition-colors ${player.attributes.academic.advisorFavor < 40 ? 'bg-red-500' : player.attributes.academic.advisorFavor > 80 ? 'bg-green-500' : 'bg-yellow-500'} ${showAdvisorWarning ? 'animate-pulse' : ''}`} 
                                        style={{ width: `${player.attributes.academic.advisorFavor}%` }}>
                                     </div>
                                 </div>
                             </div>
                        </div>
                    )}

                    {(isStudent || player.attributes.academicStage === 'PostDoc' || player.attributes.academicStage === 'Lecturer') && (
                        <div className="col-span-4 mt-2 p-2 bg-zinc-900 border border-zinc-700 rounded flex justify-between items-center">
                            <span className="text-xs text-zinc-400 flex items-center gap-1">
                                <GraduationCap className="w-3 h-3"/> 
                                {player.attributes.academicStage === 'Shennan Student' ? '深南研究院' : getStageLabel(player.attributes.academicStage)}
                            </span>
                            <span className={`text-xs font-mono font-bold ${isDelayed ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}>
                                第 {player.attributes.academic.currentYear} 年 {isDelayed && '(延毕中)'}
                            </span>
                        </div>
                    )}
                </div>

                {/* Event Selection */}
                {gamePhase === 'dashboard' ? (
                  <div className="animate-in fade-in duration-500 delay-150">
                    <div className="flex items-center gap-2 mb-2">
                       <Briefcase className="w-5 h-5 text-emerald-500" />
                       <h2 className="text-lg font-bold text-zinc-100">{currentEvent.title}</h2>
                    </div>
                    
                    {/* Event Description & Warnings */}
                    <div className="mb-6 bg-zinc-950/50 p-3 rounded border border-zinc-800/50">
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            {currentEvent.description}
                        </p>
                        {isCorporate && isIndustryBust && (
                             <div className="mt-3 text-xs flex items-center gap-2 text-red-400 bg-red-950/20 p-2 rounded border border-red-900/30">
                                 <TrendingUp className="w-4 h-4 rotate-180" />
                                 【寒冬模式】行业不景气，招聘名额大幅缩减，晋升困难，裁员风险剧增。
                             </div>
                        )}
                    </div>
                    
                    <div className="space-y-3">
                      {currentEvent.options.length > 0 ? currentEvent.options.map((option) => {
                        const disabled = isOptionDisabled(option, player);
                        let chance = calculateSuccessRate(player, option, 0);
                        if (option.id === 'apply_phd_master') chance = calculatePhdApplicationChance(player, option.baseChance);
                        
                        const probLabel = getProbabilityLabel(chance, true); // Force Show Exact for Employment Line

                        return (
                          <button
                            key={option.id}
                            disabled={disabled}
                            onClick={() => handleOptionClick(option)}
                            className={`w-full text-left p-4 rounded-lg border transition-all group relative overflow-hidden active:scale-[0.99]
                                ${disabled 
                                    ? 'bg-zinc-900 border-zinc-800 opacity-50 cursor-not-allowed' 
                                    : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 hover:border-emerald-500'
                                }`}
                          >
                            <div className="relative z-10 flex justify-between items-center">
                              <div>
                                  <div className="font-bold text-zinc-200 group-hover:text-emerald-400 transition-colors flex items-center gap-2">
                                      {option.label}
                                      {disabled && (
                                          option.forbidCriminalRecord && player.attributes.career.hasCriminalRecord 
                                          ? <span className="text-[10px] px-1.5 py-0.5 bg-red-900/50 text-red-400 rounded border border-red-900 flex items-center gap-1"><Ban className="w-3 h-3"/> 政审不通过</span>
                                          : option.reqResearchPoints 
                                              ? <span className="text-[10px] px-1.5 py-0.5 bg-blue-900/50 text-blue-400 rounded border border-blue-900 flex items-center gap-1"><Microscope className="w-3 h-3"/> 科研点不足</span>
                                              : option.reqAdvisorFavor
                                                  ? <span className="text-[10px] px-1.5 py-0.5 bg-yellow-900/50 text-yellow-400 rounded border border-yellow-900 flex items-center gap-1"><ThumbsUp className="w-3 h-3"/> 导师好感不足</span>
                                                  : option.id === 'vote_academician' 
                                                      ? <span className="text-[10px] px-1.5 py-0.5 bg-zinc-700 text-zinc-300 rounded border border-zinc-600">需教授职称</span>
                                                      : option.maxAge && player.age >= option.maxAge
                                                          ? <span className="text-[10px] px-1.5 py-0.5 bg-red-900/50 text-red-400 rounded border border-red-900 flex items-center gap-1"><Ban className="w-3 h-3"/> 年龄超限</span>
                                                          : null
                                      )}
                                  </div>
                                  <div className="text-xs text-zinc-500 mt-1 flex gap-2">
                                      {option.baseChance < 100 && (
                                          <span className={player.settings.showProbability ? 'text-emerald-500 font-mono' : 'text-zinc-400'}>{probLabel}</span>
                                      )}
                                      <span>{option.description}</span>
                                  </div>
                              </div>
                              {!disabled && <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />}
                            </div>
                          </button>
                        );
                      }) : (
                        <div className="text-center text-zinc-500 text-sm py-4">
                            此线路已到达阶段性终点。
                            <button onClick={handleReChooseCareer} className="mt-4 w-full py-2 bg-zinc-800 rounded border border-zinc-700 hover:bg-zinc-700 flex items-center justify-center gap-2"><ArrowRightCircle className="w-4 h-4"/> 重新选择道路</button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Result Area */
                  <div className="animate-in zoom-in duration-300 text-center py-4">
                    <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${eventResult?.success ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                        {eventResult?.success ? <CheckCircle2 className="w-10 h-10" /> : <Skull className="w-10 h-10" />}
                    </div>
                    <h2 className="text-2xl font-bold text-zinc-100 mb-2">
                        {eventResult?.success ? "事件结果" : "结局"}
                    </h2>
                    <div className="bg-zinc-950 p-6 rounded-lg border border-zinc-800 mb-6 text-sm text-zinc-300 leading-relaxed">
                        {eventResult?.text}
                    </div>

                    <div className="space-y-3">
                        {eventResult?.nextEventId && EVENTS[eventResult.nextEventId] ? (
                             <button
                             onClick={handleContinue}
                             className="w-full inline-flex justify-center items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-900/20"
                           >
                             继续下一阶段 <ChevronRight className="w-4 h-4" />
                           </button>
                        ) : null}
                        
                        {(!eventResult?.nextEventId || !EVENTS[eventResult.nextEventId]) && (
                             <button
                             onClick={handleReChooseCareer}
                             className="w-full inline-flex justify-center items-center gap-2 px-6 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-200 text-sm font-medium transition-colors border border-zinc-700"
                           >
                             <ArrowRightCircle className="w-4 h-4" /> 重新选择道路
                           </button>
                        )}

                        <button
                            onClick={handleRestart}
                            className="w-full inline-flex justify-center items-center gap-2 px-6 py-3 bg-transparent hover:bg-zinc-900 rounded-lg text-zinc-500 text-sm font-medium transition-colors"
                          >
                            <RefreshCw className="w-4 h-4" /> 彻底重开人生
                        </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Death Summary (Life Review) Phase */}
            {gamePhase === 'death_summary' && (
                <div className="animate-in fade-in duration-1000">
                    <div className="text-center mb-8">
                        <Skull className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                        <h2 className="text-3xl font-bold text-zinc-200 mb-2">人生走马灯</h2>
                        <div className="text-zinc-500 text-sm">尘归尘，土归土</div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-8">
                         <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 text-center">
                             <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">享年</div>
                             <div className="text-3xl font-mono font-bold text-zinc-200">{player.age} <span className="text-sm font-normal text-zinc-600">岁</span></div>
                         </div>
                         <div className="bg-red-950/20 p-4 rounded-lg border border-red-900/30 text-center">
                             <div className="text-xs text-red-500 uppercase tracking-wider mb-1">献祭阳寿</div>
                             <div className="text-3xl font-mono font-bold text-red-400">{player.totalSacrificed} <span className="text-sm font-normal text-red-500/60">年</span></div>
                         </div>
                    </div>

                    <div className="relative border-l-2 border-zinc-800 ml-4 space-y-6 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                        {player.lifeLog.map((log, idx) => (
                            <div key={idx} className="relative pl-6">
                                <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 ${
                                    log.type === 'achievement' ? 'bg-yellow-500 border-yellow-300' :
                                    log.type === 'sacrifice' ? 'bg-red-500 border-red-300' :
                                    log.type === 'death' ? 'bg-zinc-500 border-zinc-300' :
                                    log.type === 'fail' ? 'bg-zinc-800 border-zinc-600' :
                                    'bg-zinc-900 border-zinc-700'
                                }`}></div>
                                <div className="text-sm">
                                    <span className="font-mono text-zinc-500 mr-2">{log.age}岁</span>
                                    <span className={`${
                                        log.type === 'achievement' ? 'text-yellow-400 font-bold' :
                                        log.type === 'sacrifice' ? 'text-red-400' :
                                        log.type === 'death' ? 'text-zinc-400 italic' :
                                        'text-zinc-300'
                                    }`}>{log.text}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-8 pt-6 border-t border-zinc-800">
                        <button onClick={handleRestart} className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20">
                            <RefreshCw className="w-5 h-5" /> 投胎转世
                        </button>
                    </div>
                </div>
            )}
          </div>
          
          {/* Retry Modal */}
          {isModalOpen && selectedOption && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in duration-200">
               <div className="w-full max-w-sm bg-zinc-900 border border-red-900/50 rounded-xl shadow-2xl p-6 relative">
                  <div className="flex items-center gap-2 mb-4 text-red-500"><AlertTriangle className="w-6 h-6" /><h3 className="text-xl font-bold">遭遇挫折</h3></div>
                  <p className="text-sm text-zinc-400 mb-4 leading-relaxed">你在 <span className="text-zinc-200 font-bold">{selectedOption.label}</span> 中失败了。你可以选择燃烧生命之火来逆天改命。</p>
                  {retryFeedback && <div className="mb-4 p-3 bg-red-950/30 border border-red-900/50 rounded text-xs text-red-300 flex items-center gap-2"><Skull className="w-4 h-4 shrink-0" />{retryFeedback}</div>}
                  <div className="space-y-6">
                      <div className="p-4 bg-red-950/20 rounded-lg border border-red-900/30">
                          <div className="flex items-center gap-2 mb-4 text-xs text-zinc-400 pb-2 border-b border-red-900/30"><Clock className="w-3 h-3 text-zinc-500" /><span>重试基础成本: <span className="text-zinc-300">1年 (时间) + 1年 (寿命)</span></span></div>
                          <div className="flex justify-between items-end mb-2"><label className="text-sm font-medium text-red-200 flex items-center gap-2"><Hourglass className="w-4 h-4 text-red-400" /> 额外献祭</label><span className="text-2xl font-bold text-red-400">{sacrificeYears} <span className="text-sm font-normal text-red-400/60">年</span></span></div>
                          <input type="range" min="0" max="20" value={sacrificeYears} onChange={(e) => setSacrificeYears(Number(e.target.value))} className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500"/>
                          <div className="mt-2 text-[10px] text-center text-red-400/50">点击重试将消耗: <span className="font-bold">{1 + sacrificeYears} 年寿命</span></div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                          <button onClick={handleGiveUp} className="py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 font-medium rounded-lg transition-colors text-sm">认命 / 转行</button>
                          <button onClick={handleRetryConfirm} disabled={player.lifespan <= 0} className="py-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow-lg shadow-red-900/20 transition-all active:scale-95 text-sm">献祭并重试</button>
                      </div>
                  </div>
               </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
