const franchiseOrder=['coj','gta','witcher','doom','fallout','ac','re','rdr','farcry',...Object.keys(extraFranchises)];
const statuses=['Не начата','В процессе','Пройдена','Заброшена','На паузе'];
const ratingCriteria=[['gameplay','Геймплей'],['story','Сюжет'],['graphics','Графика и визуал'],['sound','Музыка и звук'],['atmosphere','Атмосфера']];
const storageKey='gameArchiveDatabaseV1';
let activeFranchise='coj';
let franchiseGames=loadDatabase();
let games=franchiseGames[activeFranchise];
let collectionView='grid';
let editingGameId=null;
let editingFranchiseId=activeFranchise;
let currentPage='home';
let gameReturnPage='library';
let gameReturnFranchise='coj';
let detailGameId=null;
let detailFranchiseId='coj';
let seriesSearchTimer=0;
let collectionSearchTimer=0;
let ratingPopoverContext=null;
let ratingDialogDraft={rating:'',scores:emptyRatingScores(),ratedAt:''};
let pendingDeleteGame=null;
const franchiseArtwork={coj:'assets/coj-frontier-clean.png',gta:'assets/gta-night-drive.png',witcher:'assets/witcher-continent.png',doom:'assets/doom-mars-gate.png',fallout:'assets/fallout-wasteland.png',ac:'assets/assassins-rooftops.png',re:'assets/resident-evidence.png',rdr:'assets/rdr-frontier.png',farcry:'assets/farcry-outpost.png',sevenDays:'assets/series-7-days.png',battlefield:'assets/series-battlefield.png',ark:'assets/series-ark.png',bioshock:'assets/series-bioshock.png',borderlands:'assets/series-borderlands.png',callOfDuty:'assets/series-call-of-duty.png',counterStrike:'assets/series-counter-strike.png',dayOfDefeat:'assets/series-day-of-defeat.png',dayz:'assets/series-dayz.png',deadIsland:'assets/series-dead-island.png',deepRock:'assets/series-deep-rock.png',halfLife:'assets/series-half-life.png',metro:'assets/series-metro.png',mountBlade:'assets/series-mount-blade.png',elderScrolls:'assets/series-elder-scrolls.png',walkingDead:'assets/series-walking-dead.png',middleEarth:'assets/series-middle-earth.png',slayTheSpire:'assets/series-slay-spire.png',other:'assets/series-other.png'};
const franchiseVisualStyles={operator911:'dispatch',poolians:'club',aWayOut:'cinematic',actingLessons:'stage',alienSwarm:'scifi',back4Blood:'horror',blackwake:'naval',bloons:'playful',brotato:'arcade',chivalry:'medieval',detroit:'cyber',domeKeeper:'mining',fear:'horror',gameDevTycoon:'studio',garrysMod:'sandbox',hallsOfTorment:'dungeon',hotlineMiami:'neon',injustice:'heroic',killingFloor:'horror',kingdomCome:'medieval',madMax:'wasteland',mecchaChameleon:'mech',medalOfHonor:'military',noMoreRoom:'horror',pubg:'military',rocketLeague:'sports',ryse:'roman',civilization:'strategy',siGame:'quiz',sniperGhostWarrior:'stealth',superhot:'minimal',swordsSandals:'arena',terraria:'pixel',bindingIsaac:'surreal',lastStand:'survival',ultimateZombieDefense:'survival',unturned:'voxel',vampireSurvivors:'gothic',warThunder:'military',wardogs:'tactical'};
function getFranchiseArtwork(seriesId){
  if(franchiseArtwork[seriesId])return franchiseArtwork[seriesId];
  if(standaloneFranchiseArtworkPaths?.[seriesId])return standaloneFranchiseArtworkPaths[seriesId];
  const sourceName=standaloneFranchiseArtworkGames?.[seriesId];
  const source=sourceName?gameCoverSources[seriesId]?.[sourceName]:null;
  if(typeof source==='number')return 'https://cdn.akamai.steamstatic.com/steam/apps/'+source+'/header.jpg';
  if(typeof source==='string'&&source)return source;
  return 'assets/fallout-wasteland.png';
}
function getGameCoverUrl(seriesId,game){const source=gameCoverSources[seriesId]?.[game.name];if(typeof source==='number')return 'https://cdn.akamai.steamstatic.com/steam/apps/'+source+'/header.jpg';return source||getFranchiseArtwork(seriesId)}


