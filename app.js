// ==================== STATE ====================
let currentUser = null;
let currentStep = 0; // 0=resume, 1-6=quiz, 7=result
const totalSteps = 7; // 0(resume)+6(quiz)=7 steps, then result
let userProfile = { interests:[], goals:[], time:null, style:null, workStyles:[], difficulty:null, resumeBonus:[], resumeUploaded:false };
let matchResults = [];
let savedClubs = new Map();
let joinedClubs = new Set(['badminton']);
let chatHistory = []; // for smarter AI context

// ==================== LOGIN ====================
function switchLoginTab(role) {
  document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('loginFormStudent').style.display = role==='student'?'block':'none';
  document.getElementById('loginFormAdmin').style.display = role==='admin'?'block':'none';
}
function doLogin(role) {
  if (role==='student') {
    currentUser = {role:'student',name:'张同学',id:document.getElementById('stuId').value};
    document.getElementById('navStudent').style.display='flex';
    document.getElementById('navAdmin').style.display='none';
    document.getElementById('navAvatar').textContent='张';
    document.getElementById('navUsername').textContent='张同学';
  } else {
    currentUser = {role:'admin',name:'策略社管理员',id:document.getElementById('adminId').value};
    document.getElementById('navStudent').style.display='none';
    document.getElementById('navAdmin').style.display='flex';
    document.getElementById('navAvatar').textContent='管';
    document.getElementById('navUsername').textContent='策略社管理员';
  }
  document.getElementById('navbar').style.display='';
  document.getElementById('appFooter').style.display='';
  document.getElementById('page-login').classList.remove('active');
  if (role==='admin') { navigateTo('admin'); renderAdminApplicants(); renderAdminEvents(); renderAdminMembers(); }
  else navigateTo('landing');
}
function doLogout() {
  currentUser=null;
  document.getElementById('navbar').style.display='none';
  document.getElementById('appFooter').style.display='none';
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-login').classList.add('active');
}
function toggleUserMenu() { document.getElementById('userDropdown').classList.toggle('show'); }
document.addEventListener('click',e=>{if(!e.target.closest('.nav-user'))document.getElementById('userDropdown')?.classList.remove('show');});

// ==================== NAVIGATION ====================
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const el=document.getElementById(`page-${page}`); if(el) el.classList.add('active');
  document.querySelectorAll('.nav-link').forEach(l=>l.classList.remove('active'));
  const al=document.querySelector(`.nav-link[data-page="${page}"]`); if(al) al.classList.add('active');
  window.scrollTo(0,0); closeMobileMenu();
  if(page==='myclub') renderMyClub();
  if(page==='explore') renderExplore();
  if(page==='dashboard'&&matchResults.length===0) document.getElementById('portfolioSection').style.display='none';
  if(page==='onboarding') { initOnboarding(); }
}
function toggleMobileMenu(){document.getElementById('navLinks').classList.toggle('mobile-open')}
function closeMobileMenu(){document.getElementById('navLinks').classList.remove('mobile-open')}
window.addEventListener('scroll',()=>{document.getElementById('navbar').classList.toggle('scrolled',window.scrollY>10)});

// ==================== UNIFIED ONBOARDING ====================
function initOnboarding() {
  currentStep = 0;
  const indicator = document.getElementById('obStepsIndicator');
  indicator.innerHTML = '';
  for (let i = 0; i <= 6; i++) {
    const dot = document.createElement('div');
    dot.className = 'ob-dot' + (i===0?' active':'');
    dot.id = `ob-dot-${i}`;
    indicator.appendChild(dot);
  }
  updateOnboardingUI();
}

function updateOnboardingUI() {
  const progress = currentStep > 6 ? 100 : (currentStep / 7) * 100;
  document.getElementById('obProgressBar').style.width = progress+'%';

  // Show/hide steps
  for (let i = 0; i <= 6; i++) {
    const step = document.getElementById(`ob-step-${i}`);
    if (step) step.classList.toggle('active', i===currentStep);
    const dot = document.getElementById(`ob-dot-${i}`);
    if (dot) { dot.className='ob-dot'; if(i===currentStep) dot.classList.add('active'); else if(i<currentStep) dot.classList.add('done'); }
  }
  document.getElementById('ob-step-result').classList.toggle('active', currentStep>6);

  const prevBtn = document.getElementById('obPrevBtn');
  const nextBtn = document.getElementById('obNextBtn');
  const nav = document.getElementById('obNav');

  if (currentStep > 6) {
    nav.style.display = 'none';
  } else {
    nav.style.display = '';
    prevBtn.style.visibility = currentStep===0?'hidden':'visible';
    if (currentStep===0) {
      nextBtn.textContent = userProfile.resumeUploaded ? '简历已上传，开始测评 →' : '跳过，直接测评 →';
    } else if (currentStep===6) {
      nextBtn.textContent = '生成我的画像 →';
    } else {
      nextBtn.textContent = '下一题 →';
    }
  }
}

function handleResumeUpload(input){if(input.files.length)simulateResumeAnalysis(input.files[0].name)}
function handleResumeDrop(e){if(e.dataTransfer.files.length)simulateResumeAnalysis(e.dataTransfer.files[0].name)}

function simulateResumeAnalysis(filename) {
  const zone = document.getElementById('resumeDropZone');
  zone.innerHTML = `<div class="upload-icon">⏳</div><p><strong>正在解析：${filename}</strong></p><small>AI 分析中...</small>`;
  setTimeout(()=>{
    zone.innerHTML = `<div class="upload-icon">✅</div><p><strong>${filename}</strong></p><small>解析完成！简历信息将与测评结果一起综合分析</small>`;
    userProfile.resumeBonus = ['business','consulting','skills','resume','leadership'];
    userProfile.resumeUploaded = true;
    const tags = ['学生会经历','商赛获奖','英语六级','数据分析','团队管理','PPT 能力强'];
    document.getElementById('resumeTags').innerHTML = tags.map(t=>`<span class="profile-tag">${t}</span>`).join('');
    document.getElementById('resumeSummary').textContent = 'AI 识别到你有学生会工作经验、商赛参赛经历，擅长数据分析和团队协作，英语能力较好。这些信息将结合测评结果一起分析，提升匹配精度。';
    document.getElementById('resumeResult').style.display = 'block';
    updateOnboardingUI();
  }, 1500);
}

function toggleOption(btn){btn.classList.toggle('selected')}
function selectSingle(btn,gid){document.querySelectorAll(`#${gid} .ob-option-single`).forEach(b=>b.classList.remove('selected'));btn.classList.add('selected')}
function getMulti(id){return Array.from(document.querySelectorAll(`#${id} .selected`)).map(b=>b.dataset.value)}
function getSingle(id){const s=document.querySelector(`#${id} .selected`);return s?s.dataset.value:null}

function nextStep() {
  // Validate current step
  if (currentStep===1) { userProfile.interests=getMulti('interestOptions'); if(!userProfile.interests.length) return alert('至少选一个感兴趣的方向吧~'); }
  else if (currentStep===2) { userProfile.goals=getMulti('goalOptions'); if(!userProfile.goals.length) return alert('选一下你最想要的收获~'); }
  else if (currentStep===3) { userProfile.time=getSingle('timeOptions'); if(!userProfile.time) return alert('选一下你的时间预算~'); }
  else if (currentStep===4) { userProfile.style=getSingle('styleOptions'); if(!userProfile.style) return alert('选一种你喜欢的氛围~'); }
  else if (currentStep===5) { userProfile.workStyles=getMulti('workOptions'); if(!userProfile.workStyles.length) return alert('选一下你擅长的方式~'); }
  else if (currentStep===6) { userProfile.difficulty=getSingle('difficultyOptions'); if(!userProfile.difficulty) return alert('选一下你能接受的门槛~'); generateProfile(); }

  currentStep++;
  updateOnboardingUI();
}
function prevStep() { if(currentStep>0){currentStep--;updateOnboardingUI();} }

function generateProfile() {
  const timeMap={low:'课余时间有限',medium:'愿意稳定投入',high:'准备全力以赴'};
  const styleMap={casual:'轻松自在的氛围',project:'一起干实事、出成果',leadership:'有人带、能进阶的环境',competitive:'有比赛、拼名次的氛围'};
  const goalTexts={friends:'交到志同道合的朋友',resume:'给简历加分',skills:'学到真本事',competitions:'打比赛拿成绩',hobbies:'发展课外爱好',leadership:'锻炼带队能力'};
  const diffMap={low:'门槛低、氛围包容的社团',medium:'有一定选拔但不太卷的社团',high:'竞争激烈、优中选优的精英社团'};
  const goalList = userProfile.goals.map(g=>goalTexts[g]||g).slice(0,3).join('、');
  let summary = `你${timeMap[userProfile.time]}，最想${goalList}，喜欢${styleMap[userProfile.style]}，倾向于加入${diffMap[userProfile.difficulty]}。`;
  if (userProfile.resumeUploaded) summary += '\n\n📄 简历加成：结合你的学生会经历和商赛背景，AI 额外提升了策略型和项目型社团的匹配权重。';
  document.getElementById('profileSummary').textContent = summary;
  const iLabels={business:'商业',consulting:'咨询',finance:'金融',tech:'互联网',arts:'艺术',sports:'运动',volunteering:'公益',media:'新媒体',entrepreneurship:'创业',culture:'人文',debate:'辩论',product:'产品'};
  const gLabels={friends:'社交',resume:'简历',skills:'技能',competitions:'比赛',hobbies:'兴趣',leadership:'领导力'};
  const tags=[...userProfile.interests.slice(0,4).map(t=>iLabels[t]||t),...userProfile.goals.slice(0,2).map(g=>gLabels[g]||g)];
  if(userProfile.resumeUploaded) tags.push('📄 简历已分析');
  document.getElementById('profileTags').innerHTML = tags.map(t=>`<span class="profile-tag">${t}</span>`).join('');
}

// ==================== MATCHING ENGINE ====================
function generateMatches() {
  const iLabels={business:'商业',consulting:'咨询',finance:'金融',tech:'互联网',arts:'艺术',sports:'运动',volunteering:'公益',media:'新媒体',entrepreneurship:'创业',culture:'人文',debate:'辩论',product:'产品'};
  const gTexts={friends:'交朋友',resume:'丰富简历',skills:'提升能力',competitions:'参加比赛',hobbies:'发展兴趣',leadership:'锻炼领导力'};
  const sTexts={casual:'你偏好轻松的氛围',project:'你喜欢一起做项目',leadership:'你看重成长进阶',competitive:'你享受竞技挑战'};
  matchResults = clubs.map(club=>{
    let score=0,reasons=[];
    const io=club.tags.filter(t=>userProfile.interests.includes(t));
    score+=Math.min((io.length/Math.max(club.tags.length,1))*35,35);
    if(io.length) reasons.push(`你对${io.map(i=>iLabels[i]||i).join('、')}感兴趣`);
    const go=club.goals.filter(g=>userProfile.goals.includes(g));
    score+=Math.min((go.length/Math.max(club.goals.length,1))*25,25);
    if(go.length) reasons.push(`想${go.slice(0,2).map(g=>gTexts[g]||g).join('、')}`);
    const utm={low:2,medium:5,high:10}[userProfile.time]||5;
    score+=Math.max(15-Math.abs(club.timeHours-utm*0.7)*3,0);
    if(club.style===userProfile.style){score+=15;reasons.push(sTexts[userProfile.style]||'氛围合拍');}else score+=5;
    const dOrder={low:1,medium:2,high:3};
    score+=Math.max(10-Math.abs((dOrder[club.difficulty]||2)-(dOrder[userProfile.difficulty]||2))*5,0);
    if(userProfile.resumeBonus.length){score+=club.tags.filter(t=>userProfile.resumeBonus.includes(t)).length*3;score+=club.goals.filter(g=>userProfile.resumeBonus.includes(g)).length*2;}
    score=Math.min(Math.round(score),98);
    const explanation=reasons.slice(0,3).join('，')+'，这个社团很适合你。';
    const pw=userProfile.workStyles[0]||'execution';
    const suggestedRole=club.suggestedRoles[pw]||'活跃成员';
    return {...club,matchScore:score,explanation,suggestedRole};
  });
  matchResults.sort((a,b)=>b.matchScore-a.matchScore);
  renderDashboard();
}