function seedGames(id){return franchises[id].games.map((g,i)=>({id:i+1,name:g[0],year:g[1],order:g[2],platforms:g[3],status:'Не начата',rating:'',scores:emptyRatingScores(),ratedAt:'',hours:'',favorite:false,notes:'',startedAt:'',finishedAt:'',achievements:'',updatedAt:''}))}
function emptyRatingScores(){return Object.fromEntries(ratingCriteria.map(([key])=>[key,'']))}
function normalizeScores(value){const source=value&&typeof value==='object'?value:{};return Object.fromEntries(ratingCriteria.map(([key])=>{const score=Number(source[key]);return [key,source[key]!==''&&source[key]!==null&&Number.isInteger(score)&&score>=1&&score<=5?score:'']}))}
function calculateRating(scores){const values=ratingCriteria.map(([key])=>scores?.[key]).filter(value=>value!==''&&value!==null&&Number.isFinite(Number(value))).map(Number);return values.length?Math.round(values.reduce((sum,value)=>sum+value,0)/values.length*10)/10:''}
function normalizeRating(value){const legacy={Хорошо:4.5,Нормально:3.5,Плохо:2};if(value===null||value===undefined||value==='')return '';if(typeof value==='string'&&Object.hasOwn(legacy,value.trim()))return legacy[value.trim()];const score=Number(value);if(!Number.isFinite(score))return '';const normalized=score>5?score/2:score;return normalized>=1&&normalized<=5?Math.round(normalized*10)/10:''}
function formatRating(value){return Number(value).toFixed(1)}
function formatArchiveDate(value){
  if(!value)return '';
  const text=String(value).trim();
  const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(iso){const year=Number(iso[1]),month=Number(iso[2]),day=Number(iso[3]),date=new Date(Date.UTC(year,month-1,day));if(date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day)return `${String(day).padStart(2,'0')}.${String(month).padStart(2,'0')}.${year}`}
  const date=new Date(text);
  return Number.isNaN(date.getTime())?'':`${String(date.getDate()).padStart(2,'0')}.${String(date.getMonth()+1).padStart(2,'0')}.${date.getFullYear()}`;
}
function ratedDateLabel(game){return formatArchiveDate(game.ratedAt||game.endDate||game.finishedAt||game.updatedAt)||'Оценено ранее'}
function russianCountWord(count,forms){return forms[new Intl.PluralRules('ru').select(count)]||forms.other}
function iconSvg(name){
  const paths={rune:'<path d="M9 1.8 16.2 9 9 16.2 1.8 9 9 1.8Z"/><path d="M9 5v8M5 9h8"/>',search:'<circle cx="7.6" cy="7.6" r="4.7"/><path d="m11.1 11.1 4 4"/>',home:'<path d="M3 15.5h12M5 15.5V8.2l4-5.7 4 5.7v7.3M7 15.5V10h4v5.5M2.4 8.3 9 2l6.6 6.3"/>',scroll:'<path d="M4 2.5h9.5v13H4zM4 4.5H2.5v11h9M6.5 5.5h5M6.5 8h5M6.5 10.5h3.7"/><path d="m11 2.5 2.5 2.5"/>',library:'<path d="M2.5 5h13v10.5h-13zM2.5 7.5h13M6 5V2.5h6V5M6 10h2.5v3H6zM10 10h3"/><path d="M4.5 5V3.5M13.5 5V3.5"/>',export:'<path d="M9 2v10M5.5 8.5 9 12l3.5-3.5M3 11.5v4h12v-4"/>',import:'<path d="M9 12V2M5.5 5.5 9 2l3.5 3.5M3 10.5v5h12v-5"/>',grid:'<rect x="2.5" y="2.5" width="5" height="5"/><rect x="10.5" y="2.5" width="5" height="5"/><rect x="2.5" y="10.5" width="5" height="5"/><rect x="10.5" y="10.5" width="5" height="5"/>',list:'<path d="M6 4h9M6 9h9M6 14h9"/><path d="M2.5 4h.1M2.5 9h.1M2.5 14h.1"/>',calendar:'<rect x="2.5" y="4" width="13" height="11.5"/><path d="M5.5 2.5v3M12.5 2.5v3M2.5 7h13"/>',shield:'<path d="M9 2 14.5 4v4.5c0 3.2-2.2 5.6-5.5 7.5-3.3-1.9-5.5-4.3-5.5-7.5V4L9 2Z"/><path d="m6.5 8.7 1.7 1.7 3.4-3.5"/>',hourglass:'<path d="M4 2.5h10M4 15.5h10M5 3c0 3 1.6 4.1 4 6-2.4 1.9-4 3-4 6M13 3c0 3-1.6 4.1-4 6 2.4 1.9 4 3 4 6"/>',play:'<path d="M4 2.5 14.5 9 4 15.5V2.5Z"/>',check:'<path d="m3 9 4 4 8-8"/>'};
  return `<svg class="icon-svg" aria-hidden="true" viewBox="0 0 18 18">${paths[name]||paths.rune}</svg>`;
}
function localizeArchiveLabel(value){
  const phrases={'SURVIVAL HORROR':'ХОРРОР НА ВЫЖИВАНИЕ','OPEN WORLD':'ОТКРЫТЫЙ МИР','DARK FANTASY':'ТЁМНОЕ ФЭНТЕЗИ','POST-APOCALYPTIC':'ПОСТАПОКАЛИПСИС','SCI-FI':'НАУЧНАЯ ФАНТАСТИКА','TOP-DOWN ACTION':'ЭКШЕН С ВИДОМ СВЕРХУ','IMMERSIVE SIM':'ИММЕРСИВНЫЙ СИМУЛЯТОР','DECKBUILDER':'КОЛОДОСТРОИТЕЛЬНАЯ ИГРА','SINGLE-PLAYER':'ОДИНОЧНАЯ ИГРА','CUE SPORTS':'БИЛЬЯРД','PRISON BREAK':'ПОБЕГ ИЗ ТЮРЬМЫ','VISUAL NOVEL':'ВИЗУАЛЬНАЯ НОВЕЛЛА','CO-OP':'КООПЕРАТИВ','TOWER DEFENSE':'ЗАЩИТА БАШЕН','SPACE MINING':'КОСМИЧЕСКАЯ ДОБЫЧА','BULLET HEAVEN':'РОЙ ПРОТИВНИКОВ','BATTLE ROYALE':'КОРОЛЕВСКАЯ БИТВА','TURN-BASED STRATEGY':'ПОШАГОВАЯ СТРАТЕГИЯ','PARTY GAME':'ИГРА ДЛЯ КОМПАНИИ','TURN-BASED':'ПОШАГОВЫЙ','WWII':'ВТОРАЯ МИРОВАЯ','CHERNARUS':'ЧЕРНАРУСЬ','FPS':'ШУТЕР','RPG':'РПГ','ACTION':'ЭКШЕН','WESTERN':'ВЕСТЕРН','CRIME':'КРИМИНАЛ','HISTORICAL':'ИСТОРИЧЕСКИЙ','DUNGEON':'ПОДЗЕМЕЛЬЯ','SURVIVAL':'ВЫЖИВАНИЕ','MULTIPLAYER':'СЕТЕВАЯ ИГРА','ROGUELIKE':'РОГАЛИК','ROGUELITE':'РОГАЛАЙТ','MEDIEVAL':'СРЕДНЕВЕКОВЬЕ','ANDROID':'АНДРОИД','MINING':'ДОБЫЧА','PARANORMAL':'ПАРАНОРМАЛЬНОЕ','STUDIO':'СТУДИЯ','MANAGEMENT':'УПРАВЛЕНИЕ','SANDBOX':'ПЕСОЧНИЦА','SOURCE':'SOURCE','SURVIVORS':'ВЫЖИВШИЕ','ZOMBIE':'ЗОМБИ','NAVAL':'МОРСКОЙ','MONKEYS':'ОБЕЗЬЯНЫ','SNIPER':'СНАЙПЕР','TACTICAL':'ТАКТИЧЕСКИЙ','TIME':'ВРЕМЯ','ADVENTURE':'ПРИКЛЮЧЕНИЕ','AIR':'ВОЗДУХ','LAND':'СУША','SEA':'МОРЕ','MILITARY':'ВОЕННЫЙ','CAMPAIGNS':'КАМПАНИИ','BOHEMIA':'БОГЕМИЯ','VEHICLES':'ТРАНСПОРТ','MECHA':'МЕХИ','FIGHTING':'ФАЙТИНГ','DC':'DC','WAR':'ВОЙНА','CHOICE':'ВЫБОР','DYSTOPIA':'АНТИУТОПИЯ','NEON':'НЕОН','FANTASY':'ФЭНТЕЗИ','ARENA':'АРЕНА','LOOT':'ДОБЫЧА','MAYHEM':'ХАОС','COLLECTION':'КОЛЛЕКЦИЯ','ARCHIVE':'АРХИВ','CHRONICLES':'ХРОНИКИ','RECORDS':'ЗАПИСИ','FILE':'АРХИВ','Bounty':'Добыча','Dust':'Пыль','Justice':'Справедливость','City':'Город','Crime':'Криминал','Freedom':'Свобода','Steel':'Сталь','Silver':'Серебро','Destiny':'Судьба','Hell':'Ад','Vault':'Убежище','Wasteland':'Пустошь','Memory':'Память','Secrecy':'Тайна','Legacy':'Наследие','Biohazard':'Заражение','Fear':'Страх','Outlaws':'Изгои','Honor':'Честь','Redemption':'Искупление','Chaos':'Хаос','Scavenge':'Ищи припасы','Build':'Строй','Survive':'Выживай','Squad':'Отряд','Frontline':'Передовая','Tame':'Приручи','Ascend':'Взойди'};
  let result=String(value??'');for(const [from,to] of Object.entries(phrases))result=result.replace(new RegExp(from,'gi'),to);return result.replace(/\s*·\s*/g,' · ').trim();
}
function isRated(game){return game?.rating!==''&&Number.isFinite(Number(game?.rating))&&Number(game.rating)>=1&&Number(game.rating)<=5}
function renderRatingBadge(game,franchiseId,extraClass=''){const rated=isRated(game);return `<button type="button" class="rating-badge ${extraClass}" data-rating-franchise="${escapeHtml(franchiseId)}" data-rating-game="${game.id}" aria-haspopup="dialog" aria-expanded="false" aria-controls="rating-popover" aria-label="${rated?`Оценка ${formatRating(game.rating)} из 5`: `Оценить ${escapeHtml(game.name)}`}" onclick="event.stopPropagation();openRatingCalculator(this,'${escapeHtml(franchiseId)}',${game.id})">${rated?`${iconSvg('rune')} ${formatRating(game.rating)}`:'Оценить'}</button>`}
function setRatingBadge(button,rating){if(!button)return;const rated=rating!==''&&rating!==null&&Number.isFinite(Number(rating));button.innerHTML=rated?`${iconSvg('rune')} ${formatRating(rating)}`:'Оценить';button.setAttribute('aria-label',rated?`Оценка ${formatRating(rating)} из 5`:'Оценить игру')}
function normalizeGameRatings(game){const scores=normalizeScores(game.scores);const computed=calculateRating(scores);return {scores,rating:computed!==''?computed:normalizeRating(game.rating)}}
function getRatingState(){
  if(!ratingPopoverContext)return null;
  if(ratingPopoverContext.mode==='dialog')return ratingDialogDraft;
  return franchiseGames[ratingPopoverContext.franchiseId]?.find(game=>game.id===ratingPopoverContext.gameId)||null;
}
function renderRatingCalculator(){
  const state=getRatingState();if(!state)return;
  const game=ratingPopoverContext.gameId===null?null:franchiseGames[ratingPopoverContext.franchiseId]?.find(item=>item.id===ratingPopoverContext.gameId);
  document.getElementById('rating-popover-title').textContent=game?.name||document.getElementById('game-name').value.trim()||'Оценка игры';
  const score=state.rating;
  document.getElementById('rating-popover-total').textContent=isRated({rating:score})?`Итоговый балл · ${formatRating(score)} / 5`:'Выбери оценки по критериям';
  const savedState=document.getElementById('rating-saved-state');
  const isDraft=ratingPopoverContext.mode==='dialog'&&ratingPopoverContext.gameId===null&&ratingPopoverContext.draftChanged;
  savedState.textContent=ratingPopoverContext.saved?'✓ Оценка сохранена':isDraft?'✓ В форме':'';
  savedState.classList.toggle('is-draft',isDraft);
  document.getElementById('rating-criteria').innerHTML=ratingCriteria.map(([key,label])=>`<div class="rating-criterion"><span>${label}</span><div class="rating-choice-row">${[1,2,3,4,5].map(value=>`<button type="button" class="rating-choice ${Number(state.scores[key])===value?'selected':''}" aria-pressed="${Number(state.scores[key])===value}" aria-label="${label}: ${value} из 5" onclick="setRatingCriterion('${key}',${value})">${value}</button>`).join('')}</div></div>`).join('');
}
function ratingCalculatorIsOpen(popover=document.getElementById('rating-popover')){return !!popover?.matches(':popover-open')}
function positionRatingCalculator(){
  const popover=document.getElementById('rating-popover');
  if(!ratingCalculatorIsOpen(popover)||!ratingPopoverContext?.anchor?.isConnected)return;
  const rect=ratingPopoverContext.anchor.getBoundingClientRect();
  const width=popover.offsetWidth;
  const height=popover.offsetHeight;
  const left=Math.max(12,Math.min(window.innerWidth-width-12,rect.left));
  const below=rect.bottom+8;
  const top=below+height<=window.innerHeight-12?below:Math.max(12,rect.top-height-8);
  popover.style.left=`${left}px`;popover.style.top=`${top}px`;
}
function openRatingCalculator(anchor,franchiseId,gameId,mode='game'){
  const numericId=gameId===null||gameId===undefined||gameId===''?null:Number(gameId);
  const game=numericId===null?null:franchiseGames[franchiseId]?.find(item=>item.id===numericId);
  if(mode!=='dialog'&&!game)return;
  if(ratingPopoverContext?.anchor===anchor){closeRatingCalculator();return}
  ratingPopoverContext?.anchor?.setAttribute('aria-expanded','false');
  if(mode==='dialog'&&game)ratingDialogDraft={rating:game.rating??'',scores:normalizeScores(game.scores),ratedAt:game.ratedAt||''};
  ratingPopoverContext={franchiseId,gameId:numericId,mode,anchor,saved:false,draftChanged:false};
  anchor.setAttribute('aria-expanded','true');
  renderRatingCalculator();
  const popover=document.getElementById('rating-popover');
  if(!ratingCalculatorIsOpen(popover))popover.showPopover();
  positionRatingCalculator();
}
function closeRatingCalculator(){
  const popover=document.getElementById('rating-popover');
  if(ratingCalculatorIsOpen(popover))popover.hidePopover();
  ratingPopoverContext?.anchor?.setAttribute('aria-expanded','false');
  ratingPopoverContext=null;
}
function updateRatingBadges(franchiseId,gameId,rating){
  document.querySelectorAll('.rating-badge[data-rating-franchise][data-rating-game]').forEach(button=>{
    if(button.dataset.ratingFranchise===franchiseId&&Number(button.dataset.ratingGame)===Number(gameId))setRatingBadge(button,rating);
  });
}
function commitRatingScores(scores){
  const context=ratingPopoverContext;if(!context)return;
  const cleanScores=normalizeScores(scores);
  const rating=calculateRating(cleanScores);
  const ratedAt=rating!==''?new Date().toISOString().slice(0,10):'';
  if(context.mode==='dialog'&&context.gameId===null){
    ratingDialogDraft={rating,scores:cleanScores,ratedAt};
    setRatingBadge(document.getElementById('game-rating'),rating);
    context.draftChanged=true;
    renderRatingCalculator();
    return;
  }
  const game=franchiseGames[context.franchiseId]?.find(item=>item.id===context.gameId);if(!game)return;
  game.scores=cleanScores;game.rating=rating;game.ratedAt=ratedAt;game.updatedAt=new Date().toISOString();
  if(context.franchiseId===activeFranchise)games=franchiseGames[context.franchiseId];
  if(context.mode==='dialog')ratingDialogDraft={rating,scores:cleanScores,ratedAt};
  context.saved=false;
  if(!persistDatabase())return;
  context.saved=true;
  updateRatingBadges(context.franchiseId,game.id,rating);
  if(context.mode==='dialog')setRatingBadge(document.getElementById('game-rating'),rating);
  renderStats();
  if(context.franchiseId===activeFranchise)renderFranchiseStats();
  if(detailFranchiseId===context.franchiseId&&detailGameId===game.id&&!document.getElementById('game-detail-page').classList.contains('hidden'))renderGameDetail();
  renderRatingCalculator();
}
function setRatingCriterion(key,value){
  if(!ratingCriteria.some(([criterion])=>criterion===key)||!Number.isInteger(value)||value<1||value>5)return;
  const state=getRatingState();if(!state)return;
  commitRatingScores({...state.scores,[key]:value});
}
function resetRatingScores(){commitRatingScores(emptyRatingScores())}
function bindRatingCalculatorEvents(){
  document.addEventListener('pointerdown',event=>{
    const popover=document.getElementById('rating-popover');
    if(!ratingCalculatorIsOpen(popover)||popover.contains(event.target)||event.target.closest?.('.rating-badge'))return;
    closeRatingCalculator();
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&ratingCalculatorIsOpen()){event.preventDefault();closeRatingCalculator()}
  });
  window.addEventListener('resize',positionRatingCalculator);
  window.addEventListener('scroll',event=>{const popover=document.getElementById('rating-popover');if(ratingCalculatorIsOpen(popover)&&!popover.contains(event.target))closeRatingCalculator()},true);
}
function normalizeGames(id,rows){
  const defaults=seedGames(id);
  const source=Array.isArray(rows)?rows:defaults;
  return source.map((row,index)=>{
    const item=row&&typeof row==='object'?row:{};
    const fallback=defaults[index]||{};
    const numericId=Number(item.id);
    const hours=Number(item.hours);
    const year=Number(item.year??fallback.year);
    const timestamp=typeof item.updatedAt==='string'?Date.parse(item.updatedAt):NaN;
    const ratingData=normalizeGameRatings(item);
    return {...item,id:Number.isSafeInteger(numericId)&&numericId>0?numericId:index+1,
      name:String(item.name??fallback.name??`Игра ${index+1}`),
      year:Number.isFinite(year)&&year>0?year:'',
      order:String(item.order??fallback.order??''),platforms:String(item.platforms??fallback.platforms??''),
      status:statuses.includes(item.status)?item.status:'Не начата',
      ...ratingData,
      ratedAt:ratingData.rating!==''?String(item.ratedAt??''):'',
      hours:item.hours!==''&&Number.isFinite(hours)&&hours>=0?hours:'',
      favorite:item.favorite===true,notes:String(item.notes??''),startedAt:String(item.startedAt??''),finishedAt:String(item.finishedAt??''),achievements:String(item.achievements??''),
      updatedAt:Number.isFinite(timestamp)?new Date(timestamp).toISOString():''};
  });
}
function mergeMissingSeedGames(id,rows){
  const normalized=normalizeGames(id,rows);
  const known=new Set(normalized.map(game=>game.name.trim().toLocaleLowerCase('ru')));
  let nextId=Math.max(0,...normalized.map(game=>Number(game.id)||0))+1;
  const missing=seedGames(id).filter(game=>!known.has(game.name.trim().toLocaleLowerCase('ru'))).map(game=>({...game,id:nextId++}));
  return normalizeGames(id,[...normalized,...missing]);
}
function loadDatabase(){
  let savedRecord=null;
  try{const saved=localStorage.getItem(storageKey);if(saved)savedRecord=JSON.parse(saved)}catch(error){console.warn('GAME ARCHIVE: не удалось прочитать основную базу',error)}
  const savedDatabase=savedRecord?.franchises||null;
  const savedVersion=Number(savedRecord?.version||0);
  const needsSeedMerge=savedVersion<3;
  const needsRatingMigration=savedVersion<5;
  let legacyOtherRows=Array.isArray(savedDatabase?.other)?savedDatabase.other:[];
  if(!legacyOtherRows.length){try{const old=localStorage.getItem('gameArchive_other');if(old)legacyOtherRows=JSON.parse(old)}catch(error){console.warn('GAME ARCHIVE: не удалось перенести общую серию',error)}}
  const result={};
  for(const id of franchiseOrder){
    let rows=savedDatabase?.[id];
    if(!Array.isArray(rows)){
      try{const old=localStorage.getItem(`gameArchive_${id}`);if(old)rows=JSON.parse(old)}catch(error){console.warn(`GAME ARCHIVE: повреждён архив ${id}`,error)}
    }
    if(!Array.isArray(rows)&&legacyOtherRows.length){
      const carried=legacyOtherRows.filter(row=>standaloneGameSeriesLookup?.[String(row?.name??'').trim()]===id);
      if(carried.length)rows=carried;
    }
    if(id==='coj'&&!Array.isArray(rows)){
      try{const legacy=localStorage.getItem('gameArchiveCoJ');if(legacy)rows=JSON.parse(legacy)}catch(error){console.warn('GAME ARCHIVE: повреждён старый архив Call of Juarez',error)}
    }
    if(Array.isArray(rows)){
      result[id]=needsSeedMerge?mergeMissingSeedGames(id,rows):normalizeGames(id,rows);
    }else result[id]=normalizeGames(id,null);
  }
  if(needsSeedMerge||needsRatingMigration)try{localStorage.setItem(storageKey,JSON.stringify({version:5,updatedAt:new Date().toISOString(),franchises:result}))}catch(error){console.warn('GAME ARCHIVE: не удалось сохранить обновлённый список игр',error)}
  return result;
}
function getGames(){return franchiseGames[activeFranchise]||[]}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function formatNumber(value){return Number(value||0).toLocaleString('ru-RU',{maximumFractionDigits:1})}
function getCounts(rows){
  const counts={total:rows.length,done:0,playing:0,notStarted:0,paused:0,abandoned:0};
  for(const game of rows){if(game.status==='Пройдена')counts.done++;else if(game.status==='В процессе')counts.playing++;else if(game.status==='На паузе')counts.paused++;else if(game.status==='Заброшена')counts.abandoned++;else counts.notStarted++;}
  counts.progress=counts.total?Math.round(counts.done/counts.total*100):0;
  return counts;
}
function buildFranchiseCards(){
  const genreFilter=document.getElementById('genre-filter');
  genreFilter.innerHTML='<option value="">Все жанры</option>'+[...new Set(franchiseOrder.map(id=>franchises[id].genre))].sort((a,b)=>a.localeCompare(b,'ru')).map(genre=>`<option value="${escapeHtml(genre)}">${escapeHtml(localizeArchiveLabel(genre))}</option>`).join('');
  document.getElementById('library-franchise').innerHTML='<option value="">Все серии</option>'+franchiseOrder.map(id=>`<option value="${id}">${escapeHtml(franchises[id].name)}</option>`).join('');
  renderDirectory();
}
function renderDirectory(){
  const query=document.getElementById('series-search').value.trim().toLocaleLowerCase('ru');
  const genre=document.getElementById('genre-filter').value;
  const sort=document.getElementById('series-sort').value;
  const items=franchiseOrder.map(id=>({id,franchise:franchises[id],count:getCounts(franchiseGames[id])})).filter(item=>{
    const search=`${item.franchise.name} ${item.franchise.genre} ${item.franchise.tag}`.toLocaleLowerCase('ru');
    return search.includes(query)&&(!genre||item.franchise.genre===genre);
  });
  if(sort==='name')items.sort((a,b)=>a.franchise.name.localeCompare(b.franchise.name,'ru'));
  if(sort==='games')items.sort((a,b)=>b.count.total-a.count.total||a.franchise.name.localeCompare(b.franchise.name,'ru'));
  if(sort==='progress')items.sort((a,b)=>b.count.progress-a.count.progress||a.franchise.name.localeCompare(b.franchise.name,'ru'));
  document.getElementById('franchise-grid').innerHTML=items.map(({id,franchise:f,count})=>`<article tabindex="0" role="button" data-search="${escapeHtml((f.name+' '+f.genre+' '+f.tag).toLocaleLowerCase('ru'))}" class="series-card ${f.theme}" style="--series-art:url('${escapeHtml(new URL(getFranchiseArtwork(id),document.baseURI).href)}');--card-accent:${f.accent||'var(--accent)'}" onclick="showPage('series','${id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();showPage('series','${id}')}"><div class="card-content"><span class="tag">${escapeHtml(localizeArchiveLabel(f.tag))}</span><h3>${escapeHtml(f.name)}</h3><p>${escapeHtml(f.description)}</p><div class="card-meta"><span><b>${String(count.total).padStart(2,'0')}</b> ИГР</span><span>${escapeHtml(localizeArchiveLabel(f.genre))}</span><span>${count.progress}% ПРОЙДЕНО</span></div></div></article>`).join('');
  document.getElementById('search-empty').classList.toggle('hidden',items.length>0);
}
function renderSidebarResults(query){
  const input=document.getElementById('sidebar-search');
  const host=document.getElementById('sidebar-results');
  const search=String(query??input.value).trim().toLocaleLowerCase('ru');
  const allGames=franchiseOrder.flatMap(id=>(franchiseGames[id]||[]).map(game=>({id,game,franchise:franchises[id]})));
  if(!search){
    const top=allGames.filter(item=>isRated(item.game)).sort((a,b)=>Number(b.game.rating)-Number(a.game.rating)||a.game.name.localeCompare(b.game.name,'ru')).slice(0,7);
    if(!top.length){host.innerHTML=`<div class="sidebar-empty-state"><span class="empty-state-icon">${iconSvg('rune')}</span><strong>Твой личный рейтинг</strong><p>Оцени игры, чтобы здесь появился твой личный топ.</p></div>`;return}
    host.innerHTML=top.map(({id,game})=>`<button type="button" class="sidebar-result" onclick="openGameDetails('${id}',${game.id})"><span class="sidebar-result-copy"><strong>${escapeHtml(game.name)}</strong><small>${ratedDateLabel(game)}</small></span><b class="sidebar-result-score">${iconSvg('rune')} ${formatRating(game.rating)}</b></button>`).join('');
    return;
  }
  const series=franchiseOrder.filter(id=>franchises[id].name.toLocaleLowerCase('ru').includes(search)).map(id=>({type:'series',id,name:franchises[id].name,franchise:franchises[id]}));
  const matchingGames=allGames.filter(({game,franchise})=>game.name.toLocaleLowerCase('ru').includes(search)||franchise.name.toLocaleLowerCase('ru').includes(search)).map(item=>({type:'game',...item,name:item.game.name}));
  const results=[...series,...matchingGames].sort((a,b)=>a.type===b.type?a.name.localeCompare(b.name,'ru'):a.type==='series'?-1:1);
  if(!results.length){host.innerHTML='<p class="sidebar-empty">Совпадений не найдено.</p>';return}
  host.innerHTML=results.map(item=>item.type==='series'?`<button type="button" class="sidebar-result sidebar-result-series" onclick="showPage('series','${item.id}')"><span class="sidebar-result-copy"><strong>${escapeHtml(item.name)}</strong><small>Серия • ${franchiseGames[item.id].length} игр</small></span><b class="sidebar-result-type">СЕРИЯ</b></button>`:`<button type="button" class="sidebar-result" onclick="openGameDetails('${item.id}',${item.game.id})"><span class="sidebar-result-copy"><strong>${escapeHtml(item.name)}</strong><small>${isRated(item.game)?ratedDateLabel(item.game):(item.game.year||'Год неизвестен')}</small></span><b class="sidebar-result-score">${isRated(item.game)?`${iconSvg('rune')} ${formatRating(item.game.rating)}`:'ИГРА'}</b></button>`).join('');
}
function toggleSidebar(){
  const collapsed=document.body.classList.toggle('sidebar-collapsed');
  const control=document.getElementById('sidebar-toggle');
  control.setAttribute('aria-pressed',String(collapsed));
  control.setAttribute('aria-label',collapsed?'Развернуть боковую панель':'Свернуть боковую панель');
  try{localStorage.setItem('gameArchiveSidebarCollapsed',collapsed?'1':'0')}catch(error){console.warn('GAME ARCHIVE: не удалось сохранить вид панели',error)}
}
function toggleMobileSearch(force){
  const open=typeof force==='boolean'?force:!document.body.classList.contains('mobile-search-open');
  document.body.classList.toggle('mobile-search-open',open);
  const button=document.getElementById('mobile-search-toggle');
  button.setAttribute('aria-expanded',String(open));
  button.setAttribute('aria-label',open?'Закрыть поиск':'Открыть поиск');
  if(open){
    renderSidebarResults(document.getElementById('sidebar-search').value);
    requestAnimationFrame(()=>document.getElementById('sidebar-search').focus({preventScroll:true}));
  }
}
document.addEventListener('pointerdown',event=>{
  if(!document.body.classList.contains('mobile-search-open'))return;
  if(event.target.closest?.('.sidebar-discovery,#mobile-search-toggle'))return;
  toggleMobileSearch(false);
},true);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('mobile-search-open'))toggleMobileSearch(false);
});
function setBreadcrumb(current,parentLabel='',parentAction=null){
  const parent=document.getElementById('crumb-parent');
  const separator=document.getElementById('crumb-parent-separator');
  const hasParent=Boolean(parentLabel&&parentAction);
  document.getElementById('crumb-current').textContent=current;
  parent.textContent=hasParent?parentLabel:'';
  parent.hidden=!hasParent;
  separator.hidden=!hasParent;
  parent.onclick=hasParent?parentAction:null;
  if(hasParent)parent.setAttribute('aria-label',`Открыть ${parentLabel}`);
  else parent.removeAttribute('aria-label');
}
function loadFranchise(id){
  if(!franchises[id])id='coj';
  activeFranchise=id;games=getGames();const f=franchises[id];
  const seriesPage=document.getElementById('series-page');
  seriesPage.classList.remove(...franchiseOrder.map(franchiseId=>`${franchiseId}-page`));
  seriesPage.classList.add(`${id}-page`);
  seriesPage.dataset.visualStyle=franchiseVisualStyles[id]||'chronicle';
  document.body.dataset.theme=f.theme;
  document.getElementById('franchise-hero').className='franchise-hero '+f.theme;
  document.getElementById('franchise-hero').style.backgroundImage=`linear-gradient(90deg,rgba(7,10,14,.91),rgba(7,10,14,.42) 48%,rgba(7,10,14,.08)),linear-gradient(0deg,rgba(5,7,10,.72),transparent 70%),url("${new URL(getFranchiseArtwork(id),document.baseURI).href}")`;
  document.getElementById('franchise-kicker').textContent=`АРХИВ СЕРИИ · ${f.name.toLocaleUpperCase('ru')}`;
  document.getElementById('franchise-title').innerHTML=f.short;
  const taglines={coj:'Четыре истории. Один беззаконный край.',gta:'Город. История. Побег.',witcher:'Зло остаётся злом.',doom:'Рви и уничтожай.',fallout:'Пожалуйста, ожидайте.',ac:'Ничто не истинно. Всё дозволено.',re:'Бойся того, кем станешь.',rdr:'Преступники до конца.',farcry:'Мир становится твоим врагом.',sevenDays:'Строй, пока мертвецы не пришли.',battlefield:'Каждая война меняется.',ark:'Выживи на острове. Приручи невозможное.',bioshock:'Нет богов и королей. Есть только человек.',borderlands:'Добро пожаловать на Пограничье.',callOfDuty:'Каждая битва оставляет след.',counterStrike:'Один раунд меняет всё.',dayOfDefeat:'Держитесь вместе.',dayz:'Доверие — редкий ресурс.',deadIsland:'Рай потерян.',deepRock:'Не бросай товарища.',halfLife:'Не тот человек. Не то место.',metro:'Под землёй и за её пределами.',mountBlade:'Создай королевство в седле.',elderScrolls:'Мир, написанный эпохами.',walkingDead:'Мир погиб. История продолжается.',middleEarth:'Тень восстаёт в Мордоре.',slayTheSpire:'Каждый подъём меняет колоду.'};
  const tagline=String(f.subtitle||'').trim();
  document.getElementById('franchise-subtitle').textContent=taglines[id]||f.name;
  document.getElementById('franchise-description').textContent=f.description;
  document.getElementById('franchise-stamp').textContent=`✦ ${localizeArchiveLabel(f.genre).toLocaleUpperCase('ru')} ✦`;
  document.getElementById('series-list-kicker').textContent='ХРОНОЛОГИЯ ВЫХОДА';
  document.getElementById('series-list-title').textContent='Хроника серии';
  document.getElementById('note-title').textContent='Записи из архива';
  document.getElementById('note-copy').textContent=f.note;
  setBreadcrumb(f.name.toUpperCase(),'ВСЕ СЕРИИ',()=>showPage('directory'));
  renderGames();renderFranchiseStats();
}
function persistDatabase(){
  try{localStorage.setItem(storageKey,JSON.stringify({version:5,updatedAt:new Date().toISOString(),franchises:franchiseGames}));return true}
  catch(error){console.error('GAME ARCHIVE: сохранение не удалось',error);showToast('Не удалось сохранить данные');return false}
}
function save(){franchiseGames[activeFranchise]=games;return persistDatabase()}
function renderStats({refreshDetails=true}={}){
  const all=franchiseOrder.flatMap(id=>franchiseGames[id]||[]);
  const counts=getCounts(all);
  const rated=all.filter(isRated);
  const average=rated.length?rated.reduce((sum,game)=>sum+Number(game.rating),0)/rated.length:'';
  const hours=all.reduce((sum,game)=>sum+(Number(game.hours)||0),0);
  document.getElementById('total-count').textContent=counts.total;
  document.getElementById('done-count').textContent=counts.done;
  document.getElementById('playing-count').textContent=counts.playing;
  document.getElementById('not-started-count').textContent=counts.notStarted;
  document.getElementById('total-hours').textContent=`${formatNumber(hours)} ч`;
  document.getElementById('average-rating').textContent=rated.length?`${formatRating(average)} / 5`:'—';
  const ratedForm=new Intl.PluralRules('ru').select(rated.length);
  document.getElementById('rating-note').textContent=`${rated.length} ${({one:'игра оценена',few:'игры оценены',many:'игр оценено',other:'игры оценены'})[ratedForm]}`;
  document.getElementById('progress-count').textContent=`${counts.progress}%`;
  document.getElementById('done-percent').textContent=`${counts.progress}%`;
  document.getElementById('journey-label').textContent=`${counts.done} из ${counts.total} игр пройдено`;
  document.getElementById('journey-bar').style.width=`${counts.progress}%`;
  document.getElementById('franchise-count').textContent=String(franchiseOrder.length).padStart(2,'0');
  document.getElementById('legend-done').textContent=counts.done;
  document.getElementById('legend-playing').textContent=counts.playing;
  document.getElementById('legend-paused').textContent=counts.paused;
  document.getElementById('legend-abandoned').textContent=counts.abandoned;
  document.getElementById('legend-not-started').textContent=counts.notStarted;
  renderSidebarResults();
  if(refreshDetails){renderGenreStats();renderActivity()}
}
function renderGenreStats(){
  const genreTotals=new Map();
  franchiseOrder.forEach(id=>{
    const genreLabels=[...new Set(String(franchises[id].genre||'').split(/[·\/|,]/).map(genre=>genre.trim()).filter(Boolean))];
    const gameCount=(franchiseGames[id]||[]).length;
    genreLabels.forEach(genre=>{
      const localized=localizeArchiveLabel(genre);
      const key=localized.normalize('NFKC').toLocaleLowerCase('ru');
      const row=genreTotals.get(key)||{genre:localized,total:0};
      row.total+=gameCount;
      genreTotals.set(key,row);
    });
  });
  const rows=[...genreTotals.values()].sort((a,b)=>b.total-a.total||a.genre.localeCompare(b.genre,'ru')).slice(0,10);
  const maximum=Math.max(1,...rows.map(row=>row.total));
  document.getElementById('genre-list').innerHTML=rows.map(row=>`<div class="genre-row"><span title="${escapeHtml(row.genre)}">${escapeHtml(row.genre)}</span><div class="genre-bar" role="img" aria-label="${row.total} игр"><i style="width:${Math.round(row.total/maximum*100)}%"></i></div><strong>${row.total}</strong></div>`).join('');
}
function renderActivity(){
  const recent=franchiseOrder.flatMap(id=>franchiseGames[id].filter(game=>game.updatedAt).map(game=>({game,franchise:franchises[id]}))).sort((a,b)=>Date.parse(b.game.updatedAt)-Date.parse(a.game.updatedAt)).slice(0,5);
  const host=document.getElementById('activity-list');
  if(!recent.length){host.innerHTML='<div class="dashboard-empty">Здесь появятся последние изменения статусов, оценок и времени прохождения.</div>';return}
  host.innerHTML=recent.map(({game,franchise})=>`<div class="activity-item"><div class="activity-main"><div class="activity-game">${escapeHtml(game.name)}</div><div class="activity-series">${escapeHtml(franchise.name)} · ${new Date(game.updatedAt).toLocaleDateString('ru-RU')}</div></div><div class="activity-status">${escapeHtml(game.status)}${isRated(game)?` · ${iconSvg('rune')} ${formatRating(game.rating)}`:''}</div></div>`).join('');
}
function renderFranchiseStats(){
  const games=getGames();
  const count=getCounts(games);
  document.getElementById('series-total').textContent=String(count.total).padStart(2,'0');
  document.getElementById('series-done').textContent=count.done;
  document.getElementById('series-progress').textContent=`${count.progress}%`;
  const years=[...new Set(games.map(game=>Number(game.year)).filter(year=>Number.isInteger(year)&&year>0))].sort((a,b)=>a-b);
  const releaseLabel=years.length===1?`ГОД ВЫХОДА · ${years[0]}`:years.length>1?`ГОДЫ ВЫХОДА · ${years[0]}—${years[years.length-1]}`:'ГОДЫ ВЫХОДА · —';
  document.getElementById('franchise-range').textContent=releaseLabel;
  document.getElementById('series-progress-bar').style.width=`${count.progress}%`;
}
function renderGames(){
  const host=document.getElementById('series-game-list');
  host.innerHTML=games.map((game,index)=>`
    <article class="series-file">
      <div class="series-file-index"><span>АРХИВ</span><strong>${String(index+1).padStart(2,'0')}</strong><b>${game.year?escapeHtml(game.year):'—'}</b></div>
      <div class="series-file-content"><div class="series-file-era">${escapeHtml(game.order||'ЗАПИСЬ СЕРИИ')}</div><h3>${escapeHtml(game.name)}</h3><div class="series-file-platforms">${game.platforms?String(game.platforms).split(/[·,]/).map(platform=>platform.trim()).filter(Boolean).map(platform=>`<span class="platform-pill">${escapeHtml(platform)}</span>`).join(''):'<span class="platform-pill platform-empty">Платформы не указаны</span>'}</div></div>
      <div class="series-file-controls">
        <label class="series-control-status">Статус<select id="status-${game.id}" aria-label="Статус ${escapeHtml(game.name)}" onchange="updateGame(${game.id},'status',this.value)">${statuses.map(status=>`<option ${game.status===status?'selected':''}>${status}</option>`).join('')}</select></label>
        <label class="series-control-rating">Оценка${renderRatingBadge(game,activeFranchise)}</label>
        <label>Часы<input id="hours-${game.id}" type="number" min="0" step="0.5" placeholder="0" value="${escapeHtml(game.hours)}" aria-label="Время игры ${escapeHtml(game.name)}" onchange="updateGame(${game.id},'hours',this.value)"></label>
      </div>
      <div class="series-file-actions"><button type="button" class="${game.favorite?'is-favorite':''}" aria-pressed="${game.favorite}" onclick="toggleFavorite('${activeFranchise}',${game.id})">${iconSvg('rune')}${game.favorite?'В избранном':'В избранное'}</button><button type="button" onclick="openGameDialog(${game.id},'${activeFranchise}')">Редактировать</button><button type="button" class="series-file-delete" onclick="deleteGame(${game.id},'${activeFranchise}')">Удалить</button></div>
    </article>`).join('');
  const count=games.length;
  const form=new Intl.PluralRules('ru').select(count);
  const recordWord={one:'ЗАПИСЬ',few:'ЗАПИСИ',many:'ЗАПИСЕЙ',other:'ЗАПИСИ'}[form];
  document.getElementById('series-game-count').textContent=`${count} ${recordWord}`;
}
function updateGame(id,key,value){
  const game=games.find(item=>item.id===id);if(!game)return;
  const field=document.getElementById(`${key}-${id}`);
  const restoreField=()=>{if(field)field.value=game[key]??''};
  if(key==='status'&&!statuses.includes(value)){showToast('Неизвестный статус');restoreField();return}
  if(key==='hours'&&value!==''&&(!Number.isFinite(Number(value))||Number(value)<0)){showToast('Время должно быть не меньше нуля');restoreField();return}
  game[key]=key==='hours'&&value!==''?Number(value):value;
  if(key==='status'&&value==='В процессе'&&!game.startedAt)game.startedAt=new Date().toISOString().slice(0,10);
  if(key==='status'&&value==='Пройдена'){
    if(!game.startedAt)game.startedAt=new Date().toISOString().slice(0,10);
    if(!game.finishedAt)game.finishedAt=new Date().toISOString().slice(0,10);
  }
  game.updatedAt=new Date().toISOString();
  if(!save())return;
  renderStats({refreshDetails:false});renderFranchiseStats();
  if(!document.getElementById('game-detail-page').classList.contains('hidden'))renderGameDetail();
  showToast('Запись обновлена');
}
function filterSeries(query){clearTimeout(seriesSearchTimer);seriesSearchTimer=0;if(typeof query==='string')document.getElementById('series-search').value=query;renderDirectory()}
function scheduleSeriesFilter(query){clearTimeout(seriesSearchTimer);seriesSearchTimer=setTimeout(()=>filterSeries(query),150)}
function renderCollection(mode='library'){
  if(mode==='library'){clearTimeout(collectionSearchTimer);collectionSearchTimer=0}
  const favoritesOnly=mode==='favorites';
  const host=document.getElementById(favoritesOnly?'favorites-grid':'library-grid');
  const all=franchiseOrder.flatMap(id=>franchiseGames[id].map(game=>({id,game,franchise:franchises[id]})));
  const query=favoritesOnly?'':document.getElementById('library-search').value.trim().toLocaleLowerCase('ru');
  const selectedFranchise=favoritesOnly?'':document.getElementById('library-franchise').value;
  const selectedStatus=favoritesOnly?'':document.getElementById('library-status').value;
  const items=all.filter(item=>{
    const text=`${item.game.name} ${item.franchise.name} ${item.franchise.genre}`.toLocaleLowerCase('ru');
    return (!favoritesOnly||item.game.favorite)&&text.includes(query)&&(!selectedFranchise||item.id===selectedFranchise)&&(!selectedStatus||item.game.status===selectedStatus);
  });
  host.classList.toggle('list-view',!favoritesOnly&&collectionView==='list');
  document.getElementById(favoritesOnly?'favorites-count':'library-count').textContent=items.length;
  document.getElementById(favoritesOnly?'favorites-empty':'library-empty').classList.toggle('hidden',items.length>0);
  host.innerHTML=items.map(({id,game,franchise})=>{
    const cover=getGameCoverUrl(id,game);
    return `<article class="collection-card" onclick="openGameDetails('${id}',${game.id})"><div class="collection-cover"><img class="collection-art" src="${escapeHtml(cover)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${escapeHtml(new URL(getFranchiseArtwork(id),document.baseURI).href)}'"><span class="collection-status">${escapeHtml(game.status)}</span><button class="collection-favorite" type="button" onclick="event.stopPropagation();toggleFavorite('${id}',${game.id})" aria-label="${game.favorite?'Убрать из избранного':'Добавить в избранное'}">${iconSvg('rune')}</button></div><div class="collection-card-copy"><button class="collection-title-button" type="button" onclick="event.stopPropagation();openGameDetails('${id}',${game.id})">${escapeHtml(game.name)}</button><div class="collection-series">${escapeHtml(franchise.name)} · ${escapeHtml(game.year)}</div><div class="collection-meta">${renderRatingBadge(game,id,'rating-badge-compact')}<span>${game.hours?`${formatNumber(game.hours)} ч`:'—'}</span></div><div class="collection-card-actions"><button type="button" onclick="event.stopPropagation();openGameDialog(${game.id},'${id}')">Редактировать</button><button class="collection-delete" type="button" onclick="event.stopPropagation();deleteGame(${game.id},'${id}')">Удалить</button></div></div></article>`;
  }).join('');
}
function scheduleCollectionFilter(mode='library'){clearTimeout(collectionSearchTimer);collectionSearchTimer=setTimeout(()=>renderCollection(mode),150)}
function renderGameDetail(){
  const game=franchiseGames[detailFranchiseId]?.find(item=>item.id===detailGameId);
  if(!game)return;
  const franchise=franchises[detailFranchiseId];
  const formatDate=value=>{const timestamp=Date.parse(value);return Number.isFinite(timestamp)?new Date(timestamp).toLocaleDateString('ru-RU'):'—'};
  document.getElementById('game-detail-hero').style.setProperty('--detail-art',`url("${getGameCoverUrl(detailFranchiseId,game)}")`);
  document.getElementById('detail-franchise').textContent=franchise.name.toUpperCase();
  document.getElementById('detail-title').textContent=game.name;
  document.getElementById('detail-subtitle').textContent=`${game.year||'Год неизвестен'} · ${game.order||localizeArchiveLabel(franchise.genre)}`;
  document.getElementById('detail-year').textContent=game.year||'—';
  document.getElementById('detail-status').textContent=game.status;
  const ratingBadge=document.getElementById('detail-rating');
  ratingBadge.dataset.ratingFranchise=detailFranchiseId;
  ratingBadge.dataset.ratingGame=String(game.id);
  setRatingBadge(ratingBadge,game.rating);
  document.getElementById('detail-hours').textContent=`${formatNumber(game.hours)} ч`;
  document.getElementById('detail-platforms').textContent=game.platforms||'Не указаны';
  document.getElementById('detail-started').textContent=formatDate(game.startedAt);
  document.getElementById('detail-finished').textContent=formatDate(game.finishedAt);
  const detailIcons=['calendar','shield','rune','hourglass','library','play','check'];
  document.querySelectorAll('#game-detail-page .detail-fact>span').forEach((label,index)=>{const text=label.textContent;label.innerHTML=`${iconSvg(detailIcons[index]||'rune')}<span>${escapeHtml(text)}</span>`});
  document.getElementById('detail-notes').textContent=game.notes||'Для этой игры пока нет заметок.';
  document.getElementById('detail-achievements').textContent=game.achievements||'Не добавлены';
  const favorite=document.getElementById('detail-favorite');
  favorite.innerHTML=`${iconSvg('rune')}${game.favorite?'В избранном':'Избранное'}`;
  favorite.setAttribute('aria-pressed',String(game.favorite));
}
function openGameDetails(franchiseId,id){
  toggleMobileSearch(false);
  const game=franchiseGames[franchiseId]?.find(item=>item.id===Number(id));
  if(!game){showToast('Игра не найдена');return}
  gameReturnPage=currentPage;gameReturnFranchise=activeFranchise;
  detailFranchiseId=franchiseId;detailGameId=Number(id);
  for(const sectionId of ['home-page','directory-page','library-page','favorites-page','series-page'])document.getElementById(sectionId).classList.add('hidden');
  document.getElementById('game-detail-page').classList.remove('hidden');
  document.querySelector('.crumb').classList.remove('hidden');
  document.body.dataset.theme=franchises[franchiseId].theme;
  setBreadcrumb(game.name.toUpperCase(),franchises[franchiseId].name.toUpperCase(),()=>showPage('series',franchiseId));
  for(const navId of ['nav-home','nav-series','nav-library','nav-favorites'])document.getElementById(navId).classList.remove('active');
  renderGameDetail();window.scrollTo({top:0,behavior:'smooth'});
}
function returnFromGameDetails(){
  if(gameReturnPage==='series')showPage('series',gameReturnFranchise);
  else showPage(gameReturnPage);
}
function setCollectionView(view){
  collectionView=view==='list'?'list':'grid';
  document.getElementById('library-grid-button').classList.toggle('active',collectionView==='grid');
  document.getElementById('library-list-button').classList.toggle('active',collectionView==='list');
  renderCollection('library');
}
function toggleFavorite(franchiseId,id){
  const rows=franchiseGames[franchiseId];const game=rows?.find(item=>item.id===id);if(!game)return;
  game.favorite=!game.favorite;game.updatedAt=new Date().toISOString();
  if(franchiseId===activeFranchise)games=rows;
  if(!persistDatabase())return;
  renderStats();renderCollection('library');renderCollection('favorites');
  if(franchiseId===activeFranchise){renderGames();renderFranchiseStats()}
  if(!document.getElementById('game-detail-page').classList.contains('hidden')&&detailFranchiseId===franchiseId&&detailGameId===id)renderGameDetail();
  showToast(game.favorite?'Добавлено в избранное':'Удалено из избранного');
}
function openGameDialog(id=null,franchiseId=activeFranchise){
  editingFranchiseId=franchises[franchiseId]?franchiseId:activeFranchise;
  editingGameId=id===null?null:Number(id);
  const game=editingGameId===null?null:franchiseGames[editingFranchiseId].find(item=>item.id===editingGameId);
  if(editingGameId!==null&&!game){showToast('Игра не найдена');return}
  document.getElementById('game-dialog-title').textContent=game?'Редактировать игру':'Добавить игру';
  document.getElementById('game-dialog-kicker').textContent=franchises[editingFranchiseId].name.toUpperCase();
  document.getElementById('game-name').value=game?.name||'';
  document.getElementById('game-year').value=game?.year||'';
  document.getElementById('game-order').value=game?.order||'';
  document.getElementById('game-platforms').value=game?.platforms||'';
  document.getElementById('game-status').value=game?.status||'Не начата';
  ratingDialogDraft={rating:game?.rating??'',scores:normalizeScores(game?.scores),ratedAt:game?.ratedAt||''};
  const ratingBadge=document.getElementById('game-rating');
  ratingBadge.dataset.ratingFranchise=editingFranchiseId;
  ratingBadge.dataset.ratingGame=game?String(game.id):'';
  setRatingBadge(ratingBadge,ratingDialogDraft.rating);
  document.getElementById('game-hours').value=game?.hours??'';
  document.getElementById('game-started-at').value=game?.startedAt||'';
  document.getElementById('game-finished-at').value=game?.finishedAt||'';
  document.getElementById('game-notes').value=game?.notes||'';
  document.getElementById('game-achievements').value=game?.achievements||'';
  document.getElementById('game-dialog').showModal();
  document.getElementById('game-name').focus();
}
function closeGameDialog(){closeRatingCalculator();document.getElementById('game-dialog').close();ratingDialogDraft={rating:'',scores:emptyRatingScores(),ratedAt:''}}
function submitGameDialog(){
  const name=document.getElementById('game-name').value.trim();
  const yearValue=document.getElementById('game-year').value;
  const hoursValue=document.getElementById('game-hours').value;
  const startedAt=document.getElementById('game-started-at').value;
  const finishedAt=document.getElementById('game-finished-at').value;
  const status=document.getElementById('game-status').value;
  if(!name){showToast('Добавь название игры');return}
  if(hoursValue!==''&&(!Number.isFinite(Number(hoursValue))||Number(hoursValue)<0)){showToast('Время должно быть не меньше нуля');return}
  const rows=franchiseGames[editingFranchiseId];
  let game=editingGameId===null?null:rows.find(item=>item.id===editingGameId);
  if(!game){const nextId=Math.max(0,...rows.map(item=>Number(item.id)||0))+1;game={id:nextId,favorite:false,scores:emptyRatingScores(),ratedAt:'',updatedAt:''};rows.push(game)}
  const startDate=startedAt||(status==='В процессе'||status==='Пройдена'?new Date().toISOString().slice(0,10):'');
  const finishDate=finishedAt||(status==='Пройдена'?new Date().toISOString().slice(0,10):'');
  const scores=normalizeScores(ratingDialogDraft.scores);
  Object.assign(game,{name,year:yearValue?Number(yearValue):'',order:document.getElementById('game-order').value.trim(),platforms:document.getElementById('game-platforms').value.trim(),status,rating:calculateRating(scores)||ratingDialogDraft.rating,scores,ratedAt:ratingDialogDraft.ratedAt||'',hours:hoursValue===''?'':Number(hoursValue),startedAt:startDate,finishedAt:finishDate,notes:document.getElementById('game-notes').value.trim(),achievements:document.getElementById('game-achievements').value.trim(),updatedAt:new Date().toISOString()});
  if(editingFranchiseId===activeFranchise)games=rows;
  if(!persistDatabase())return;
  closeGameDialog();buildFranchiseCards();renderStats();renderCollection('library');renderCollection('favorites');
  if(editingFranchiseId===activeFranchise){renderGames();renderFranchiseStats()}
  if(!document.getElementById('game-detail-page').classList.contains('hidden')&&detailFranchiseId===editingFranchiseId&&detailGameId===game.id)renderGameDetail();
  showToast(editingGameId===null?'Игра добавлена':'Запись обновлена');
}
function deleteGame(id,franchiseId=activeFranchise){
  const rows=franchiseGames[franchiseId];const game=rows?.find(item=>item.id===id);if(!game)return;
  pendingDeleteGame={id,franchiseId};
  document.getElementById('delete-confirm-name').textContent=game.name;
  document.getElementById('delete-confirm-dialog').showModal();
}
function cancelDeleteGame(){
  pendingDeleteGame=null;
  const dialog=document.getElementById('delete-confirm-dialog');
  if(dialog.open)dialog.close();
}
function confirmDeleteGame(){
  if(!pendingDeleteGame)return;
  const {id,franchiseId}=pendingDeleteGame;
  pendingDeleteGame=null;
  const dialog=document.getElementById('delete-confirm-dialog');
  if(dialog.open)dialog.close();
  const rows=franchiseGames[franchiseId];
  const game=rows?.find(item=>item.id===id);
  if(!game)return;
  franchiseGames[franchiseId]=rows.filter(item=>item.id!==id);
  if(franchiseId===activeFranchise)games=franchiseGames[franchiseId];
  if(!persistDatabase())return;
  buildFranchiseCards();renderStats();renderCollection('library');renderCollection('favorites');
  if(franchiseId===activeFranchise){renderGames();renderFranchiseStats()}
  showToast('Игра удалена');
}
function showPage(page,id='coj'){
  toggleMobileSearch(false);
  currentPage=page;
  const home=page==='home',directory=page==='directory',library=page==='library',favorites=page==='favorites',series=!(home||directory||library||favorites);
  document.querySelector('.crumb').classList.toggle('hidden',home);
  document.getElementById('home-page').classList.toggle('hidden',!home);
  document.getElementById('directory-page').classList.toggle('hidden',!directory);
  document.getElementById('library-page').classList.toggle('hidden',!library);
  document.getElementById('favorites-page').classList.toggle('hidden',!favorites);
  document.getElementById('game-detail-page').classList.add('hidden');
  document.getElementById('series-page').classList.toggle('hidden',!series);
  document.getElementById('nav-home').classList.toggle('active',home);
  document.getElementById('nav-series').classList.toggle('active',directory||series);
  document.getElementById('nav-library').classList.toggle('active',library);
  document.getElementById('nav-favorites').classList.toggle('active',favorites);
  if(home){setBreadcrumb('СТАТИСТИКА');document.body.dataset.theme='default';renderStats()}
  else if(directory){setBreadcrumb('ВСЕ СЕРИИ');document.body.dataset.theme='default';document.getElementById('series-search').value='';document.getElementById('genre-filter').value='';document.getElementById('series-sort').value='featured';filterSeries('')}
  else if(library){setBreadcrumb('ВСЕ ИГРЫ');document.body.dataset.theme='default';renderCollection('library')}
  else if(favorites){setBreadcrumb('ИЗБРАННОЕ');document.body.dataset.theme='default';renderCollection('favorites')}
  else loadFranchise(id);
  window.scrollTo({top:0,behavior:'smooth'});
}
function showToast(message){const toast=document.getElementById('toast');toast.textContent=message;toast.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>toast.classList.remove('show'),2100)}
function exportData(){
  const backup={format:'GAME ARCHIVE',version:1,catalogVersion:3,exportedAt:new Date().toISOString(),franchises:franchiseGames};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='game-archive-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('Резервная копия подготовлена');
}
function inferFranchiseId(rows){
  const names=new Set(rows.map(game=>String(game?.name||'').trim().toLocaleLowerCase('ru')));
  const ranked=franchiseOrder.map(id=>({id,score:franchises[id].games.reduce((score,game)=>score+(names.has(String(game[0]).toLocaleLowerCase('ru'))?1:0),0)})).sort((a,b)=>b.score-a.score);
  return ranked[0]?.score?ranked[0].id:activeFranchise;
}
function importData(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const backup=JSON.parse(String(reader.result||''));
      let incoming=backup?.format==='GAME ARCHIVE'&&backup?.version===1&&backup.franchises&&typeof backup.franchises==='object'?backup.franchises:null;
      if(!incoming&&backup?.name==='GAME ARCHIVE'&&Array.isArray(backup.games))incoming={[inferFranchiseId(backup.games)]:backup.games};
      if(!incoming)throw new Error('Формат резервной копии не распознан');
      const legacyOther=Array.isArray(incoming.other)?incoming.other:[];
      const found=franchiseOrder.filter(id=>Array.isArray(incoming[id])||legacyOther.some(row=>standaloneGameSeriesLookup?.[String(row?.name??'').trim()]===id));
      if(!found.length)throw new Error('В копии нет данных знакомых серий');
      const names=found.map(id=>franchises[id].name).join(', ');
      if(!window.confirm(`Импорт заменит локальные записи этих серий: ${names}. Продолжить?`))return;
      for(const id of found){const rows=Array.isArray(incoming[id])?incoming[id]:legacyOther.filter(row=>standaloneGameSeriesLookup?.[String(row?.name??'').trim()]===id);franchiseGames[id]=Number(backup.catalogVersion||1)<3?mergeMissingSeedGames(id,rows):normalizeGames(id,rows)}
      games=getGames();
      if(!save()){renderStats();return}
      buildFranchiseCards();renderStats();
      if(!document.getElementById('series-page').classList.contains('hidden')){renderGames();renderFranchiseStats()}
      if(!document.getElementById('game-detail-page').classList.contains('hidden'))renderGameDetail();
      showToast('Резервная копия импортирована');
    }catch(error){showToast(error.message||'Не удалось прочитать резервную копию')}
  };
  reader.onerror=()=>showToast('Не удалось прочитать файл');
  reader.readAsText(file);
}
try{if(localStorage.getItem('gameArchiveSidebarCollapsed')==='1')document.body.classList.add('sidebar-collapsed')}catch(error){console.warn('GAME ARCHIVE: не удалось прочитать вид панели',error)}
document.getElementById('delete-confirm-dialog').addEventListener('close',()=>{pendingDeleteGame=null});
bindRatingCalculatorEvents();buildFranchiseCards();renderSidebarResults('');renderStats();renderCollection('library');renderCollection('favorites');