function renderDashboard() {
  document.getElementById('dashProfileSummary').textContent=document.getElementById('profileSummary').textContent;
  renderPortfolio();
  const grid=document.getElementById('matchesGrid');
  grid.innerHTML=matchResults.slice(0,8).map((club,i)=>`
    <div class="match-card" onclick="openClubDetail('${club.id}')">
      <div class="match-rank rank-${i+1}">#${i+1}</div>
      <div class="match-info"><h3>${club.icon} ${club.name}</h3><p class="match-explanation">"${club.explanation}"</p>
        <div class="match-meta"><div class="match-meta-item">⏰ <strong>${club.timeCommitment}</strong></div><div class="match-meta-item">📋 ${club.difficultyLabel}</div><div class="match-meta-item">👤 适合你当：<strong>${club.suggestedRole}</strong></div></div></div>
      <div class="match-score"><div class="score-circle">${club.matchScore}%</div><span class="score-label">匹配度</span></div>
      <div class="match-actions" onclick="event.stopPropagation()">
        <button class="btn btn-primary btn-sm" onclick="saveClub('${club.id}',${club.matchScore})">${savedClubs.has(club.id)?'✓ 已收藏':'♡ 收藏'}</button>
        <button class="btn btn-outline btn-sm" onclick="openClubDetail('${club.id}')">了解详情</button></div>
    </div>`).join('');
  document.getElementById('portfolioSection').style.display='block';
}

function renderPortfolio() {
  const s=[...matchResults];const core=s[0],explore=s.slice(1,3);
  const light=s.find(c=>c.timeHours<=2.5&&c.difficulty==='low')||s[s.length-1];
  const pClubs=[
    {...core,pType:'主攻社团',tClass:'type-core',desc:'你的核心阵地——在这里深耕，收获最大。'},
    ...explore.map(c=>({...c,pType:'探索社团',tClass:'type-explore',desc:'试试新方向，万一打开新世界呢。'})),
    {...light,pType:'轻松参与',tClass:'type-light',desc:'纯当放松——没压力、有社交、图个开心。'}
  ];
  document.getElementById('portfolioGrid').innerHTML=pClubs.map(c=>`
    <div class="portfolio-card" onclick="openClubDetail('${c.id}')"><span class="portfolio-card-type ${c.tClass}">${c.pType}</span><h4>${c.icon} ${c.name}</h4><div class="portfolio-match">匹配度 ${c.matchScore}%</div><p class="portfolio-desc">${c.desc}</p><div class="portfolio-time">⏰ ${c.timeCommitment}</div></div>`).join('');
  const tt=core.timeHours+explore.reduce((s,c)=>s+c.timeHours,0)+light.timeHours;
  const w=document.getElementById('portfolioWarning');
  if(tt>10){w.style.display='flex';document.getElementById('warningText').textContent=`温馨提示：当前组合每周约 ${Math.round(tt)}–${Math.round(tt+3)} 小时，大一上可能比较赶。建议先主攻 1–2 个，之后再加。`;}else w.style.display='none';
}

// ==================== EXPLORE ====================
function renderExplore(filter) {
  const f=filter||'all';
  const filtered=f==='all'?clubs:clubs.filter(c=>c.filterTag===f||c.tags.includes(f));
  document.getElementById('exploreGrid').innerHTML=filtered.map(club=>{
    const dc=club.difficulty==='low'?'diff-tag-easy':club.difficulty==='medium'?'diff-tag-medium':'diff-tag-hard';
    const match=matchResults.find(m=>m.id===club.id);
    const mb=match?`<span class="explore-match">${match.matchScore}% 匹配</span>`:'';
    return `<div class="explore-card" onclick="openClubDetail('${club.id}')"><div class="explore-card-top"><div class="featured-card-icon" style="background:${club.iconBg};color:#fff">${club.icon}</div>${mb}</div><h4>${club.name}</h4><span class="card-category">${club.category}</span><p>${club.mission}</p><div class="explore-card-meta"><span class="featured-tag time-tag">⏰ ${club.timeCommitment}</span><span class="featured-tag ${dc}">${club.difficultyLabel}</span><span class="featured-tag">👥 ${club.memberCount} 人</span></div></div>`;
  }).join('');
  document.getElementById('exploreEvents').innerHTML=allEvents.slice(0,8).map(ev=>{const d=new Date(ev.date);return `<div class="event-timeline-item"><div class="event-date"><span class="event-month">${d.getMonth()+1}月</span><span class="event-day">${d.getDate()}</span></div><div class="event-info"><h4>${ev.title}</h4><p>${ev.location} · ${ev.time}</p><span class="event-badge">${ev.type}</span></div></div>`;}).join('');
}
function filterClubs(tag,btn){document.querySelectorAll('.explore-filters .filter-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');renderExplore(tag);}

// ==================== CLUB DETAIL ====================
function openClubDetail(clubId) {
  const club=clubs.find(c=>c.id===clubId);if(!club)return;
  const match=matchResults.find(m=>m.id===clubId);
  const ms=match?match.matchScore:'—';const exp=match?match.explanation:'完成测评后，这里会显示为你定制的匹配分析。';const sr=match?match.suggestedRole:'成员';
  const clubEvents=allEvents.filter(e=>e.clubId===clubId);
  const isJoined=joinedClubs.has(clubId);
  document.getElementById('clubDetailContent').innerHTML=`
    <div class="modal-club-header"><div class="modal-club-icon" style="background:${club.iconBg};color:#fff">${club.icon}</div><div><div class="modal-club-name">${club.name}</div><div class="modal-club-category">${club.category} · 创立于 ${club.foundYear} · ${club.memberCount} 名成员</div></div></div>
    <div class="modal-stats"><div class="modal-stat"><div class="modal-stat-value">${ms}%</div><div class="modal-stat-label">匹配度</div></div><div class="modal-stat"><div class="modal-stat-value">${club.timeCommitment}</div><div class="modal-stat-label">每周时间</div></div><div class="modal-stat"><div class="modal-stat-value">${club.difficultyLabel}</div><div class="modal-stat-label">入社门槛</div></div></div>
    <div class="modal-section"><div class="modal-ai-fit"><strong>🤖 AI 说：</strong>${exp}<br><strong>建议你在社团里当：</strong>${sr}</div></div>
    <div class="modal-section"><h4>我们是谁</h4><p>${club.mission}</p></div>
    <div class="modal-section"><h4>日常都做什么</h4><ul>${club.activities.map(a=>`<li>${a}</li>`).join('')}</ul></div>
    <div class="modal-section"><h4>加入能收获什么</h4><ul>${club.benefits.map(b=>`<li>${b}</li>`).join('')}</ul></div>
    <div class="modal-section"><h4>过往战绩</h4><ul>${club.outcomes.map(o=>`<li>${o}</li>`).join('')}</ul></div>
    ${clubEvents.length?`<div class="modal-section"><h4>近期活动</h4><div class="modal-events">${clubEvents.map(ev=>`<div class="modal-event-item"><span class="event-badge">${ev.type}</span><strong>${ev.title}</strong><span>${ev.date} · ${ev.time} · ${ev.location}</span></div>`).join('')}</div></div>`:''}
    <div class="modal-actions">${isJoined?'<button class="btn btn-success" disabled>已加入</button>':`<button class="btn btn-primary" onclick="applyClub('${club.id}',${ms})">我要报名</button>`}<button class="btn btn-outline" onclick="saveClub('${club.id}',${ms});closeModal()">${savedClubs.has(clubId)?'已收藏':'先收藏'}</button></div>`;
  document.getElementById('clubDetailModal').classList.add('active');
}
function closeModal(){document.getElementById('clubDetailModal').classList.remove('active')}

// ==================== SAVE / APPLY ====================
function saveClub(id,score){if(!savedClubs.has(id))savedClubs.set(id,{status:'saved',matchScore:score||0});if(matchResults.length)renderDashboard();}
function applyClub(id,score){savedClubs.set(id,{status:'applied',matchScore:score||0});closeModal();if(matchResults.length)renderDashboard();alert('报名成功！去「我的社团」看看进度吧。');}

// ==================== MY CLUB ====================
function switchMyClubTab(tab,btn){document.querySelectorAll('.myclub-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');document.querySelectorAll('.myclub-panel').forEach(p=>p.classList.remove('active'));document.getElementById(`panel-${tab}`).classList.add('active');renderMyClub();}
function renderMyClub(){renderApplicationPipeline();renderJoinedClubs();renderSchedule();renderSavedGrid();}
function renderApplicationPipeline(){
  let saved=0,applied=0,interview=0,accepted=0;
  savedClubs.forEach(d=>{if(d.status==='saved')saved++;if(d.status==='applied')applied++;if(d.status==='interview')interview++;if(d.status==='accepted')accepted++;});
  document.getElementById('savedCount').textContent=saved;document.getElementById('appliedCount').textContent=applied;document.getElementById('interviewCount').textContent=interview;document.getElementById('acceptedCount').textContent=accepted;
  const statusLabels={saved:'已收藏',applied:'已报名',interview:'待面试',accepted:'已通过'};const statusIcons={saved:'📌',applied:'📝',interview:'🎙️',accepted:'🎉'};
  const pipeline=document.getElementById('applicationPipeline');
  const activeApps=[];savedClubs.forEach((data,clubId)=>{if(data.status!=='saved'){const club=clubs.find(c=>c.id===clubId);if(club)activeApps.push({club,data,clubId});}});
  if(!activeApps.length){pipeline.innerHTML='<div class="tracker-empty"><div class="empty-icon">📋</div><h3>还没有报名任何社团</h3><p>去看看推荐结果或浏览社团吧。</p><button class="btn btn-primary" onclick="navigateTo(\'explore\')">探索社团</button></div>';return;}
  const stages=['applied','interview','accepted'];
  pipeline.innerHTML=`<div class="pipeline-section"><h3>申请进行中</h3><div class="pipeline-cards">${activeApps.map(({club,data,clubId})=>{
    const nextEvent=data.status==='interview'?'9月25日 面试':data.status==='applied'?'等待筛选中':'已录取！';const si=stages.indexOf(data.status);
    return `<div class="pipeline-card"><div class="pipeline-card-header"><div class="pipeline-club-info"><div class="club-icon-sm" style="background:${club.iconBg};color:#fff">${club.icon}</div><div><strong>${club.name}</strong><span class="pipeline-score">${data.matchScore}% 匹配</span></div></div><span class="status-badge status-${data.status}">${statusIcons[data.status]} ${statusLabels[data.status]}</span></div><div class="pipeline-progress"><div class="pipeline-step ${si>=0?'done':''}">报名</div><div class="pipeline-line ${si>=1?'done':''}"></div><div class="pipeline-step ${si>=1?'done':''}">面试</div><div class="pipeline-line ${si>=2?'done':''}"></div><div class="pipeline-step ${si>=2?'done':''}">录取</div></div><div class="pipeline-card-footer"><span>📅 ${nextEvent}</span><div class="pipeline-actions">${data.status==='applied'?`<button class="btn btn-outline btn-sm" onclick="updateStatus('${clubId}','interview')">约面试</button>`:''}${data.status==='interview'?`<button class="btn btn-success btn-sm" onclick="updateStatus('${clubId}','accepted');joinedClubs.add('${clubId}');renderMyClub()">已通过</button>`:''}<button class="btn btn-danger btn-sm" onclick="savedClubs.delete('${clubId}');renderMyClub()">撤回</button></div></div></div>`;
  }).join('')}</div></div>`;
}
function updateStatus(id,status){const e=savedClubs.get(id);if(e){e.status=status;renderMyClub();}}
function renderJoinedClubs(){
  const grid=document.getElementById('joinedGrid');
  if(!joinedClubs.size){grid.innerHTML='<div class="tracker-empty"><div class="empty-icon">🏠</div><h3>还没有加入任何社团</h3></div>';return;}
  let html='';joinedClubs.forEach(id=>{const club=clubs.find(c=>c.id===id);if(!club)return;const ce=allEvents.filter(e=>e.clubId===id).slice(0,2);
    html+=`<div class="joined-card"><div class="joined-card-header"><div class="club-icon-sm" style="background:${club.iconBg};color:#fff">${club.icon}</div><div><strong>${club.name}</strong><span class="card-category">${club.category}</span></div></div><div class="joined-card-body"><div class="joined-stat"><span>身份</span><strong>成员</strong></div><div class="joined-stat"><span>每周投入</span><strong>${club.timeCommitment}</strong></div><div class="joined-stat"><span>社团人数</span><strong>${club.memberCount}</strong></div></div>${ce.length?`<div class="joined-events"><h5>近期活动</h5>${ce.map(e=>`<div class="joined-event-item"><span class="event-badge">${e.type}</span>${e.title} · ${e.date}</div>`).join('')}</div>`:''}</div>`;});
  grid.innerHTML=html;
}
function renderSchedule(){
  const myClubIds=new Set([...joinedClubs]);savedClubs.forEach((d,id)=>{if(d.status!=='saved')myClubIds.add(id);});
  const myEvents=allEvents.filter(e=>!e.clubId||myClubIds.has(e.clubId)).sort((a,b)=>a.date.localeCompare(b.date));
  const view=document.getElementById('scheduleView');
  if(!myEvents.length){view.innerHTML='<div class="tracker-empty"><p>暂无相关活动</p></div>';return;}
  view.innerHTML=myEvents.map(ev=>{const d=new Date(ev.date);const club=ev.clubId?clubs.find(c=>c.id===ev.clubId):null;
    return `<div class="schedule-item"><div class="schedule-date"><span class="event-month">${d.getMonth()+1}月</span><span class="event-day">${d.getDate()}</span></div><div class="schedule-info"><h4>${ev.title}</h4><p>${ev.location} · ${ev.time}</p><div class="schedule-meta"><span class="event-badge">${ev.type}</span>${club?`<span class="schedule-club">${club.icon} ${club.name}</span>`:''}</div></div></div>`;}).join('');
}
function renderSavedGrid(){
  const grid=document.getElementById('savedGrid');const savedList=[];
  savedClubs.forEach((data,id)=>{if(data.status==='saved'){const c=clubs.find(cl=>cl.id===id);if(c)savedList.push({club:c,data,id});}});
  if(!savedList.length){grid.innerHTML='<div class="tracker-empty"><div class="empty-icon">💾</div><h3>收藏夹是空的</h3><p>浏览社团时点「收藏」即可添加。</p></div>';return;}
  grid.innerHTML=savedList.map(({club,data,id})=>`<div class="saved-card"><div class="saved-card-header"><div class="club-icon-sm" style="background:${club.iconBg};color:#fff">${club.icon}</div><div><strong>${club.name}</strong><span class="card-category">${club.category}</span></div>${data.matchScore?`<span class="saved-match">${data.matchScore}%</span>`:''}</div><p>${club.mission.substring(0,60)}...</p><div class="saved-card-actions"><button class="btn btn-primary btn-sm" onclick="applyClub('${id}',${data.matchScore})">报名</button><button class="btn btn-outline btn-sm" onclick="openClubDetail('${id}')">详情</button><button class="btn btn-danger btn-sm" onclick="savedClubs.delete('${id}');renderMyClub()">移除</button></div></div>`).join('');
}

// ==================== ADMIN ====================
function renderAdminApplicants(filter){
  const f=filter||'all';const filtered=f==='all'?mockApplicants:mockApplicants.filter(a=>a.status===f);
  const sl={new:'新报名',review:'筛选中',interview:'待面试',accepted:'已录取'};
  document.getElementById('applicantList').innerHTML=filtered.map(a=>`<div class="applicant-card"><div class="candidate-avatar">${a.avatar}</div><div class="applicant-info"><div class="applicant-name"><strong>${a.name}</strong><span>${a.major} · ${a.year}</span></div><div class="applicant-meta"><span class="applicant-interest">${a.interests}</span><span class="score-badge">${a.match}% 匹配</span><span class="status-badge status-${a.status}">${sl[a.status]}</span></div></div><div class="applicant-actions">${a.status==='new'?'<button class="btn btn-outline btn-sm">查看简历</button><button class="btn btn-primary btn-sm">进入筛选</button>':''}${a.status==='review'?'<button class="btn btn-outline btn-sm">查看简历</button><button class="btn btn-primary btn-sm">约面试</button>':''}${a.status==='interview'?'<button class="btn btn-outline btn-sm">面试记录</button><button class="btn btn-success btn-sm">录取</button>':''}${a.status==='accepted'?'<button class="btn btn-outline btn-sm">查看资料</button>':''}</div></div>`).join('');
}
function filterApplicants(status,btn){document.querySelectorAll('.applicant-filters .filter-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');renderAdminApplicants(status);}
function renderAdminEvents(){
  const ce=allEvents.filter(e=>e.clubId==='consulting'||!e.clubId);
  document.getElementById('adminEventsList').innerHTML=ce.map(ev=>{const d=new Date(ev.date);const isPast=d<new Date();
    return `<div class="admin-event-card ${isPast?'past':''}"><div class="admin-event-left"><div class="event-date"><span class="event-month">${d.getMonth()+1}月</span><span class="event-day">${d.getDate()}</span></div><div class="admin-event-info"><h4>${ev.title}</h4><p>${ev.location} · ${ev.time}</p><span class="event-badge">${ev.type}</span></div></div><div class="admin-event-actions"><button class="btn btn-outline btn-sm">编辑</button>${!isPast?'<button class="btn btn-ghost btn-sm" style="color:#ef4444">取消</button>':''}</div></div>`;}).join('');
}
function showNewEventForm(){document.getElementById('newEventForm').style.display='block'}
function hideNewEventForm(){document.getElementById('newEventForm').style.display='none'}
function addNewEvent(){alert('活动已发布！（演示）');hideNewEventForm();}
function renderAdminMembers(){
  const sl={active:'在任',new:'新成员'};
  document.getElementById('membersGrid').innerHTML=mockMembers.map(m=>`<div class="member-card"><div class="candidate-avatar">${m.avatar}</div><div class="member-info"><strong>${m.name}</strong><span>${m.role} · ${m.dept}</span><span class="member-meta">${m.year} · ${m.joinDate} 加入</span></div><span class="status-badge status-${m.status==='new'?'new':'accepted'}">${sl[m.status]}</span></div>`).join('');
}

// ==================== SMART AI CHAT ====================
function toggleChat(){document.getElementById('chatSection').classList.toggle('collapsed')}
function sendChat(){
  const input=document.getElementById('chatInput');const msg=input.value.trim();if(!msg)return;
  addChatMsg(msg,'user');input.value='';
  chatHistory.push({role:'user',text:msg});
  // Show typing indicator
  const typingId = showTyping();
  setTimeout(()=>{
    removeTyping(typingId);
    const response = genSmartResponse(msg);
    addChatMsg(response,'bot');
    chatHistory.push({role:'bot',text:response});
  }, 600+Math.random()*800);
}
function addChatMsg(text,sender){
  const c=document.getElementById('chatMessages');const div=document.createElement('div');
  div.className=`chat-msg ${sender}`;
  div.innerHTML=`<span class="chat-msg-avatar">${sender==='bot'?'🤖':'👤'}</span><div class="chat-msg-content">${text}</div>`;
  c.appendChild(div);c.scrollTop=c.scrollHeight;
}
function showTyping(){
  const c=document.getElementById('chatMessages');const div=document.createElement('div');
  div.className='chat-msg bot typing-indicator';div.id='typing-'+Date.now();
  div.innerHTML='<span class="chat-msg-avatar">🤖</span><div class="chat-msg-content"><span class="typing-dots"><span>.</span><span>.</span><span>.</span></span></div>';
  c.appendChild(div);c.scrollTop=c.scrollHeight;return div.id;
}
function removeTyping(id){const el=document.getElementById(id);if(el)el.remove();}

function genSmartResponse(msg) {
  const m = msg;
  const hasProfile = matchResults.length > 0;
  const top = hasProfile ? matchResults.slice(0,5) : [];
  const topNames = top.map(c=>c.name);

  // ---- Context helpers ----
  const savedNames = []; savedClubs.forEach((d,id)=>{const c=clubs.find(cl=>cl.id===id);if(c)savedNames.push(c.name);});
  const joinedNames = [...joinedClubs].map(id=>clubs.find(c=>c.id===id)?.name).filter(Boolean);
  const appliedNames = []; savedClubs.forEach((d,id)=>{if(d.status!=='saved'){const c=clubs.find(cl=>cl.id===id);if(c)appliedNames.push(c.name);}});
  const lastBotMsg = chatHistory.filter(h=>h.role==='bot').pop()?.text || '';
  const lastUserMsg = chatHistory.filter(h=>h.role==='user').slice(-2,-1)[0]?.text || '';

  // ---- Try to find club names mentioned ----
  const mentionedClubs = clubs.filter(c => m.includes(c.name) || m.includes(c.id));

  // ---- Compare two clubs ----
  if ((m.includes('对比') || m.includes('比较') || m.includes('区别') || m.includes('哪个好') || m.includes('还是')) && mentionedClubs.length >= 2) {
    const [a,b] = mentionedClubs;
    const ma = matchResults.find(x=>x.id===a.id), mb = matchResults.find(x=>x.id===b.id);
    return `<strong>${a.name} vs ${b.name}</strong>，帮你拆解一下：\n\n` +
      `<strong>⏰ 时间：</strong>${a.name} ${a.timeCommitment}，${b.name} ${b.timeCommitment}\n` +
      `<strong>📋 门槛：</strong>${a.name}「${a.difficultyLabel}」，${b.name}「${b.difficultyLabel}」\n` +
      `<strong>🎯 匹配：</strong>${ma?a.name+' '+ma.matchScore+'%':'未测评'}，${mb?b.name+' '+mb.matchScore+'%':'未测评'}\n` +
      `<strong>🧠 氛围：</strong>${a.name} 偏${a.style==='project'?'实战做项目':a.style==='competitive'?'竞赛导向':a.style==='casual'?'轻松社交':'成长进阶'}，${b.name} 偏${b.style==='project'?'实战做项目':b.style==='competitive'?'竞赛导向':b.style==='casual'?'轻松社交':'成长进阶'}\n\n` +
      `我的建议：${ma&&mb?(ma.matchScore>=mb.matchScore?`综合来看 <strong>${a.name}</strong> 跟你更搭，但两个都不错`:`<strong>${b.name}</strong> 跟你匹配度更高一些`):'做完测评我能给你更精准的判断'}。当然，最终还是看你更看重哪方面。`;
  }

  // ---- Ask about a specific club ----
  if (mentionedClubs.length === 1) {
    const c = mentionedClubs[0];
    const mc = matchResults.find(x=>x.id===c.id);
    const matchInfo = mc ? `跟你的匹配度是 <strong>${mc.matchScore}%</strong>。${mc.explanation}` : '你还没做测评，做完我能告诉你具体匹配度。';
    const nextEvent = allEvents.find(e=>e.clubId===c.id);
    const eventInfo = nextEvent ? `\n\n📅 最近的活动：<strong>${nextEvent.title}</strong>（${nextEvent.date}，${nextEvent.location}），可以去了解一下。` : '';
    return `<strong>${c.name}</strong> 的情况：\n\n${c.mission}\n\n⏰ 每周 ${c.timeCommitment}，门槛「${c.difficultyLabel}」，目前 ${c.memberCount} 名成员。\n\n🤖 ${matchInfo}${eventInfo}\n\n想了解更多可以点社团详情页，或者问我任何具体问题。`;
  }

  // ---- Follow-up context ----
  if ((m.includes('第一个') || m.includes('第二个') || m.includes('第三个') || m.includes('推荐的')) && hasProfile) {
    const idx = m.includes('第一')?0:m.includes('第二')?1:m.includes('第三')?2:0;
    const c = top[idx];
    if(c) return `你说的是 <strong>${c.name}</strong>（匹配度 ${c.matchScore}%）。${c.explanation}\n\n${c.mission}\n\n每周 ${c.timeCommitment}，门槛「${c.difficultyLabel}」。要不要我帮你跟其他社团对比一下？`;
  }

  // ---- "My situation" queries ----
  if (m.includes('我的') && (m.includes('匹配') || m.includes('推荐') || m.includes('结果'))) {
    if (!hasProfile) return '你还没做测评呢！先去做个 2 分钟小测评，做完我就能给你量身推荐了。简历也可以一起上传，分析更精准~';
    return `根据你的画像，最推荐这三个：\n\n🥇 <strong>${top[0].name}</strong>（${top[0].matchScore}%）—— ${top[0].explanation.split('，')[0]}\n🥈 <strong>${top[1].name}</strong>（${top[1].matchScore}%）—— ${top[1].explanation.split('，')[0]}\n🥉 <strong>${top[2].name}</strong>（${top[2].matchScore}%）—— ${top[2].explanation.split('，')[0]}\n\n完整的组合方案在推荐结果页里，包括主攻、探索和轻参与的搭配建议。有什么想深入了解的吗？`;
  }

  if (m.includes('报了') || m.includes('申请了') || m.includes('报名了') || m.includes('我的进度')) {
    if (!appliedNames.length) return '你目前还没报名任何社团。要不要我帮你看看哪些最适合先报？';
    return `你目前的申请情况：\n\n${appliedNames.map(n=>'• '+n).join('\n')}\n\n${joinedNames.length?`已加入：${joinedNames.join('、')}。\n\n`:''}去「我的社团」页面可以看到详细进度和近期活动安排。还有什么想问的？`;
  }

  // ---- Time management ----
  if (m.includes('时间不够') || m.includes('太忙') || m.includes('课多') || m.includes('学业')) {
    const light = clubs.filter(c=>c.timeHours<=2.5).map(c=>`<strong>${c.name}</strong>（${c.timeCommitment}）`);
    return `理解，学业最重要！时间紧的话看看这些：\n\n${light.join('\n')}\n\n都是每周 1-3 小时，不影响上课和复习。我的建议是先加一个轻松的，学期中有余力了再考虑多加。千万别一上来就报太多，容易全都不了了之。`;
  }

  if (m.includes('报太多') || m.includes('加太多') || m.includes('选不过来') || m.includes('精力分配')) {
    return `这是新生最常见的坑！我的建议：\n\n<strong>黄金法则：1 + 1 + 1</strong>\n• 1 个核心社团：投入最多精力，深度参与\n• 1 个探索社团：试试新方向，觉得不合适随时退\n• 1 个轻松社团：纯当放松，无压力\n\n三个加起来每周不超过 8-10 小时比较健康。${hasProfile?`按你的画像，我建议主攻 <strong>${topNames[0]}</strong>，探索 <strong>${topNames[1]}</strong>，轻松参与一个运动类的。`:'做完测评我可以帮你具体规划。'}`;
  }

  // ---- Specific scenarios ----
  if ((m.includes('简历') || m.includes('求职') || m.includes('实习')) && (m.includes('不') || m.includes('轻松') || m.includes('卷'))) {
    return '对简历有帮助但不卷的社团：\n\n• <strong>青年志愿团</strong> —— 志愿时长认证，每周 2-4 小时，来了就能加\n• <strong>新传工作室</strong> —— 做出来的内容直接当作品集，不设门槛\n• <strong>光影社</strong> —— 摄影作品也是加分项，氛围最轻松\n\n这三个的共同特点是：有实际产出（证书/作品），但不会太占精力。';
  }
  if (m.includes('社恐') || m.includes('内向') || m.includes('害羞') || (m.includes('不太') && (m.includes('说话') || m.includes('社交')))) {
    return '完全理解！推荐几个「社恐友好」的社团：\n\n• <strong>光影社</strong> —— 一起拍照修片，不用尬聊就能熟起来\n• <strong>翰墨书法社</strong> —— 安安静静写字，一群「安静型选手」\n• <strong>夜跑团</strong> —— 跑步时不用说话，跑完自然就聊开了\n\n等你慢慢适应了，<strong>辩论队</strong>能帮你突破表达瓶颈——他们的训练氛围很有安全感，不会让你尴尬。\n\n关键是先迈出第一步，选一个最没压力的开始。';
  }
  if (m.includes('商业') || m.includes('产品') || m.includes('管理') || m.includes('产品经理') || m.includes('咨询')) {
    return '商业/产品方向的社团矩阵：\n\n🏆 <strong>商业策略社</strong> —— 案例分析 + 企业项目，含金量最高，但竞争也最激烈\n🚀 <strong>创行社</strong> —— 创业实战，从 idea 到落地，适合有想法的人\n💻 <strong>极客工坊</strong> —— 产品+技术，做出真正能用的东西\n💰 <strong>金融研习社</strong> —— 如果你对金融也感兴趣，这个也值得考虑\n\n如果只能选一个，选 <strong>商业策略社</strong>。如果选两个，加一个 <strong>极客工坊</strong> 或 <strong>创行社</strong> 做互补。想要我帮你对比其中两个吗？';
  }
  if (m.includes('技术') || m.includes('编程') || m.includes('代码') || m.includes('程序') || m.includes('ai') || m.includes('人工智能') || m.includes('数据')) {
    return '技术方向的选择：\n\n💻 <strong>极客工坊</strong> —— 全栈开发，从设计到上线，适合想做产品的\n📈 <strong>数据科学俱乐部</strong> —— Python + 机器学习 + Kaggle 竞赛，适合想搞 AI/数据的\n🚀 <strong>创行社</strong> —— 用技术做创业项目，技术+商业交叉\n\n两个可以一起加，<strong>极客工坊</strong>偏应用开发，<strong>数据科学</strong>偏算法分析，看你更喜欢哪个方向。';
  }
  if (m.includes('金融') || m.includes('投资') || m.includes('股票') || m.includes('基金')) {
    return '<strong>金融研习社</strong> 是金融方向的不二之选——管真钱、写真研报、做金融建模。核心成员大多拿到了中金、中信、高盛的实习。\n\n但门槛确实高（层层选拔），如果担心选不上：\n• <strong>数据科学俱乐部</strong> 也能学量化分析\n• <strong>商业策略社</strong> 的金融相关项目也不少\n\n建议先冲金融研习社，同时保底报一个策略社。';
  }
  if (m.includes('佛') || m.includes('摸鱼') || m.includes('轻松') || m.includes('不累') || m.includes('随便') || m.includes('躺平')) {
    return '佛系社团 TOP 3：\n\n🏸 <strong>羽毛球协会</strong> —— 打球吃饭一条龙，每周 1-2 小时\n🏃 <strong>夜跑团</strong> —— 跑完一起夜宵，跑出好状态\n📸 <strong>光影社</strong> —— 有空就拍没空不拍，零压力\n\n这三个都是来了就能加、没有考核、随时可以摸鱼的。选一个让自己开心就行~';
  }
  if (m.includes('运动') || m.includes('健身') || m.includes('跑步') || m.includes('打球')) {
    return '运动类社团：\n\n🏸 <strong>羽毛球协会</strong> —— 最轻松，1-2 小时/周\n🏃 <strong>夜跑团</strong> —— 跑步搭子，1-3 小时/周\n💃 <strong>舞团 STAGE</strong> —— 跳舞健身 + 上台表演，4-6 小时/周\n\n想轻松就选前两个，想有挑战感选舞团。羽毛球和夜跑可以同时加，不冲突。';
  }
  if (m.includes('音乐') || m.includes('乐队') || m.includes('唱歌') || m.includes('吉他') || m.includes('乐器')) {
    return '<strong>回声乐团</strong> 就是你要找的！玩乐队、做原创、上舞台。校园音乐节的主力，不管你弹什么唱什么，都有位置。\n\n每周 3-5 小时排练，有免费排练室用。最近 10 月 12 号有校园音乐节，可以先去看看氛围。';
  }
  if (m.includes('书法') || m.includes('写字') || m.includes('静心') || m.includes('焦虑') || m.includes('压力大')) {
    return '推荐 <strong>翰墨书法社</strong>——写字就是最好的减压方式。每周 1-2 小时，来了就能加，笔墨纸砚社团提供。\n\n还有 <strong>光影社</strong> 也很治愈——拿着相机走走拍拍，换个视角看世界。\n\n如果想更直接地释放精力，<strong>夜跑团</strong> 跑完之后那种通透感也很爽。';
  }
  if (m.includes('比赛') || m.includes('竞赛') || m.includes('拿奖') || m.includes('名次')) {
    return '想拼比赛的话，这几个社团战绩最硬：\n\n🎤 <strong>辩论队</strong> —— 全国赛八强常客\n📊 <strong>商业策略社</strong> —— 全国案例赛冠军\n💰 <strong>金融研习社</strong> —— 投资路演大赛\n📈 <strong>数据科学俱乐部</strong> —— Kaggle 银牌\n🌐 <strong>模拟联合国</strong> —— 全国最佳代表\n\n比赛经历写在简历上很有分量。建议选一个你最感兴趣的方向深入打。';
  }
  if (m.includes('朋友') || m.includes('认识人') || m.includes('孤独') || m.includes('融入') || m.includes('没人玩')) {
    return '想交朋友，这几个社团氛围最好：\n\n🏸 <strong>羽毛球协会</strong> —— 200+ 球友，打完球一起吃饭\n🤲 <strong>青年志愿团</strong> —— 一起做好事特别容易交心\n📸 <strong>光影社</strong> —— 兴趣相投自然就熟了\n🏃 <strong>夜跑团</strong> —— 400人，跑完夜宵局是社交高光时刻\n\n这几个共同特点：门槛低、氛围友好、不是那种进去了还很生疏的感觉。放心大胆去！';
  }
  if (m.includes('怎么选') || m.includes('选不好') || m.includes('纠结') || m.includes('不知道选')) {
    if (hasProfile) return `根据你的画像，我建议这样配：\n\n🎯 主攻：<strong>${topNames[0]}</strong>（${top[0].matchScore}% 匹配）\n🔍 探索：<strong>${topNames[1]}</strong>（${top[1].matchScore}%）\n☕ 轻松：找一个运动或文化类的（比如羽毛球或光影社）\n\n先报这三个，等期中考完看看精力再调整。想听更具体的分析可以告诉我你在纠结哪两个。`;
    return '别纠结，做个 2 分钟测评，AI 直接帮你出方案。比自己想半天效率高多了~上传简历的话分析更精准，两个一起走最佳。';
  }
  if (m.includes('面试') || m.includes('怎么准备') || m.includes('选拔')) {
    return '社团面试不用太紧张，大部分是聊天性质的。几个建议：\n\n1. <strong>了解社团</strong>：去详情页看看他们做什么、过往成果\n2. <strong>说清动机</strong>：为什么想加这个社团，不用说得很高大上，真诚最重要\n3. <strong>展示匹配</strong>：你的经历/兴趣跟社团方向有什么关联\n4. <strong>问问题</strong>：面试结束问一两个问题，体现你的思考\n\n「层层选拔」型的（商业策略社、金融研习社）可能会有案例分析，可以提前做几道练练手。';
  }
  if (m.includes('谢') || m.includes('好的') || m.includes('明白') || m.includes('懂了') || m.includes('收到')) {
    return '不客气！有任何问题随时来问。祝你找到最合适的社团，校园生活愉快~ 🎉';
  }

  // ---- Fallback: smart contextual ----
  if (hasProfile) {
    return `好问题！结合你的画像，我觉得最值得你关注的是 <strong>${topNames[0]}</strong> 和 <strong>${topNames[1]}</strong>。\n\n你可以试试这些问法：\n• "帮我对比一下 ${topNames[0]} 和 ${topNames[1]}"\n• "我时间不太够怎么办"\n• "哪个社团最容易交朋友"\n• 或者直接说一个社团名字，我帮你深入分析\n\n随便聊，我都在~`;
  }
  return `好问题！说得再具体点我能帮你选得更准，比如：\n\n• "我想找不太卷但对简历有帮助的"\n• "我比较内向，想找适合社恐的"\n• "帮我对比一下商业策略社和创行社"\n• "我每周只有 2 小时，有什么选择"\n\n或者先去做个 <strong>2 分钟测评</strong>（可以同时上传简历），我给你出一份完整的推荐报告！`;
}

// ==================== FEATURED ====================
function renderFeaturedClubs(){
  const featured=clubs.slice(0,6);
  document.getElementById('featuredClubsGrid').innerHTML=featured.map(club=>{
    const dc=club.difficulty==='low'?'diff-tag-easy':club.difficulty==='medium'?'diff-tag-medium':'diff-tag-hard';
    return `<div class="featured-card" onclick="openClubDetail('${club.id}')"><div class="featured-card-header"><div class="featured-card-icon" style="background:${club.iconBg};color:#fff">${club.icon}</div><div><h4>${club.name}</h4><span class="card-category">${club.category}</span></div></div><p>${club.mission}</p><div class="featured-card-tags"><span class="featured-tag time-tag">⏰ ${club.timeCommitment}</span><span class="featured-tag ${dc}">${club.difficultyLabel}</span></div></div>`;
  }).join('');
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded',()=>{
  renderFeaturedClubs();
  savedClubs.set('consulting',{status:'interview',matchScore:94});
  savedClubs.set('entrepreneurship',{status:'applied',matchScore:87});
  savedClubs.set('photography',{status:'saved',matchScore:78});
});
