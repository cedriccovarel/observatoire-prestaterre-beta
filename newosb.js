(() => {
  'use strict';

  const engine = window.NEWOSB_ENGINE;
  const core = window.NEWOSB_CORE;
  const pageEl = document.getElementById('obsPage');
  const filtersEl = document.getElementById('obsFilters');
  const filterDependenciesEl = document.getElementById('obsFilterDependencies');
  const countEl = document.getElementById('obsFilterCount');
  const demoBanner = document.getElementById('obsDemoBanner');
  const searchEl = document.getElementById('obsGlobalSearch');
  const sourceDot = document.getElementById('obsSourceDot');
  const sourceLabel = document.getElementById('obsSourceLabel');
  const drawer = document.getElementById('obsOperationDrawer');
  const drawerTitle = document.getElementById('obsDrawerTitle');
  const drawerMeta = document.getElementById('obsDrawerMeta');
  const drawerTabs = document.getElementById('obsDrawerTabs');
  const drawerBody = document.getElementById('obsDrawerBody');
  const layoutEl = document.querySelector('.obs-layout');
  const sidebarToggle = document.getElementById('obsSidebarToggle');
  const SIDEBAR_STORAGE_KEY = 'newosb_sidebar_collapsed';
  // V6.15 : page ouverte par un lien de partage (newosb-share.js) — filtres figés, onglets limités.
  const SHARE = window.NEWOSB_SHARE?.active ? window.NEWOSB_SHARE : null;
  const shareReady = () => !!SHARE && SHARE.status === 'ready';

  if (!engine || !pageEl) {
    console.error('NEWOSB: moteur V29.7.13 indisponible.');
    return;
  }

  // V6.13 : avancement en liste fermée (newosb-rules.js). 'unknown' = vide ou hors liste ;
  // il n'apparaît ni dans le filtre Avancement ni dans le tunnel.
  const RULES = window.NEWOSB_RULES;
  const PROGRESS_ORDER = (RULES?.PROGRESS_KEYS)||['proposal','notStarted','incomplete','complete','planned','analysis','visit','compliant'];
  const STATUS_LABELS = {
    proposal:'Proposition commerciale en cours', notStarted:'Non démarrée', incomplete:'Dossier incomplet', complete:'Dossier complet', planned:'Analyse planifiée',
    analysis:'Analyse réalisée', visit:'Visite réalisée', compliant:'Évaluation conforme', unknown:'Non renseigné', cancelled:'Annulée / abandonnée'
  };
  const CHRONOLOGY_STATUS_LABELS = {...STATUS_LABELS,lostAffair:'Affaire perdue',abandonedAffair:'Affaire abandonnée',cancelledAffair:'Affaire annulée'};
  const STATUS_COLORS = {
    proposal:'#b8a7d9', notStarted:'#9aa8a2', incomplete:'#d49a32', complete:'#b4a24a', planned:'#6f9cb9', analysis:'#4b9881', visit:'#16864f',
    compliant:'#06402b', unknown:'#c9d1cd', cancelled:'#dc5b4d'
  };
  const CHRONOLOGY_STATUS_COLORS = {...STATUS_COLORS,lostAffair:'#9c3f3f',abandonedAffair:'#c96c45',cancelledAffair:'#dc5b4d'};
  // V6.19 : type de programme (colonnes calculées par Code_Operations.gs), dans l'ordre de la liste Prestaterre.
  const PROGRAM_TYPES=['Bureaux','Commerces','Hôtelier','Scolaire et enseignement',"Logement collectif (immeubles d'appartements)",'Logement individuel (maisons, lotissements)','Résidences gérées (étudiantes, seniors, tourisme)','Santé et médico-social (cliniques, EHPAD, centres médicaux)','Locaux d’activité et industrie','Logistique (entrepôts, plateformes de distribution)','Équipements publics (culturels, sportifs, administratifs)','Non déterminé'];
  const PROGRAM_TYPE_MISSING='Non disponible (script à mettre à jour)';
  const programTypeOrder=v=>{const i=PROGRAM_TYPES.indexOf(v);return i<0?99:i;};
  const ANALYTIC_PAGES = new Set(['territories','stakeholders','certification','performance','solutions','energy','carbon','crossdata','operations','quality','dictionary']);
  const PRESENTATION_STORAGE_KEY = 'newosb_v0518_presentation';
  const pageMeta = {
    overview:['Vue d’ensemble','Les chiffres clés de la sélection et les principaux signaux de l’Observatoire.'],
    territories:['Territoires','Explorer la géographie des projets, les concentrations régionales et départementales et le détail territorial.'],
    stakeholders:['Acteurs','Analyser les portefeuilles des maîtres d’ouvrage et leurs profils dans la sélection.'],
    certification:['Certification','Comprendre l’avancement, les statuts et les taux de passage dans le tunnel de certification.'],
    performance:['Labels & performances','Croiser mentions, niveaux de performance et populations de projets sans répéter les répartitions déjà visibles ailleurs.'],
    requirements:['Exigences','Analyser les exigences sélectionnées par évaluation à partir de la source dédiée RAPPORT.'],
    solutions:['Solutions constructives','Comparer les choix constructifs, isolants, menuiseries et équipements techniques.'],
    energy:['Énergie & transitions','Explorer les transitions chauffage / ECS et les niveaux de performance énergétique.'],
    carbon:['Carbone & DPE','Analyser les indicateurs carbone, le respect des seuils et les évolutions DPE / GES.'],
    crossdata:['Croiser les données','Explorer les relations entre deux indicateurs avec un nuage de points et les jalons carbone 2028 / 2031.'],
    presentation:['Présentation','Capturer graphiques et tableaux (▣), composer des slides à partir de la boîte de captures, puis exporter (Google Slides, PPTX, PNG 4K, SVG).'],
    operations:['Projets & opérations','Explorer les projets uniques puis leurs opérations techniques ligne par ligne.'],
    quality:['Qualité & données','Contrôler la fiabilité, la complétude, les incohérences et les anomalies de la sélection.'],
    dictionary:['Dictionnaire','Comprendre chaque donnée : définition, source, unité, calcul et règles de lecture.'],
    reports:['Rapports & exports','Passer de l’exploration à une restitution prête à présenter ou à exploiter.']
  };

  const state = {
    page:'overview',
    search:'',
    // V6.41 : opérations retirées à la main des résultats de la recherche (codes affichés) ; actif seulement avec une recherche.
    searchExcluded:new Set(),
    filters:{year:[],createdYear:[],referential:[],programType:[],moaGroup:[],status:[],moa:[],region:[],department:[],profile:[],socialZone:[]},
    crossFilters:[],
    activeOperation:null,
    drawerTab:'summary',
    mapLayers:{departments:true,regions:true,zoning:false,operations:true,intercommunalities:true,cities:false},
    mapOperationGrouping:'department',
    mapView:{x:0,y:0,w:700,h:500},
    flowFocus:{heating:'',ecs:'',dpeEnergy:'',dpeGes:''},
    solutionMetric:'ubat',
    solutionViews:{},
    mapFocusRegion:'',
    mapFocusDepartment:'',
    mapFocusPending:false,
    moaPage:1,
    mentionPage:1,
    performancePage:1,
    territoryPage:1,
    territorySummaryPage:1,
    operationsPage:1,
    rawPage:1,
    rawView:'list',
    overviewMentionPage:1,
    overviewPerformancePage:1,
    overviewMentionView:'list',
    labelStatusView:'all',
    labelGroupsOpen:false,
    labelMergeDerogation:(()=>{try{return localStorage.getItem('newosb.labelMergeDerogation')!=='0';}catch{return true;}})(),
    layoutEditing:false,
    kwCollapsed:(()=>{try{return localStorage.getItem('newosb.kwCollapsed')==='1';}catch{return false;}})(),
    // V6.60 — jauges masquées dans les encarts « Marge au seuil » (par encart : energy, carbon), préférence de ce navigateur.
    marginHidden:(()=>{try{const v=JSON.parse(localStorage.getItem('newosb.marginHidden.v1')||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}})(),
    overviewPerformanceView:'list',
    territoryUnit:'department', ovPdfDetail:'1',
    territoryTableView:'list',
    moaTableView:'list',
    statusYearView:'list',
    statusYearShowExcluded:true,
    statusYearPage:1,
    mentionTableView:'list',
    performanceTableView:'list',
    performanceMatrixView:'matrix',
    performanceMatrixPage:1,
    performanceMatrixMentions:[],
    performanceMatrixPerformances:[],matrixSearch:{mention:'',performance:''},tunnelShowExcluded:false,
    energyCepViews:{usage:'pie',vector:'pie'},
    activeProject:null,
    projectWindowTab:'general',
    projectWindowTechnicalCode:'',
    projectTagFilter:'',
    operationsTableView:'list',
    operationsEntityView:'operations',
    activeMoaGroup:'',
    activeGroupMoa:'',
    crossX:'icConstructionMax',
    crossY:'icConstruction',
    tunnelExitOpen:'',tunnelExitPage:1,crossUserSet:false,crossView:'scatter',crossColor:'referential',crossLog:false,crossShowOut:false,crossTablePage:1,
    overviewShowTotal:true,
    overviewYearBasis:'auto',
    qualityIssuePage:1,
    dictionaryPage:1,
    dictionarySearch:'',
    mentionSearch:'',
    performanceSearch:'',
    filterSearch:{},
    autoMoaFromGroup:[],
    openGlobalFilter:'',
    renderToken:0,
    presentationSlides:[],
    presentationActiveId:'',
    presentationCaptures:[],
    presentationChecked:new Set(),
    presentationCounter:0
  };

  function setSidebarCollapsed(collapsed){
    const on=Boolean(collapsed);
    layoutEl?.classList.toggle('is-sidebar-collapsed',on);
    document.body.classList.toggle('newosb-sidebar-collapsed',on);
    if(sidebarToggle){sidebarToggle.textContent=on?'›':'‹';sidebarToggle.title=on?'Déplier la barre latérale':'Replier la barre latérale';sidebarToggle.setAttribute('aria-label',sidebarToggle.title);sidebarToggle.setAttribute('aria-expanded',String(!on));}
    try{localStorage.setItem(SIDEBAR_STORAGE_KEY,on?'1':'0');}catch{}
    setTimeout(()=>window.dispatchEvent(new Event('resize')),60);
  }
  function loadSidebarState(){
    let collapsed=false;try{collapsed=localStorage.getItem(SIDEBAR_STORAGE_KEY)==='1';}catch{}
    document.querySelectorAll('#obsNav [data-page]').forEach(btn=>{if(!btn.title)btn.title=btn.textContent.trim();});
    setSidebarCollapsed(collapsed);
  }

  let uiScrollRestoreToken=0;
  // V6.13.5 : les listes internes marquées data-scroll-key (listes à cocher défilantes)
  // gardent leur position de défilement et le focus lors d'un nouveau rendu de la page.
  function captureInnerScroll(){
    const inner={}, roots=[pageEl,filtersEl].filter(Boolean);
    roots.forEach(root=>root.querySelectorAll('[data-scroll-key]').forEach(el=>{inner[el.dataset.scrollKey]=el.scrollTop||0;}));
    const a=document.activeElement;let focus=null;
    if(a&&roots.some(r=>r.contains(a))){
      if(a.matches?.('[data-performance-matrix-check]'))focus={type:'check',kind:a.dataset.performanceMatrixCheck,value:a.value};
      else if(a.matches?.('[data-matrix-search]'))focus={type:'search',kind:a.dataset.matrixSearch,start:a.selectionStart,end:a.selectionEnd};
      else if(a.matches?.('[data-global-filter-check]'))focus={type:'gcheck',kind:a.dataset.globalFilterCheck,value:a.value};
    }
    return {inner,focus};
  }
  function restoreInnerScroll(snap){
    if(!snap)return;
    const roots=[pageEl,filtersEl].filter(Boolean), {inner,focus}=snap;
    const all=roots.flatMap(r=>[...r.querySelectorAll('[data-scroll-key]')]);
    Object.keys(inner||{}).forEach(key=>{const el=all.find(x=>x.dataset.scrollKey===key);if(el&&Math.abs((el.scrollTop||0)-inner[key])>1)el.scrollTop=inner[key];});
    if(focus){
      let el=null;
      if(focus.type==='check')el=[...pageEl.querySelectorAll('[data-performance-matrix-check]')].find(x=>x.dataset.performanceMatrixCheck===focus.kind&&x.value===focus.value);
      else if(focus.type==='gcheck')el=[...(filtersEl?.querySelectorAll('[data-global-filter-check]')||[])].find(x=>x.dataset.globalFilterCheck===focus.kind&&x.value===focus.value);
      else el=pageEl.querySelector(`[data-matrix-search="${focus.kind}"]`);
      if(el){try{el.focus({preventScroll:true});if(focus.type==='search'&&focus.start!=null)el.setSelectionRange(focus.start,focus.end);}catch{}}
    }
  }
  function captureUiScroll(){
    return {
      pageTop:Number(pageEl?.scrollTop)||0,
      pageLeft:Number(pageEl?.scrollLeft)||0,
      winX:Number(window.scrollX)||0,
      winY:Number(window.scrollY)||0,
      ...captureInnerScroll()
    };
  }
  function restoreUiScroll(snapshot){
    if(!snapshot)return;
    const token=++uiScrollRestoreToken;
    const apply=()=>{
      if(token!==uiScrollRestoreToken)return;
      if(pageEl){
        if(Math.abs((pageEl.scrollTop||0)-snapshot.pageTop)>1) pageEl.scrollTop=snapshot.pageTop;
        if(Math.abs((pageEl.scrollLeft||0)-snapshot.pageLeft)>1) pageEl.scrollLeft=snapshot.pageLeft;
      }
      if(Math.abs((window.scrollY||0)-snapshot.winY)>1 || Math.abs((window.scrollX||0)-snapshot.winX)>1) window.scrollTo(snapshot.winX,snapshot.winY);
    };
    apply();
    restoreInnerScroll(snapshot);
    requestAnimationFrame(()=>{apply();restoreInnerScroll(snapshot);requestAnimationFrame(apply);});
    setTimeout(apply,60);
    setTimeout(apply,140);
  }
  function preserveUiScroll(action){
    const snapshot=captureUiScroll();
    const result=action?.();
    restoreUiScroll(snapshot);
    return result;
  }

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const attr = esc;
  const norm = (v) => engine.normalize ? engine.normalize(v) : String(v ?? '').toLowerCase().trim();
  const fmt = (n, digits=0) => Number(n || 0).toLocaleString('fr-FR',{maximumFractionDigits:digits,minimumFractionDigits:digits});
  const sum = (arr, getter) => arr.reduce((s,x) => s + (Number(getter(x)) || 0), 0);
  const uniq = (values) => [...new Set(values.filter(v => String(v ?? '').trim() !== ''))].sort((a,b)=>String(a).localeCompare(String(b),'fr',{numeric:true,sensitivity:'base'}));
  const pct = (v,total) => total ? (100*v/total) : 0;
  const shorten = (v,n) => { v=String(v||''); return v.length>n ? v.slice(0,n-1)+'…' : v; };
  const escLines = v => esc(String(v??'').replace(/&lt;br\s*\/?\s*&gt;/gi,'\n').replace(/<br\s*\/?\s*>/gi,'\n'));


  function defaultCoverModel(){
    state.presentationCounter += 1;
    return {id:`cover_${Date.now()}_${state.presentationCounter}`,type:'cover',title:'Observatoire du bâtiment durable',subtitle:'Synthèse des indicateurs et analyses',dateText:new Date().toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),footerText:'Prestaterre Certifications',confidentialText:'CONFIDENTIEL',fontFamily:'Arial, sans-serif',titleSize:64,subtitleSize:28,dateSize:26,createdAt:new Date().toISOString()};
  }
  // V6.24 : boîte de captures + slides composées. Le bouton ▣ d'un graphique ou d'un tableau dépose une
  // capture dans la boîte de l'onglet Présentation ; on coche les captures voulues puis « Nouvelle slide » :
  // la slide les dispose automatiquement (grille ou mise en avant) en adaptant visuels et textes.
  const PRES_AREA={width:1160,height:450};   // zone des visuels d'une slide standard (1280×720)
  const PRES_ITEM_MAX_ZOOM=2.4;
  function loadPresentationState(){
    try{
      const raw=localStorage.getItem(PRESENTATION_STORAGE_KEY) || localStorage.getItem('newosb_v0517_presentation');
      if(raw){
        const parsed=JSON.parse(raw);
        state.presentationCaptures=Array.isArray(parsed?.captures)?parsed.captures.filter(c=>c&&c.id):[];
        if(Array.isArray(parsed?.slides)) state.presentationSlides=parsed.slides.map(s=>({type:'content',confidentialText:'CONFIDENTIEL',...s}));
        state.presentationActiveId=parsed?.activeId||state.presentationSlides[0]?.id||'';
        state.presentationCounter=Math.max(Number(parsed?.counter)||0,state.presentationSlides.length||0);
        // Slides des versions précédentes (un visuel par slide) : le visuel devient une capture de la boîte.
        state.presentationSlides.forEach(s=>{
          if(s.type==='cover'||Array.isArray(s.captureIds))return;
          s.captureIds=[];
          if(s.contentHtml){state.presentationCounter+=1;const cap={id:`cap_${Date.now()}_${state.presentationCounter}`,title:s.title||'Capture',kicker:s.kicker||'',legend:s.legend||'',scope:s.scope||'',sourcePage:s.sourcePage||'',contentHtml:s.contentHtml,w:0,h:0,createdAt:s.createdAt||new Date().toISOString()};state.presentationCaptures.push(cap);s.captureIds=[cap.id];}
          delete s.contentHtml;
        });
      }
      if(!state.presentationSlides.some(s=>s.type==='cover')) state.presentationSlides.unshift(defaultCoverModel());
      const cover=state.presentationSlides.find(s=>s.type==='cover');
      const ci=state.presentationSlides.findIndex(s=>s.type==='cover');
      if(ci>0){state.presentationSlides.splice(ci,1);state.presentationSlides.unshift(cover);}
      if(!state.presentationActiveId) state.presentationActiveId=cover?.id||state.presentationSlides[0]?.id||'';
      savePresentationState();
    }catch{
      state.presentationSlides=[defaultCoverModel()];state.presentationCaptures=[];
      state.presentationActiveId=state.presentationSlides[0].id;
    }
  }
  function savePresentationState(){
    try{
      localStorage.setItem(PRESENTATION_STORAGE_KEY, JSON.stringify({
        version:2,
        captures:state.presentationCaptures,
        slides:state.presentationSlides,
        activeId:state.presentationActiveId,
        counter:state.presentationCounter
      }));
      return true;
    }catch{
      try{engine.toast?.('Mémoire du navigateur pleine : supprime des captures inutilisées pour enregistrer la présentation.');}catch{}
      return false;
    }
  }
  function currentPresentationSlide(){
    if(!state.presentationSlides.length) return null;
    if(!state.presentationSlides.some(s=>s.id===state.presentationActiveId)) state.presentationActiveId=state.presentationSlides[0].id;
    return state.presentationSlides.find(s=>s.id===state.presentationActiveId) || state.presentationSlides[0] || null;
  }
  function fontChoices(){
    return ['Arial, sans-serif','Helvetica, Arial, sans-serif','Georgia, serif','Times New Roman, serif','Trebuchet MS, sans-serif','Verdana, sans-serif'];
  }
  function activeFilterScopeText(){
    const defs=[['year','Année certification'],['createdYear','Année de création'],['referential','Référentiel'],['moaGroup','Groupe MOA'],['status','Avancement'],['moa','Maître d’ouvrage'],['region','Région'],['department','Département'],['profile','Profil'],['socialZone','Zonage']];
    const parts=defs.map(([key,label])=>{
      const vals=globalFilterValues(key);
      if(!vals.length)return '';
      const display=vals.map(v=>key==='status'?(STATUS_LABELS[v]||v):(key==='department'?`${v} ${departmentName(v)}`:v));
      return `${label} : ${display.join(', ')}`;
    }).filter(Boolean);
    const analytics=state.crossFilters.map(f=>f.label).filter(Boolean);
    const combined=[];
    if(parts.length) combined.push(`Filtres : ${parts.join(' · ')}`);
    if(analytics.length) combined.push(`Analyse croisée : ${analytics.join(' · ')}`);
    if(String(state.search||'').trim()) combined.push(`Recherche${state.searchPerf?' (labels et performances)':''} : ${String(state.search).trim()}`);
    return combined.join(' | ') || 'Périmètre : ensemble de la base disponible';
  }
  function generatorLaunchScope(){
    const ops=filteredOperations();
    // Codes réels : en mode anonymisé, les codes affichés sont des pseudonymes qu'Obslide ne connaît pas.
    let operationCodes=[...new Set(ops.map(o=>String(o.code||'').trim()).filter(Boolean))];
    if(privacy()?.enabled?.()&&runtime().connected){const real=engine.resolveRealCodes?.(operationCodes);if(real?.codes?.length)operationCodes=real.codes;}
    return {
      operationCodes,
      count:ops.length,
      summary:activeFilterScopeText(),
      sourcePage:state.page,
      search:String(state.search||''),
      filters:{
        year:globalFilterValues('year'),
        createdYear:globalFilterValues('createdYear'),
        referential:globalFilterValues('referential'),
        programType:globalFilterValues('programType'),
        moaGroup:globalFilterValues('moaGroup'),
        status:globalFilterValues('status'),
        moa:globalFilterValues('moa'),
        region:globalFilterValues('region'),
        department:globalFilterValues('department'),
        profile:globalFilterValues('profile'),
        socialZone:globalFilterValues('socialZone')
      },
      crossFilters:state.crossFilters.map(f=>({key:f.key,value:f.value,label:f.label}))
    };
  }
  // Données remises à Obslide quand il s'ouvre depuis le bouton « Générateur de rapports » : opérations
  // affichées (filtres globaux) et lignes RAPPORT affichées par l'onglet Exigences (ses filtres), anonymisées si besoin.
  // Transmises de fenêtre à fenêtre, en mémoire, uniquement à la même origine (rien n'est stocké).
  const OBSLIDE_REQ_HEADERS=['Évaluation: Code interne','Évaluation: Opération: Code interne','Exigence associée: Nom',"Code d'exigence",'Exigence validée','Évaluation: Statut','Évaluation: Opération: Référentiel: Nom du référentiel','Évaluation: Opération: Version du référentiel applicable: Version',"Évaluation: Opération: Maître d'ouvrage: Nom de la société",'Évaluation: Opération: Mentions','Évaluation: Opération: Région','Évaluation: Opération: Année','Cible','Évaluation: Opération: Profil spécifique','Exigence associée: Exigence de référence: Intitulé'];
  // V6.67.1 : contrats disponibles hors du périmètre filtré (mêmes lignes source, anonymisées si besoin), préparés
  // SEULEMENT quand Obslide les demande (case « Limiter au périmètre Observatoire » décochée) : l'ouverture reste aussi rapide qu'avant.
  // V6.70 : tous les contrats de chaque opération (rawRows), pas seulement le premier — Obslide reçoit ainsi les contrats
  // annulés, abandonnés ou en version préliminaire d'une opération qui a aussi un contrat actif.
  const generatorContractRows=o=>(Array.isArray(o?.rawRows)&&o.rawRows.length?o.rawRows:(o?.raw?[o.raw]:[])).filter(r=>r&&typeof r==='object').map(r=>({...r}));
  // V6.71 : même clé que le regroupement des lignes (code interne, sinon n° de contrat, sinon nom). Avant : comparaison sur le
  // seul code — toutes les opérations sans code partageaient le code vide et n'étaient jamais transmises dès qu'une était dans le périmètre.
  const generatorOpKey=o=>{const c=String(o?.code||'').trim(),n=String(o?.contractNumber||'').trim();return c?'code:'+c.toLowerCase():n?'contrat:'+n.toLowerCase():'nom:'+String(o?.name||'').trim().toLowerCase();};
  function generatorOtherRows(scope){
    const inScope=new Set(filteredOperations().map(generatorOpKey));
    return sourceOperations().filter(o=>!inScope.has(generatorOpKey(o))).flatMap(generatorContractRows);
  }
  function generatorHandoffData(scope){
    const P=privacy(),anon=!!P?.enabled?.();
    // Lignes source (une par opération affichée, anonymisées si besoin) : Obslide les convertit avec son propre
    // code, comme pour sa propre source, ce qui garantit des slides cohérentes.
    const ops=filteredOperations();
    const operationRows=ops.flatMap(generatorContractRows);
    const operationCodes=ops.map(o=>String(o.code||'')).filter(Boolean);
    const visible=window.NEWOSB_REQUIREMENTS?.status?.().connected?window.NEWOSB_REQUIREMENTS.exportVisibleRows?.():null;
    const rows=(visible?.rows||[]).map(r=>{
      const x=anon&&P.anonymizeRequirementRow?{...P.anonymizeRequirementRow(r),evaluationCode:P.evaluationCode?P.evaluationCode(r.evaluationCode):P.id(r.evaluationCode,'EVA')}:r;
      return [x.evaluationCode,x.operationCode,x.requirement||x.requirementLabel,x.requirementCode,x.requirementValidated,x.status,x.referential,x.referentialVersion,x.moa,x.mentions,x.region,x.operationYear||'',x.target||'',anon?'':x.profile||'',x.associatedRequirementReferenceTitle||x.requirementReference||''].map(v=>String(v??''));   // profil (nom de client) non transmis en mode anonymisé
    });
    // V6.71 : décompte de toute la base chargée par l'Observatoire, pour qu'Obslide vérifie qu'il a tout reçu (case décochée)
    const all=sourceOperations(), sourceStats={operations:all.length,rows:all.reduce((n,o)=>n+(Array.isArray(o.rawRows)&&o.rawRows.length?o.rawRows.length:1),0),inScope:ops.length};
    // V6.73 : sources réellement lues (classeur, onglet, dates, complément TotalRecoll) pour la « Table des graphiques » d'Obslide.
    const rt=runtime()||{},sm=rt.sourceMeta||{},sx=sm.source||{};
    // V6.74 : valeurs des filtres globaux pour CHAQUE opération de la base (et indicateur « dans la base » : hors opérations
    // perdues / abandonnées) — Obslide applique les mêmes filtres et retrouve exactement le panel affiché ici.
    const OBS_COLS=['year','createdYear','referential','programType','moaGroup','status','moa','region','department','profile','socialZone'];
    const obsVal={year:o=>String(o.year??''),createdYear:o=>String(o.createdYear??''),referential:o=>o.referential||'',programType:o=>o.programType||PROGRAM_TYPE_MISSING,moaGroup:o=>o.moaGroup||'Non précisé',
      status:o=>STATUS_LABELS[o.status]||o.status||'',moa:o=>o.moa||'',region:o=>operationRegion(o),department:o=>o.department?`${o.department} · ${departmentName(o.department)}`:'',profile:o=>o.profile||'Non précisé',socialZone:o=>o.socialZone||'Non précisé'};
    const obsFields={cols:OBS_COLS,rows:all.map(o=>[String(o.code||''),String(o.contractNumber||''),String(o.name||''),isLostAbandonedOperation(o)?0:1,...OBS_COLS.map(k=>{try{return obsVal[k](o);}catch{return '';}})])};
    const sources={observatoireVersion:'V6.74',mode:rt.mode||'',sheet:{spreadsheet:sx.spreadsheet||'',sheet:sx.sheet||rt.sourceTab||'',modifiedAt:sx.modifiedAt||'',readAt:sm.readAt||rt.lastLoadedAt||'',scriptVersion:sm.version||''},recoll:rt.recoll||null};
    return {operationRows,othersAvailable:true,operationCodes,operationCount:ops.length,sourceStats,sources,obsFields,requirements:rows.length?{headers:OBSLIDE_REQ_HEADERS,rows,summary:visible.summary,evaluations:visible.evaluations}:null,anonymized:anon,summary:scope?.summary||''};
  }
  async function cloneAsPortableHtml(node){
    const clone=node.cloneNode(true);
    clone.querySelectorAll('[data-add-presentation], .obs-evolution-basis, .obs-pres-head-tools, .obs-kpi-group-pres-btn, .obs-table-pager, .req-pager, .obs-view-toggle, .req-view-toggle, .obs-table-search').forEach(el=>el.remove());
    clone.querySelectorAll('button').forEach(btn=>{btn.setAttribute('type','button');});
    const imgs=[...clone.querySelectorAll('img')];
    await Promise.all(imgs.map(async img=>{
      const src=img.getAttribute('src');if(!src)return;
      const abs=new URL(src,location.href).href;
      try{const res=await fetch(abs,{cache:'force-cache'});if(!res.ok)throw new Error();img.setAttribute('src',await dataUrlFromBlob(await res.blob()));}
      catch{img.setAttribute('src',abs);}
    }));
    clone.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
    return clone.outerHTML;
  }
  // ▣ : dépose une capture du graphique / tableau dans la boîte de l'onglet Présentation.
  async function addCurrentCardToPresentation(trigger){
    const card=trigger?.closest('.obs-card, .obs-kpi-summary-group, .obs-kpi');
    if(!card)return;
    const isKpi=card.classList.contains('obs-kpi');
    const isKpiGroup=card.classList.contains('obs-kpi-summary-group');
    const head=card.querySelector('.obs-card-head');
    const title=(isKpiGroup?'Chiffres clés':(isKpi?(card.querySelector(':scope > span')?.textContent||'Chiffre clé'):(head?.querySelector('h2')?.textContent||'Capture'))).trim();
    const kicker=(isKpiGroup?'VUE D’ENSEMBLE':(isKpi?'CHIFFRE CLÉ':(head?.querySelector('span')?.textContent||'OBSERVATOIRE DU BÂTIMENT DURABLE'))).trim();
    const legend=(isKpiGroup?'Opérations · Logements · Bâtiments · Maîtres d’ouvrage':(isKpi?(card.querySelector(':scope > small')?.textContent||''):(head?.querySelector('small')?.textContent||card.querySelector('.obs-table-note')?.textContent||''))).trim();
    // Taille naturelle du visuel (sans l'en-tête de la carte) : sert à choisir la disposition des slides.
    const cs=getComputedStyle(card),padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0),padY=(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0);
    const w=Math.round(Math.max(160,card.clientWidth-padX)),h=Math.round(Math.max(60,card.clientHeight-padY-(head?.offsetHeight||0)));
    const clone=card.cloneNode(true);
    clone.querySelectorAll('.obs-pres-head-tools,.obs-kpi-pres-btn,.obs-kpi-group-pres-btn').forEach(el=>el.remove());
    clone.querySelectorAll('.obs-card-head .obs-card-action').forEach(el=>el.remove());
    clone.querySelector('.obs-card-head')?.remove();
    state.presentationCounter += 1;
    const capture={id:`cap_${Date.now()}_${state.presentationCounter}`,title,kicker,legend,scope:activeFilterScopeText(),sourcePage:state.page,contentHtml:await cloneAsPortableHtml(clone),w,h,createdAt:new Date().toISOString()};
    state.presentationCaptures.push(capture);
    state.presentationChecked.add(capture.id);
    savePresentationState();
    trigger.classList.add('is-captured');setTimeout(()=>trigger.classList.remove('is-captured'),1200);
    try{engine.toast?.(`Capture ajoutée : ${title} · ${state.presentationCaptures.length} dans la boîte de l’onglet Présentation`);}catch{}
  }
  // Cocher une capture ne redessine pas la page (pas de saut) : seuls la ligne et les boutons sont mis à jour.
  function updateCaptureSelectionUi(){
    const n=checkedCaptureIds().length;
    pageEl.querySelectorAll('[data-pres-capture-check]').forEach(cb=>{const on=state.presentationChecked.has(cb.dataset.presCaptureCheck);cb.checked=on;cb.closest('.obs-pres-capture')?.classList.toggle('is-checked',on);});
    const nb=pageEl.querySelector('[data-pres-new-slide]');if(nb){nb.disabled=!n;nb.textContent=`＋ Nouvelle slide${n?` (${n})`:''}`;}
    const ab=pageEl.querySelector('[data-pres-add-to-slide]');if(ab)ab.disabled=!n;
    const none=pageEl.querySelector('[data-pres-capture-none]');if(none)none.disabled=!n;
  }
  function presentationCapture(id){return state.presentationCaptures.find(c=>c.id===id)||null;}
  function slideCaptures(slide){return (slide?.captureIds||[]).map(presentationCapture).filter(Boolean);}
  function captureUseCount(id){return state.presentationSlides.filter(s=>(s.captureIds||[]).includes(id)).length;}
  function checkedCaptureIds(){return state.presentationCaptures.map(c=>c.id).filter(id=>state.presentationChecked.has(id));}
  function slideTextsFromCaptures(caps){
    if(caps.length===1)return {title:caps[0].title,kicker:caps[0].kicker,legend:caps[0].legend};
    const kickers=[...new Set(caps.map(c=>c.kicker).filter(Boolean))];
    const joined=caps.map(c=>c.title).join(' · ');
    return {title:joined.length<=58?joined:`${caps[0].title} et ${caps.length-1} autre${caps.length>2?'s':''} visuel${caps.length>2?'s':''}`,kicker:kickers.length===1?kickers[0]:'OBSERVATOIRE DU BÂTIMENT DURABLE',legend:''};
  }
  function scopeFromCaptures(caps){const scopes=[...new Set(caps.map(c=>c.scope).filter(Boolean))];return scopes.join(' | ');}
  function createSlideFromSelection(){
    const ids=checkedCaptureIds();
    if(!ids.length){try{engine.toast?.('Coche au moins une capture dans la boîte.');}catch{}return;}
    const caps=ids.map(presentationCapture);
    state.presentationCounter += 1;
    const slide={id:`slide_${Date.now()}_${state.presentationCounter}`,type:'content',...slideTextsFromCaptures(caps),notes:'',scope:scopeFromCaptures(caps),confidentialText:'CONFIDENTIEL',fontFamily:fontChoices()[0],titleSize:caps.length>1?42:50,legendSize:20,footerSize:16,bodyScale:100,layout:'auto',showItemTitles:caps.length>1,captureIds:ids,createdAt:new Date().toISOString()};
    const at=state.presentationSlides.findIndex(s=>s.id===state.presentationActiveId);
    state.presentationSlides.splice(at>=0?at+1:state.presentationSlides.length,0,slide);
    state.presentationActiveId=slide.id;
    state.presentationChecked.clear();
    savePresentationState();renderPage();
  }
  function addSelectionToSlide(id){
    const slide=state.presentationSlides.find(s=>s.id===id);if(!slide||slide.type==='cover')return;
    const ids=checkedCaptureIds().filter(c=>!(slide.captureIds||[]).includes(c));
    if(!ids.length){try{engine.toast?.('Coche des captures qui ne sont pas déjà sur cette slide.');}catch{}return;}
    slide.captureIds=[...(slide.captureIds||[]),...ids];
    if(slide.captureIds.length>1&&slide.showItemTitles===undefined)slide.showItemTitles=true;
    slide.scope=scopeFromCaptures(slideCaptures(slide));
    state.presentationChecked.clear();
    savePresentationState();renderPage();
  }
  function moveSlideItem(slideId,capId,delta){
    const slide=state.presentationSlides.find(s=>s.id===slideId);if(!slide)return;
    const list=slide.captureIds||[],i=list.indexOf(capId),j=i+delta;if(i<0||j<0||j>=list.length)return;
    [list[i],list[j]]=[list[j],list[i]];savePresentationState();renderPage();
  }
  // Glisser-déposer : un visuel déposé sur un autre prend sa place (sur la slide ou dans la liste de l'éditeur).
  function placeSlideItem(slideId,capId,targetId){
    const slide=state.presentationSlides.find(s=>s.id===slideId);if(!slide||capId===targetId)return;
    const list=slide.captureIds||[],from=list.indexOf(capId),to=list.indexOf(targetId);if(from<0||to<0)return;
    list.splice(from,1);list.splice(to,0,capId);savePresentationState();renderPage();
  }
  function removeSlideItem(slideId,capId){
    const slide=state.presentationSlides.find(s=>s.id===slideId);if(!slide)return;
    slide.captureIds=(slide.captureIds||[]).filter(c=>c!==capId);savePresentationState();renderPage();
  }
  function deletePresentationCapture(id){
    const cap=presentationCapture(id);if(!cap)return;
    const used=captureUseCount(id);
    if(used&&!window.confirm(`« ${cap.title} » est utilisée sur ${used} slide${used>1?'s':''}. La supprimer de la boîte la retire aussi de ces slides. Continuer ?`))return;
    state.presentationCaptures=state.presentationCaptures.filter(c=>c.id!==id);
    state.presentationSlides.forEach(s=>{if(s.captureIds)s.captureIds=s.captureIds.filter(c=>c!==id);});
    state.presentationChecked.delete(id);
    savePresentationState();renderPage();
  }
  function clearPresentationCaptures(){
    if(!state.presentationCaptures.length)return;
    if(!window.confirm('Vider la boîte de captures ? Les slides qui les utilisent perdront leurs visuels.'))return;
    state.presentationCaptures=[];state.presentationChecked.clear();
    state.presentationSlides.forEach(s=>{if(s.captureIds)s.captureIds=[];});
    savePresentationState();renderPage();
  }
  function ensureCoverSlide(){
    let cover=state.presentationSlides.find(s=>s.type==='cover');
    if(!cover){
      cover=defaultCoverModel();
      state.presentationSlides.unshift(cover);
    }else{
      const i=state.presentationSlides.findIndex(s=>s.id===cover.id);
      if(i>0){state.presentationSlides.splice(i,1);state.presentationSlides.unshift(cover);}
    }
    state.presentationActiveId=cover.id;
    savePresentationState();
    renderPage();
  }
  function updatePresentationField(id,key,value){
    const slide=state.presentationSlides.find(s=>s.id===id); if(!slide)return;
    if(['titleSize','legendSize','footerSize','bodyScale','subtitleSize','dateSize'].includes(key)) slide[key]=Number(value)||0;
    else if(key==='showItemTitles') slide[key]=!!value;
    else slide[key]=value;
    savePresentationState();
  }
  function duplicatePresentationSlide(id){
    const source=state.presentationSlides.find(s=>s.id===id); if(!source)return;
    if(source.type==='cover') return;
    state.presentationCounter += 1;
    const copy=JSON.parse(JSON.stringify(source));
    copy.id=`slide_${Date.now()}_${state.presentationCounter}`;
    copy.title=`${source.title} (copie)`;
    state.presentationSlides.splice(state.presentationSlides.findIndex(s=>s.id===id)+1,0,copy);
    state.presentationActiveId=copy.id;
    savePresentationState();
    renderPage();
  }
  function movePresentationSlide(id,delta){
    const i=state.presentationSlides.findIndex(s=>s.id===id); if(i<0)return;
    if(state.presentationSlides[i]?.type==='cover') return;
    const coverOffset=state.presentationSlides[0]?.type==='cover'?1:0;
    const j=i+delta; if(j<coverOffset||j>=state.presentationSlides.length)return;
    const [slide]=state.presentationSlides.splice(i,1); state.presentationSlides.splice(j,0,slide);
    state.presentationActiveId=slide.id;
    savePresentationState();
    renderPage();
  }
  function deletePresentationSlide(id){
    const i=state.presentationSlides.findIndex(s=>s.id===id); if(i<0)return;
    state.presentationSlides.splice(i,1);
    state.presentationActiveId=state.presentationSlides[Math.max(0,i-1)]?.id || state.presentationSlides[0]?.id || '';
    savePresentationState();
    renderPage();
  }
  function clearPresentationSlides(){
    const cover=defaultCoverModel(); state.presentationSlides=[cover]; state.presentationActiveId=cover.id; savePresentationState(); renderPage();
  }

  // ---- Disposition automatique des captures d'une slide ----
  const PRES_LAYOUTS=[['auto','Automatique'],['feature','Mise en avant (1 grand + autres)'],['1','1 colonne'],['2','2 colonnes'],['3','3 colonnes'],['4','4 colonnes']];
  // V6.61 — « Taille des textes » agrandit aussi les petits textes des visuels capturés (ex. lectures à droite des jauges de marge).
  function presCapText(slide){return Math.round(((Number(slide?.legendSize)||20)/20)*1000)/1000;}
  function presItemTitleSize(n,slide){const base=n<=1?20:n===2?18:n===3?16:n===4?15:n<=6?14:13;return Math.round(base*((Number(slide?.legendSize)||20)/20)*10)/10;}
  function presentationLayout(caps,slide,W=PRES_AREA.width,H=PRES_AREA.height){
    const n=caps.length;if(!n)return [];
    const gap=n>1?14:0,showTitles=n>1?slide?.showItemTitles!==false:!!slide?.showItemTitles,head=showTitles?Math.round(presItemTitleSize(n,slide)*1.45+8):0,pad=n>1?20:0;
    const nat=caps.map(c=>({w:Math.max(120,Number(c.w)||1100),h:Math.max(60,Number(c.h)||520)}));
    const grid=cols=>{const rows=Math.ceil(n/cols),rowH=(H-gap*(rows-1))/rows,out=[];let i=0;for(let r=0;r<rows;r++){const k=Math.min(cols,n-i),cw=(W-gap*(k-1))/k;for(let j=0;j<k;j++)out.push({x:j*(cw+gap),y:r*(rowH+gap),w:cw,h:rowH}),i++;}return out;};
    const feature=()=>{if(n<2)return grid(1);const lw=Math.round((W-gap)*(n===2?0.6:0.58)),rw=W-gap-lw,rh=(H-gap*(n-2))/(n-1),out=[{x:0,y:0,w:lw,h:H}];for(let i=1;i<n;i++)out.push({x:lw+gap,y:(i-1)*(rh+gap),w:rw,h:rh});return out;};
    const fitted=rects=>rects.map((r,i)=>Math.min((r.w-pad)/nat[i].w,(r.h-pad-head)/nat[i].h,PRES_ITEM_MAX_ZOOM));
    const score=rects=>{const k=fitted(rects),areas=k.map((v,i)=>v*v*nat[i].w*nat[i].h),total=areas.reduce((a,b)=>a+b,0),min=Math.min(...areas),max=Math.max(...areas)||1;return total*Math.pow(min/max,0.18);};
    const mode=String(slide?.layout||'auto');
    let rects;
    if(mode==='feature')rects=feature();
    else if(/^[1-4]$/.test(mode))rects=grid(Math.min(n,Number(mode)));
    else{const cands=[];for(let c=1;c<=Math.min(n,4);c++)cands.push(grid(c));if(n>=3&&n<=5)cands.push(feature());rects=cands.reduce((best,c)=>score(c)>score(best)?c:best,cands[0]);}
    return rects.map(r=>({...r,head,pad}));
  }
  function presentationItemsMarkup(slide,editable=true){
    const caps=slideCaptures(slide),n=caps.length;
    if(!n)return `<div class="obs-pres-items is-empty" style="width:${PRES_AREA.width}px;height:${PRES_AREA.height}px"><div class="obs-pres-items-empty"><b>Slide sans visuel</b><span>Coche des captures dans la boîte, à gauche, puis « Ajouter à cette slide ».</span></div></div>`;
    const rects=presentationLayout(caps,slide),ts=presItemTitleSize(n,slide),scale=Math.max(.5,Math.min(1,(Number(slide.bodyScale)||100)/100));
    const dnd=editable&&n>1;
    return `<div class="obs-pres-items ${n>1?'is-multi':'is-single'}" data-pres-scale="${scale}" style="width:${PRES_AREA.width}px;height:${PRES_AREA.height}px;--pres-item-title:${ts}px;--pres-cap-text:${presCapText(slide)}">${caps.map((c,i)=>{const r=rects[i];return `<section class="obs-pres-item" style="left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px;width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px;padding:${r.pad/2}px" ${dnd?`data-pres-drop-item="${attr(c.id)}" data-pres-id="${attr(slide.id)}"`:''}>${dnd?`<span class="obs-pres-item-grip" draggable="true" data-pres-drag-item="${attr(c.id)}" data-pres-id="${attr(slide.id)}" title="Glisser sur un autre visuel pour échanger leur place" aria-hidden="true">⠿</span>`:''}${r.head?`<header class="obs-pres-item-head" style="height:${r.head}px"><b ${editable?`contenteditable="true" spellcheck="false" data-pres-capture-title="${attr(c.id)}"`:''}>${esc(c.title)}</b></header>`:''}<div class="obs-pres-item-body" style="height:calc(100% - ${r.head}px)"><div class="obs-pres-item-scaler" data-nat-w="${Math.max(120,Number(c.w)||1100)}" data-nat-h="${Math.max(60,Number(c.h)||520)}" style="width:${Math.max(120,Number(c.w)||1100)}px">${c.contentHtml||''}</div></div></section>`;}).join('')}</div>`;
  }
  // Mise à l'échelle de chaque visuel dans sa case (le contenu est rendu à sa largeur d'origine, puis réduit
  // ou agrandi proportionnellement et centré). Appelée après chaque affichage et avant chaque export.
  function fitPresentationItems(root){
    (root||document).querySelectorAll('.obs-pres-items').forEach(area=>{
      const scale=Number(area.dataset.presScale)||1;
      area.querySelectorAll('.obs-pres-item-body').forEach(body=>{
        const el=body.querySelector('.obs-pres-item-scaler');if(!el)return;
        const bw=body.clientWidth,bh=body.clientHeight,natW=Number(el.dataset.natW)||1100;if(!bw||!bh)return;
        el.style.transform='none';
        // Le visuel est rendu à plusieurs largeurs proches de sa largeur d'origine (graphiques, tableaux et
        // tuiles se réorganisent) ; on garde celle qui remplit le mieux la case, à lisibilité égale.
        const widths=[...new Set([1,0.8,0.65,1.25,...(el.querySelector('.obs-margin-card')?[1.5,1.8,2.2,2.6]:[])].map(f=>Math.round(Math.max(260,natW*f))))]; // V6.61 : encart de marge (haut) aussi essayé plus large
        let best=null;
        widths.forEach((w,i)=>{el.style.width=`${w}px`;const ew=Math.max(w,el.scrollWidth),h=Math.max(1,el.offsetHeight||Number(el.dataset.natH)||520),k=Math.min(bw/ew,bh/h,PRES_ITEM_MAX_ZOOM),area=k*k*w*h*(i===0?1.08:1)*(k<.5?k/.5:1);if(!best||area>best.area)best={w,h,k,area};});
        el.style.width=`${best.w}px`;
        // Un contenu à largeur minimale (tunnel, tableau large) peut dépasser : on retient sa largeur réelle.
        const ew=Math.max(best.w,el.scrollWidth),h=Math.max(1,el.offsetHeight||best.h),k=Math.min(bw/ew,bh/h,PRES_ITEM_MAX_ZOOM)*scale;
        if(ew>best.w)el.style.width=`${ew}px`;
        el.style.transform=`translate(${((bw-ew*k)/2).toFixed(1)}px,${((bh-h*k)/2).toFixed(1)}px) scale(${k.toFixed(4)})`;
      });
    });
  }
  // Aperçu : la slide (1280×720) est réduite pour tenir dans la largeur disponible ; les exports gardent la taille réelle.
  function fitPresentationPreview(){
    const box=pageEl.querySelector('[data-pres-stage-fit]'),stage=box?.querySelector('#obsPresentationStage');if(!box||!stage)return;
    stage.style.transformOrigin='0 0';
    if(document.fullscreenElement===box){const k=Math.min(window.innerWidth/1280,window.innerHeight/720);stage.style.left=`${Math.round((window.innerWidth-1280*k)/2)}px`;stage.style.top=`${Math.round((window.innerHeight-720*k)/2)}px`;stage.style.transform=`scale(${k.toFixed(4)})`;return;}
    stage.style.left='';stage.style.top='';
    const avail=box.parentElement.clientWidth-parseFloat(getComputedStyle(box.parentElement).paddingLeft||0)-parseFloat(getComputedStyle(box.parentElement).paddingRight||0);
    const k=Math.max(.35,Math.min(1,avail/1280));
    state.presPreviewScale=k;
    stage.style.transform=k<1?`scale(${k.toFixed(4)})`:'';stage.style.transformOrigin='0 0';
    box.style.width=`${Math.round(1280*k)}px`;box.style.height=`${Math.round(720*k)}px`;
  }
  window.addEventListener('resize',()=>{if(state.page==='presentation')fitPresentationPreview();});
  // V6.61 — tailles de texte d'une slide standard : l'en-tête et le bas de page prennent la hauteur de leurs textes,
  // la zone des visuels se place entre les deux (réduite si besoin) ; sur-titre, mention et numéro suivent les curseurs.
  function presSlideMetrics(slide){
    const T=Number(slide.titleSize)||50,L=Number(slide.legendSize)||20,F=Number(slide.footerSize)||16;
    const kicker=Math.max(11,Math.round(L*.55)),conf=Math.max(10,Math.round(L*.5)),num=Math.max(11,Math.round(F*.7));
    const topH=Math.ceil(kicker*1.05+4+T*.98+4+L*1.1+2),figTop=28+topH+27,botH=Math.max(50,Math.round(F*1.45*2+3)),figBottom=24+botH+16;
    const fit=Math.max(.4,Math.min(1,(720-figTop-figBottom-32)/PRES_AREA.height));
    return {T,L,F,kicker,conf,num,topH,figTop,botH,figBottom,fit};
  }
  function presStageVars(slide){
    const m=presSlideMetrics(slide);
    return `--pres-title-size:${m.T}px;--pres-legend-size:${m.L}px;--pres-footer-size:${m.F}px;--pres-kicker-size:${m.kicker}px;--pres-conf-size:${m.conf}px;--pres-num-size:${m.num}px;--pres-top-h:${m.topH}px;--pres-fig-top:${m.figTop}px;--pres-bottom-h:${m.botH}px;--pres-fig-bottom:${m.figBottom}px;--pres-fit:${m.fit.toFixed(4)};`;
  }
  function presentationSlideMarkup(slide){
    if(!slide) return `<div class="obs-empty">Aucune slide. Ajoute une couverture ou crée une slide depuis la boîte de captures.</div>`;
    const slideIndex=Math.max(1,state.presentationSlides.findIndex(s=>s.id===slide.id)+1);
    if(slide.type==='cover'){
      return `<article id="obsPresentationStage" class="obs-pres-stage obs-pres-stage-cover" style="--pres-title-size:${Number(slide.titleSize)||64}px;--pres-subtitle-size:${Number(slide.subtitleSize)||28}px;--pres-date-size:${Number(slide.dateSize)||26}px;font-family:${attr(slide.fontFamily||fontChoices()[0])}">
        <img class="obs-pres-cover-bg" src="assets/cover_banner.png" alt="Bandeau Prestaterre Certifications">
        <div class="obs-pres-cover-copy">
          <h2 contenteditable="true" spellcheck="false" data-pres-editable="title" data-pres-id="${attr(slide.id)}">${esc(slide.title||'Observatoire du bâtiment durable')}</h2>
          <p contenteditable="true" spellcheck="false" data-pres-editable="subtitle" data-pres-id="${attr(slide.id)}">${esc(slide.subtitle||'')}</p>
          <div class="obs-pres-cover-date" contenteditable="true" spellcheck="false" data-pres-editable="dateText" data-pres-id="${attr(slide.id)}">${esc(slide.dateText||'')}</div>
        </div>
      </article>`;
    }
    return `<article id="obsPresentationStage" class="obs-pres-stage obs-pres-stage-standard" style="${presStageVars(slide)}font-family:${attr(slide.fontFamily||fontChoices()[0])}">
      <div class="obs-pres-safe">
      <div class="obs-pres-osb-brand"><img src="assets/prestaterre_logo_green.png" alt="Prestaterre"></div>
      <div class="obs-pres-confidential" contenteditable="true" spellcheck="false" data-pres-editable="confidentialText" data-pres-id="${attr(slide.id)}">${esc(slide.confidentialText||'CONFIDENTIEL')}</div>
      <div class="obs-pres-top"><div class="obs-pres-title-line"></div><div class="obs-pres-title-block"><div class="obs-pres-kicker" contenteditable="true" spellcheck="false" data-pres-editable="kicker" data-pres-id="${attr(slide.id)}">${esc(slide.kicker||'OBSERVATOIRE DU BÂTIMENT DURABLE')}</div><h2 contenteditable="true" spellcheck="false" data-pres-editable="title" data-pres-id="${attr(slide.id)}">${esc(slide.title||'Titre de slide')}</h2><p contenteditable="true" spellcheck="false" data-pres-editable="legend" data-pres-id="${attr(slide.id)}">${esc(slide.legend||'')}</p></div></div>
      <div class="obs-pres-figure-wrap ${slideCaptures(slide).length>1?'is-multi':''}">${presentationItemsMarkup(slide)}</div>
      <div class="obs-pres-bottom"><div class="obs-pres-scope" contenteditable="true" spellcheck="false" data-pres-editable="scope" data-pres-id="${attr(slide.id)}">${esc(slide.scope||'')}</div><div class="obs-pres-notes" contenteditable="true" spellcheck="false" data-pres-editable="notes" data-pres-id="${attr(slide.id)}">${esc(slide.notes||'')}</div><div class="obs-pres-page-number">${slideIndex}</div></div>
      </div>
    </article>`;
  }
  function presentationEditor(slide){
    if(!slide)return '<div class="obs-pres-editor-card"><h3>Édition de la slide</h3><p>Sélectionne ou crée une slide pour commencer.</p></div>';
    if(slide.type==='cover'){
      return `<div class="obs-pres-editor-card"><h3>Couverture</h3>
        <label>Titre<input type="text" data-pres-field="title" data-pres-id="${attr(slide.id)}" value="${attr(slide.title||'')}"></label>
        <label>Sous-titre<textarea data-pres-field="subtitle" data-pres-id="${attr(slide.id)}">${esc(slide.subtitle||'')}</textarea></label>
        <label>Date / période<input type="text" data-pres-field="dateText" data-pres-id="${attr(slide.id)}" value="${attr(slide.dateText||'')}"></label>
        <label>Police<select data-pres-field="fontFamily" data-pres-id="${attr(slide.id)}">${fontChoices().map(f=>`<option value="${attr(f)}" ${slide.fontFamily===f?'selected':''}>${esc(f.split(',')[0])}</option>`).join('')}</select></label>
        <label>Taille titre <input type="range" min="40" max="92" step="1" data-pres-field="titleSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.titleSize||64)}"><span>${fmt(slide.titleSize||64)} px</span></label>
        <label>Taille sous-titre <input type="range" min="18" max="44" step="1" data-pres-field="subtitleSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.subtitleSize||28)}"><span>${fmt(slide.subtitleSize||28)} px</span></label>
        <label>Taille date <input type="range" min="18" max="42" step="1" data-pres-field="dateSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.dateSize||26)}"><span>${fmt(slide.dateSize||26)} px</span></label>
      </div>`;
    }
    const caps=slideCaptures(slide),n=caps.length;
    const items=n?`<ol class="obs-pres-item-list">${caps.map((c,i)=>`<li draggable="true" data-pres-drag-item="${attr(c.id)}" data-pres-drop-item="${attr(c.id)}" data-pres-id="${attr(slide.id)}" title="Glisser pour changer l’ordre"><span>${esc(shorten(c.title,46))}</span><button type="button" title="Monter" aria-label="Monter ${attr(c.title)}" data-pres-item-move="up" data-pres-item="${attr(c.id)}" data-pres-id="${attr(slide.id)}" ${i?'':'disabled'}>↑</button><button type="button" title="Descendre" aria-label="Descendre ${attr(c.title)}" data-pres-item-move="down" data-pres-item="${attr(c.id)}" data-pres-id="${attr(slide.id)}" ${i<n-1?'':'disabled'}>↓</button><button type="button" title="Retirer de la slide" aria-label="Retirer ${attr(c.title)} de la slide" data-pres-item-remove="${attr(c.id)}" data-pres-id="${attr(slide.id)}">×</button></li>`).join('')}</ol>`:'<p class="obs-pres-muted">Aucun visuel sur cette slide.</p>';
    return `<div class="obs-pres-editor-card"><h3>Édition de la slide</h3>
      <div class="obs-pres-editor-group"><b>Visuels de la slide (${n})</b>${n>1?'<small class="obs-pres-muted">Glisse un visuel (ici ou sur la slide avec ⠿) ou utilise ↑ ↓ pour changer l’ordre.</small>':''}${items}
        <label>Disposition<select data-pres-field="layout" data-pres-id="${attr(slide.id)}">${PRES_LAYOUTS.map(([v,l])=>`<option value="${v}" ${String(slide.layout||'auto')===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="obs-pres-check"><input type="checkbox" data-pres-field="showItemTitles" data-pres-id="${attr(slide.id)}" ${(n>1?slide.showItemTitles!==false:!!slide.showItemTitles)?'checked':''}><span>Titre au-dessus de chaque visuel</span></label>
      </div>
      <label>Titre<input type="text" data-pres-field="title" data-pres-id="${attr(slide.id)}" value="${attr(slide.title||'')}"></label>
      <label>Sur-titre<input type="text" data-pres-field="kicker" data-pres-id="${attr(slide.id)}" value="${attr(slide.kicker||'')}"></label>
      <label>Légende / sous-titre<textarea data-pres-field="legend" data-pres-id="${attr(slide.id)}">${esc(slide.legend||'')}</textarea></label>
      <label>Périmètre / filtres<textarea data-pres-field="scope" data-pres-id="${attr(slide.id)}">${esc(slide.scope||'')}</textarea></label>
      <label>Note libre<textarea data-pres-field="notes" data-pres-id="${attr(slide.id)}">${esc(slide.notes||'')}</textarea></label>
      <label>Mention confidentialité<input type="text" data-pres-field="confidentialText" data-pres-id="${attr(slide.id)}" value="${attr(slide.confidentialText||'')}"></label>
      <label>Police<select data-pres-field="fontFamily" data-pres-id="${attr(slide.id)}">${fontChoices().map(f=>`<option value="${attr(f)}" ${slide.fontFamily===f?'selected':''}>${esc(f.split(',')[0])}</option>`).join('')}</select></label>
      <label>Taille du titre <input type="range" min="28" max="76" step="1" data-pres-field="titleSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.titleSize||50)}"><span>${fmt(slide.titleSize||50)} px</span></label>
      <label>Taille des textes <input type="range" min="14" max="34" step="1" data-pres-field="legendSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.legendSize||20)}"><span>${fmt(slide.legendSize||20)} px</span></label>
      <label>Taille du bas de page <input type="range" min="12" max="26" step="1" data-pres-field="footerSize" data-pres-id="${attr(slide.id)}" value="${attr(slide.footerSize||16)}"><span>${fmt(slide.footerSize||16)} px</span></label>
      <label>Taille des visuels <input type="range" min="50" max="100" step="1" data-pres-field="bodyScale" data-pres-id="${attr(slide.id)}" value="${attr(Math.min(100,slide.bodyScale||100))}"><span>${fmt(Math.min(100,slide.bodyScale||100))} %</span></label>
    </div>`;
  }
  function presentationCaptureBox(slide){
    const caps=state.presentationCaptures,checked=checkedCaptureIds().length,canAdd=slide&&slide.type!=='cover';
    const pageLabel=p=>(pageMeta[p]||[])[0]||p||'';
    const list=caps.length?caps.map(c=>{const used=captureUseCount(c.id);return `<li class="obs-pres-capture ${state.presentationChecked.has(c.id)?'is-checked':''}"><label><input type="checkbox" data-pres-capture-check="${attr(c.id)}" ${state.presentationChecked.has(c.id)?'checked':''}><span class="obs-pres-capture-thumb" aria-hidden="true"><span class="obs-pres-items" data-pres-scale="1" style="width:100%;height:100%;position:relative"><span class="obs-pres-item" style="left:0;top:0;width:100%;height:100%"><span class="obs-pres-item-body" style="height:100%"><span class="obs-pres-item-scaler" data-nat-w="${Math.max(120,Number(c.w)||1100)}" data-nat-h="${Math.max(60,Number(c.h)||520)}">${c.contentHtml||''}</span></span></span></span></span><span class="obs-pres-capture-text"><b>${esc(shorten(c.title,60))}</b><small>${esc([pageLabel(c.sourcePage),new Date(c.createdAt).toLocaleDateString('fr-FR')].filter(Boolean).join(' · '))}${used?` · sur ${used} slide${used>1?'s':''}`:''}</small></span></label><button type="button" class="obs-pres-capture-del" data-pres-capture-delete="${attr(c.id)}" title="Supprimer la capture" aria-label="Supprimer la capture ${attr(c.title)}">×</button></li>`;}).join(''):'<li class="obs-pres-captures-empty">La boîte est vide. Dans les autres onglets, clique sur ▣ en haut d’un graphique, d’un tableau ou des chiffres clés pour le capturer ici.</li>';
    return `<section class="obs-pres-captures" aria-label="Boîte de captures">
      <div class="obs-pres-side-head"><h3>Captures <small>${fmt(caps.length)}</small></h3><div class="obs-pres-side-actions">${caps.length?`<button type="button" class="obs-card-action" data-pres-capture-all="1">Tout cocher</button><button type="button" class="obs-card-action" data-pres-capture-none="1" ${checked?'':'disabled'}>Aucune</button><button type="button" class="obs-card-action danger" data-pres-captures-clear="1" title="Vider la boîte">Vider</button>`:''}</div></div>
      <ul class="obs-pres-capture-list" data-scroll-key="pres-captures">${list}</ul>
      <div class="obs-pres-capture-actions"><button type="button" class="obs-card-action obs-pres-primary" data-pres-new-slide="1" ${checked?'':'disabled'}>＋ Nouvelle slide${checked?` (${checked})`:''}</button>${canAdd?`<button type="button" class="obs-card-action" data-pres-add-to-slide="${attr(slide.id)}" ${checked?'':'disabled'}>Ajouter à cette slide</button>`:''}</div>
    </section>`;
  }
  function renderPresentation(){
    const slide=currentPresentationSlide();
    const right=`<div class="obs-presentation-head-actions"><button type="button" class="obs-card-action" data-pres-cover="1">Couverture</button><button type="button" class="obs-card-action obs-google-slides-btn" data-pres-google-slides="1">Google Slides ↗</button><button type="button" class="obs-card-action" data-pres-export-pptx="1">PPTX</button><button type="button" class="obs-card-action" data-pres-export-all="png">PNG 4K</button><button type="button" class="obs-card-action" data-pres-export-all="svg">SVG</button></div>`;
    const thumbs=state.presentationSlides.map((s,i)=>{const n=s.type==='cover'?0:slideCaptures(s).length;return `<button type="button" class="obs-pres-thumb ${s.id===slide?.id?'is-active':''}" data-pres-select="${attr(s.id)}"><span class="obs-pres-thumb-index">${i+1}</span><b>${esc(shorten(s.type==='cover'?'Couverture':(s.title||'Slide'),40))}</b><small>${esc(s.type==='cover'?shorten(s.subtitle||'',70):`${n} visuel${n>1?'s':''}${s.layout&&s.layout!=='auto'?` · ${(PRES_LAYOUTS.find(l=>l[0]===s.layout)||['',''])[1]}`:''}`)}</small></button>`;}).join('') || '<div class="obs-empty">Aucune slide pour le moment.</div>';
    const editor=presentationEditor(slide);
    const controls=slide?`<div class="obs-pres-slide-actions">${slide.type!=='cover'?`<button type="button" class="obs-card-action" data-pres-duplicate="${attr(slide.id)}">Dupliquer</button><button type="button" class="obs-card-action" data-pres-move="up" data-pres-id="${attr(slide.id)}">Monter</button><button type="button" class="obs-card-action" data-pres-move="down" data-pres-id="${attr(slide.id)}">Descendre</button>`:''}<button type="button" class="obs-card-action" data-pres-fullscreen="1">Plein écran</button><button type="button" class="obs-card-action" data-pres-export="png" data-pres-id="${attr(slide.id)}">PNG 4K</button><button type="button" class="obs-card-action" data-pres-export="svg" data-pres-id="${attr(slide.id)}">SVG</button><button type="button" class="obs-card-action danger" data-pres-delete="${attr(slide.id)}">Supprimer</button></div>`:`<div class="obs-pres-slide-actions"><button type="button" class="obs-card-action" data-pres-cover="1">Créer une couverture</button></div>`;
    return `${pageHead('presentation',right)}
      <div class="obs-pres-help">1. Dans les onglets, le bouton ▣ capture un graphique, un tableau ou les chiffres clés dans la boîte ci-dessous. 2. Coche les captures voulues puis « Nouvelle slide » : elles sont disposées automatiquement (taille des visuels et des textes adaptée). 3. Crée autant de slides que nécessaire, chacune avec sa sélection ; textes éditables directement sur la slide. Exports : Google Slides, PPTX, PNG 4K et SVG.</div>
      <div class="obs-presentation-layout">
        <aside class="obs-presentation-side">
          ${presentationCaptureBox(slide)}
          <div class="obs-pres-side-head"><h3>Slides</h3><div class="obs-pres-side-actions"><button type="button" class="obs-card-action" data-pres-cover="1">+ Couverture</button><button type="button" class="obs-card-action danger" data-pres-clear="1">Vider</button></div></div>
          <div class="obs-pres-thumbs" data-scroll-key="pres-slides">${thumbs}</div>
          ${editor}
        </aside>
        <section class="obs-presentation-main">
          ${controls}
          <div class="obs-pres-canvas-wrap"><div class="obs-pres-stage-fit" data-pres-stage-fit style="width:${Math.round(1280*(state.presPreviewScale||.7))}px;height:${Math.round(720*(state.presPreviewScale||.7))}px">${presentationSlideMarkup(slide)}</div></div>
        </section>
      </div>`;
  }
  function cssTextForExport(){
    let css='';
    for(const sheet of Array.from(document.styleSheets||[])){
      try{ for(const rule of Array.from(sheet.cssRules||[])) css += rule.cssText+'\n'; }catch{}
    }
    return css;
  }
  function dataUrlFromBlob(blob){
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=reject;reader.readAsDataURL(blob);});
  }
  async function assetDataUrl(url){
    const res=await fetch(new URL(url,location.href).href,{cache:'force-cache'}); if(!res.ok)throw new Error(`Asset indisponible : ${url}`); return dataUrlFromBlob(await res.blob());
  }
  // V6.14 : une image SVG (foreignObject) chargée par une URL blob: « contamine » le canvas dans Chrome :
  // toDataURL/toBlob échouaient, d'où des PPTX sans visuel, des PNG absents et un envoi Google Slides en erreur.
  // Le SVG est désormais chargé en data: URL et les images internes (logo…) y sont intégrées.
  const exportImageCache=new Map();
  async function inlineExportImages(clone){
    const imgs=[...clone.querySelectorAll('img')];
    await Promise.all(imgs.map(async img=>{
      const src=img.getAttribute('src');if(!src||/^data:/i.test(src))return;
      const abs=new URL(src,location.href).href;
      try{if(!exportImageCache.has(abs))exportImageCache.set(abs,assetDataUrl(abs));img.setAttribute('src',await exportImageCache.get(abs));}
      catch{exportImageCache.delete(abs);img.removeAttribute('src');}
    }));
  }
  let exportCssCache='';
  function exportCss(){return exportCssCache||(exportCssCache=cssTextForExport().replace(/@import[^;]+;/g,''));}
  async function svgMarkupForNode(node,width,height,outW=width,outH=height){
    const clone=node.cloneNode(true);
    clone.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
    clone.querySelectorAll('.obs-pres-item-grip').forEach(el=>el.remove()); // poignées de glisser-déposer : interface seulement
    clone.querySelectorAll('.is-drop-target,.is-dragging').forEach(el=>el.classList.remove('is-drop-target','is-dragging'));
    await inlineExportImages(clone);
    // L'aperçu réduit (transform) et sa position ne font pas partie du visuel exporté.
    clone.style.transform='none'; clone.style.left='0'; clone.style.top='0'; clone.style.position='relative';
    clone.style.width=`${width}px`; clone.style.height=`${height}px`; clone.style.maxWidth=`${width}px`;
    const xhtml=`<div xmlns="http://www.w3.org/1999/xhtml"><style><![CDATA[${exportCss().replace(/\]\]>/g,'] ]>')}]]></style>${new XMLSerializer().serializeToString(clone)}</div>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}" viewBox="0 0 ${width} ${height}"><foreignObject width="${width}" height="${height}">${xhtml}</foreignObject></svg>`;
  }
  const svgDataUrl=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  function loadImage(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Rendu du visuel impossible.'));im.src=url;});}
  async function canvasFromNode(node,width,height,outW=width,outH=height){
    const img=await loadImage(svgDataUrl(await svgMarkupForNode(node,width,height,outW,outH))); // rendu vectoriel directement à la taille de sortie
    const canvas=document.createElement('canvas');canvas.width=outW;canvas.height=outH;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,outW,outH);ctx.drawImage(img,0,0,outW,outH);return canvas;
  }
  async function pngDataUrlFromNode(node,width=1920,height=1080,outW=width,outH=height){
    return (await canvasFromNode(node,width,height,outW,outH)).toDataURL('image/png');
  }
  // PPTX : la zone des visuels (disposition comprise) est rendue en image haute définition.
  async function bodyPngForSlide(slide){
    if(!slide||slide.type==='cover'||!slideCaptures(slide).length)return '';
    const host=document.createElement('div');
    host.className='obs-pres-export-host';
    host.style.cssText=`position:fixed;left:-20000px;top:0;width:${PRES_AREA.width}px;height:${PRES_AREA.height}px;overflow:hidden;background:#fff;z-index:-9999;font-family:${slide.fontFamily||'Arial, sans-serif'}`;
    host.innerHTML=presentationItemsMarkup(slide,false);
    document.body.appendChild(host);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    fitPresentationItems(host);
    try{return await pngDataUrlFromNode(host.querySelector('.obs-pres-items'),PRES_AREA.width,PRES_AREA.height,PRES_AREA.width*2,PRES_AREA.height*2);}finally{host.remove();}
  }
  function downloadBlob(blob,name){const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  async function exportStageNode(node,filename,format='png'){
    if(!node)return;
    try{
      // La slide est mise en page à sa taille réelle (1280×720) puis agrandie ×3 : rendu 4K identique à l'aperçu.
      if(format==='svg'){downloadBlob(new Blob([await svgMarkupForNode(node,1280,720,3840,2160)],{type:'image/svg+xml;charset=utf-8'}),`${filename}.svg`);return;}
      const canvas=await canvasFromNode(node,1280,720,3840,2160);
      const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
      if(!blob)throw new Error('Image PNG vide.');
      downloadBlob(blob,`${filename}.png`);
    }catch(err){console.error('Export slide',err);alert('Export impossible : '+(err?.message||err));}
  }
  function exportPresentationSlide(id,format='png'){
    const slide=state.presentationSlides.find(s=>s.id===id);if(!slide)return;
    const node=document.getElementById('obsPresentationStage');
    return exportStageNode(node,`Observatoire_Prestaterre_${slide.type==='cover'?'couverture':String(slide.title||'slide').replace(/[^a-z0-9_-]+/gi,'_').slice(0,60)}`,format);
  }
  function exportAllPresentationSlides(format='png'){
    if(!state.presentationSlides.length)return;
    const currentId=state.presentationActiveId,ids=state.presentationSlides.map(s=>s.id);let i=0;
    const next=()=>{if(i>=ids.length){state.presentationActiveId=currentId;savePresentationState();renderPage();return;}state.presentationActiveId=ids[i];savePresentationState();renderPage();requestAnimationFrame(()=>requestAnimationFrame(async()=>{await exportPresentationSlide(ids[i],format);i+=1;setTimeout(next,350);}));};next();
  }
  // V6.32 : export Google Slides entièrement modifiable, avec le moteur d'export d'Obslide (obslide-pptx.js).
  // Chaque slide est mise en page à sa taille réelle (1280×720) puis convertie en objets PowerPoint natifs à
  // partir des positions mesurées par le navigateur : zones de texte modifiables (mêmes coupures de lignes),
  // formes et dégradés natifs, images d'origine, graphiques SVG vectoriels avec leurs textes modifiables.
  // Le fichier est ensuite converti en présentation Google Slides par le script Apps Script OPERATIONS.
  async function buildEditablePptx(onProgress){
    const engine=window.ObslidePptx;
    if(!engine)throw new Error('Module d’export modifiable absent (obslide-pptx.js). Recharge la page.');
    const title=`Observatoire Prestaterre – ${new Date().toLocaleDateString('fr-FR')}`;
    const pptx=engine.createPresentation({title,subject:'Export Observatoire Prestaterre modifiable (Google Slides / PowerPoint)'});
    for(let i=0;i<state.presentationSlides.length;i++){
      const model=state.presentationSlides[i];
      const wrap=document.createElement('div');wrap.className='obs-google-slide-snapshot';wrap.style.cssText='position:fixed;left:-20000px;top:0;width:1280px;height:720px;overflow:hidden;background:#fff;z-index:-99999;';wrap.innerHTML=presentationSlideMarkup(model);document.body.appendChild(wrap);
      try{
        const node=wrap.querySelector('#obsPresentationStage');
        node.removeAttribute('id'); // l'aperçu à l'écran garde seul cet identifiant
        node.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
        fitPresentationItems(wrap);
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        await engine.addSlideFromElement(pptx,node,{ignoreSelector:'.obs-pres-item-grip'});
      }finally{wrap.remove();}
      onProgress?.(i+1,state.presentationSlides.length);
    }
    return {title,blob:await engine.finalize(pptx)};
  }
  function presentationFileName(ext){return `Observatoire_Prestaterre_modifiable_${new Date().toISOString().slice(0,10)}.${ext}`;}

  async function exportPresentationGoogleSlides(){
    if(!state.presentationSlides.length)return;
    if(typeof engine.createGoogleSlides!=='function'){alert('Le pont Google Slides n’est pas disponible dans cette version.');return;}
    // V6.14 : la fenêtre du pont Google est ouverte immédiatement, pendant le clic. Auparavant elle était ouverte
    // après la préparation des images (asynchrone) et le navigateur la bloquait comme pop-up.
    let prepared=null;
    try{prepared=engine.prepareGoogleSlides?.();}catch(err){alert('Google Slides impossible : '+(err?.message||err));return;}
    const setLabel=t=>{const b=pageEl.querySelector('[data-pres-google-slides]');if(b){b.disabled=true;b.textContent=t;}};
    setLabel('Google Slides… préparation');
    let built=null;
    try{
      built=await buildEditablePptx((done,total)=>setLabel(`Google Slides… ${done}/${total}`));
      setLabel('Google Slides… envoi');
      const pptxBase64=(await dataUrlFromBlob(built.blob)).replace(/^data:[^,]*,/,'');
      const result=await engine.createGoogleSlides({title:built.title,createdAt:new Date().toISOString(),format:'pptx-editable-v1',slides:state.presentationSlides.length,pptxBase64},prepared,'importSlides');
      if(!result?.ok||!result.url){
        // Script Apps Script antérieur à la V6.32 (pas de conversion PPTX) : le fichier modifiable est téléchargé.
        if(result?.ok&&!result.url){engine.cancelGoogleSlides?.();downloadBlob(built.blob,presentationFileName('pptx'));alert('Le script Apps Script OPERATIONS n’est pas encore à jour (V6.32) : la présentation modifiable a été téléchargée en PPTX.\n\nPour l’ouvrir dans Google Slides : Google Drive → Nouveau → Importer le fichier, puis « Ouvrir avec Google Slides ». Une fois le script redéployé, le bouton créera directement la présentation.');return;}
        throw new Error(result?.error||'Création Google Slides impossible.');
      }
      const shown=engine.showGoogleSlidesResult?.(result.url);
      if(!shown){const w=window.open(result.url,'_blank','noopener');if(!w)prompt('Présentation créée. Copie ce lien pour l’ouvrir :',result.url);}
      const toast=document.getElementById('toast');if(toast){toast.textContent='Présentation Google Slides créée : textes, formes et graphiques modifiables.';toast.classList.add('is-visible');setTimeout(()=>toast.classList.remove('is-visible'),3200);}
    }catch(err){
      engine.cancelGoogleSlides?.();
      console.error(err);
      if(built?.blob){downloadBlob(built.blob,presentationFileName('pptx'));alert('Google Slides impossible : '+(err?.message||err)+'\n\nLa présentation modifiable a été téléchargée en PPTX : importe-la dans Google Drive puis ouvre-la avec Google Slides.');}
      else alert('Google Slides impossible : '+(err?.message||err));
    }finally{const b=pageEl.querySelector('[data-pres-google-slides]');if(b){b.disabled=false;b.textContent='Google Slides ↗';}}
  }
  function pptxFontName(cssFont){return String(cssFont||'Arial').split(',')[0].replace(/["']/g,'').trim()||'Arial';}
  async function exportPresentationPptx(){
    if(!state.presentationSlides.length)return;
    if(typeof window.PptxGenJS!=='function'){alert('Le module PPTX est indisponible. Recharge la page puis réessaie.');return;}
    const Pptx=window.PptxGenJS,pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.author='Prestaterre Certifications';pptx.subject='Observatoire Prestaterre';pptx.title='Observatoire Prestaterre – Présentation';pptx.company='Prestaterre Certifications';pptx.lang='fr-FR';pptx.theme={headFontFace:'Arial',bodyFontFace:'Arial',lang:'fr-FR'};
    let logoData='',coverData='';
    try{[logoData,coverData]=await Promise.all([assetDataUrl('assets/prestaterre_logo_green.png'),assetDataUrl('assets/cover_template_base.png')]);}catch{}
    for(let i=0;i<state.presentationSlides.length;i++){
      const model=state.presentationSlides[i],s=pptx.addSlide();s.background={color:'FFFFFF'};
      const font=pptxFontName(model.fontFamily);
      if(model.type==='cover'){
        if(coverData)s.addImage({data:coverData,x:0,y:0,w:13.333,h:7.5});
        // V6.61 — tailles sans plafond ; le sous-titre et la date descendent quand le titre grandit.
        const cT=Math.max(28,(Number(model.titleSize)||64)*.58),cS=Math.max(15,(Number(model.subtitleSize)||28)*.72),cD=Math.max(14,(Number(model.dateSize)||26)*.72);
        const cTh=Math.max(.78,cT/72*1.2),cSy=3.55+cTh+.09,cSh=Math.max(.55,cS/72*1.35);
        s.addText(String(model.title||''),{x:.72,y:3.55,w:8.8,h:cTh,fontFace:font,fontSize:cT,bold:true,color:'06402B',margin:0,breakLine:false,fit:'shrink'});
        s.addText(String(model.subtitle||''),{x:.75,y:cSy,w:8.8,h:cSh,fontFace:font,fontSize:cS,color:'315D50',margin:0,fit:'shrink'});
        s.addText(String(model.dateText||''),{x:9.2,y:cSy+.1,w:3.35,h:Math.max(.45,cD/72*1.3),fontFace:font,fontSize:cD,bold:true,color:'111111',align:'right',margin:0,fit:'shrink'});
        s.addText(String(model.footerText||''),{x:.42,y:7.08,w:3.4,h:.22,fontFace:font,fontSize:8.5,color:'111111',margin:0,fit:'shrink'});
        s.addText(String(model.confidentialText||''),{x:10.35,y:7.05,w:1.7,h:.22,fontFace:font,fontSize:8.5,color:'A30000',align:'right',margin:0,fit:'shrink'});
      }else{
        if(logoData)s.addImage({data:logoData,x:.46,y:.13,w:1.06,h:.42});
        s.addShape(pptx.ShapeType.rect,{x:1.74,y:.30,w:.045,h:.78,line:{color:'06402B',transparency:100},fill:{color:'06402B'}});
        // V6.61 — comme à l'écran : tailles sans plafond, la légende et le visuel descendent quand le titre grandit.
        const pT=Math.max(22,(Number(model.titleSize)||50)*.62),pL=Math.max(10,(Number(model.legendSize)||20)*.7),pF=Math.max(8.5,(Number(model.footerSize)||16)*.65);
        const tH=Math.max(.55,pT/72*1.15),lY=.42+tH+.05,lH=Math.max(.34,pL/72*1.3),bodyY=Math.max(1.50,lY+lH+.14);
        const fH=Math.max(.48,pF/72*1.45*2),scopeY=7.08-fH,lineY=scopeY-.12;
        s.addText(String(model.kicker||''),{x:1.92,y:.18,w:7.9,h:.22,fontFace:font,fontSize:Math.max(9,pL*.65),color:'648075',bold:true,charSpacing:1.6,margin:0,fit:'shrink'});
        s.addText(String(model.title||''),{x:1.92,y:.42,w:8.7,h:tH,fontFace:font,fontSize:pT,bold:true,color:'102D25',margin:0,fit:'shrink'});
        s.addText(String(model.legend||''),{x:1.92,y:lY,w:8.7,h:lH,fontFace:font,fontSize:pL,color:'315D50',margin:0,fit:'shrink'});
        s.addText(String(model.confidentialText||''),{x:11.2,y:.18,w:1.45,h:.28,fontFace:font,fontSize:Math.max(8.5,pL*.6),bold:true,color:'FFFFFF',align:'center',valign:'mid',margin:0,fill:{color:'06402B'},fit:'shrink'});
        let body='';try{body=await bodyPngForSlide(model);}catch{}
        const bH=Math.min(+(12.40*PRES_AREA.height/PRES_AREA.width).toFixed(3),lineY-.06-bodyY),bW=+(bH*PRES_AREA.width/PRES_AREA.height).toFixed(3);
        if(body)s.addImage({data:body,x:+(.46+(12.40-bW)/2).toFixed(3),y:bodyY,w:bW,h:bH,transparency:0});
        else s.addText('Visuel indisponible lors de l’export – conserve la slide de l’Observatoire Prestaterre pour réexporter.',{x:1.0,y:3.2,w:11.3,h:.5,fontFace:font,fontSize:16,color:'728279',align:'center',margin:0});
        s.addShape(pptx.ShapeType.line,{x:.46,y:lineY,w:12.4,h:0,line:{color:'C9D8D1',width:1}});
        s.addText(String(model.scope||''),{x:.46,y:scopeY,w:8.4,h:fH,fontFace:font,fontSize:pF,color:'38544A',margin:0,fit:'shrink'});
        s.addText(String(model.notes||''),{x:9.0,y:scopeY,w:3.15,h:fH,fontFace:font,fontSize:pF,color:'38544A',align:'right',margin:0,fit:'shrink'});
        s.addText(String(i+1),{x:12.33,y:7.05,w:.45,h:.18,fontFace:font,fontSize:Math.max(8,pF*.7),color:'7A8882',align:'right',margin:0});
      }
    }
    const fn=`Observatoire_Prestaterre_Presentation_${new Date().toISOString().slice(0,10)}.pptx`;
    await pptx.writeFile({fileName:fn});
  }
  function decoratePresentationButtons(){
    if(state.page==='presentation' || SHARE) return;
    pageEl.querySelectorAll('.obs-card').forEach(card=>{
      const head=card.querySelector('.obs-card-head');
      if(!head || head.querySelector('.obs-pres-head-tools')) return;
      const wrap=document.createElement('div');
      wrap.className='obs-pres-head-tools';
      wrap.innerHTML='<button type="button" class="obs-card-action obs-pres-add-btn obs-pres-icon-btn" data-add-presentation="1" title="Capturer pour la présentation" aria-label="Capturer pour la présentation">▣</button>';
      const mapActions=head.querySelector('.obs-map-head-actions');if(mapActions)mapActions.appendChild(wrap);else head.appendChild(wrap);
    });
  }

  function decorateAuditButtons(){
    if(state.page==='presentation') return;
    pageEl.querySelectorAll('.obs-card').forEach(card=>{
      const head=card.querySelector('.obs-card-head');
      if(!head || head.querySelector('[data-audit-card]')) return;
      const btn=document.createElement('button');btn.type='button';btn.className='obs-card-action obs-audit-btn';btn.dataset.auditCard='1';btn.title='Source, calcul et population';btn.setAttribute('aria-label','Source, calcul et population');btn.textContent='ⓘ';
      const tools=head.querySelector('.obs-card-head-tools')||head.querySelector('.obs-map-head-actions');if(tools)tools.appendChild(btn);else head.appendChild(btn);
    });
    pageEl.querySelectorAll('.obs-kpi').forEach(k=>{if(!k.dataset.auditLabel)k.dataset.auditLabel=k.querySelector('span')?.textContent?.trim()||'Indicateur';k.title=(k.title?k.title+' · ':'')+'Cliquer pour voir la source et la couverture';k.classList.add('obs-auditable');});
  }
  function inferredDictionaryMetric(label){
    if(!core?.dictionary)return '';
    const n=norm(label);const exact=core.dictionary.find(d=>norm(d.label)===n);if(exact)return exact.key;
    const fuzzy=core.dictionary.find(d=>n.includes(norm(d.label))||norm(d.label).includes(n));return fuzzy?.key||'';
  }
  function auditHtml(title,metric=''){
    if(state.page==='requirements'){const info=window.NEWOSB_REQUIREMENTS?.auditInfo?.()||{};return `<div class="obs-audit-content"><div class="obs-audit-kpis"><div><span>Évaluations filtrées</span><b>${fmt(info.evaluations||0)}</b></div><div><span>Occurrences distinctes</span><b>${fmt(info.occurrences||0)}</b></div><div><span>Lignes filtrées</span><b>${fmt(info.filteredRows||0)}</b></div><div><span>Lignes chargées</span><b>${fmt(info.rows||0)}</b></div></div><div class="obs-audit-section"><h4>Source dédiée Exigences</h4><p>Google Sheet · onglet <b>RAPPORT</b> via Code_Exigences.gs.</p><p>${info.loadedAt?`Dernière actualisation : ${esc(new Date(info.loadedAt).toLocaleString('fr-FR'))}`:'Date d’actualisation non disponible.'}</p><p>Les filtres Exigences sont indépendants des filtres OPERATIONS. Les occurrences sont dédupliquées par couple évaluation + exigence.</p></div><div class="obs-audit-section"><h4>Calcul du visuel</h4><p>Le visuel « ${esc(title)} » est recalculé à partir de la population RAPPORT filtrée dans l’onglet Exigences.</p></div></div>`;}
    const technicalPage=['solutions','energy','carbon','crossdata'].includes(state.page); const ops=technicalPage?filteredTechnicalOperations():filteredOperations(), all=technicalPage?sourceTechnicalOperations():sourceOperations(), excluded=excludedOperations();
    const key=metric||inferredDictionaryMetric(title), d=key?core?.dictByKey?.[key]:null, cov=key&&core?.coverage?core.coverage(ops,key):null;
    const selectedCodes=new Set(ops.map(o=>String(o.code))); const missingOps=key?ops.filter(o=>String(rawValue(o,key)??'').trim()===''):[];
    return `<div class="obs-audit-content"><div class="obs-audit-kpis"><div><span>${technicalPage?'Opérations techniques':'Projets actifs'}</span><b>${fmt(ops.length)}</b></div><div><span>Hors statistiques</span><b>${fmt(excluded.length)}</b></div>${cov?`<div><span>Valeurs disponibles</span><b>${fmt(cov.available)} / ${fmt(cov.population)}</b></div><div><span>Couverture</span><b>${fmt(cov.rate,1)} %</b></div>`:''}</div><div class="obs-audit-section"><h4>Périmètre</h4><p>${esc(activeFilterScopeText())}</p><p>${fmt(all.length)} ${technicalPage?'opérations techniques':'projets'} chargés · ${fmt(excluded.length)} perdues/abandonnées/annulées exclues des statistiques actives.</p><p>Source : ${esc(runtime().connected?(runtime().mode||'connectée'):'démonstration')} · ${runtime().lastLoadedAt?`dernière actualisation ${esc(new Date(runtime().lastLoadedAt).toLocaleString('fr-FR'))}`:'date d’actualisation non disponible'}</p></div>${d?`<div class="obs-audit-section"><h4>${esc(d.label)}</h4><dl><dt>Définition</dt><dd>${esc(d.definition)}</dd><dt>Source</dt><dd>${esc(d.source)}</dd><dt>Nature</dt><dd>${esc(d.type)}</dd><dt>Unité</dt><dd>${esc(d.unit||'—')}</dd><dt>Méthode</dt><dd>${esc(d.method)}</dd></dl></div>`:`<div class="obs-audit-section"><h4>Calcul / agrégation</h4><p>Ce visuel est calculé à partir de la population filtrée de l’Observatoire Prestaterre. Les projets identifiés comme perdus, abandonnés ou annulés via <b>Statut</b> sont exclus avant agrégation.</p></div>`}${missingOps.length?`<div class="obs-audit-section"><h4>Données manquantes</h4><p>${fmt(missingOps.length)} opération${missingOps.length>1?'s':''} de la sélection sans valeur pour cet indicateur.</p></div>`:''}</div>`;
  }
  // V6.60 — encart « Marge au seuil » : choix des jauges affichées, en tête de la fenêtre ⓘ.
  function marginToggleHtml(card){
    const id=card?.dataset?.marginCard; if(!id) return '';
    let all=[];try{all=JSON.parse(card.dataset.marginAll||'[]');}catch{}
    const hidden=new Set(state.marginHidden[id]||[]);
    return `<fieldset class="obs-margin-toggles" data-margin-toggles="${attr(id)}"><legend>Jauges affichées dans cet encart</legend>${all.map(([k,l])=>`<label><input type="checkbox" data-margin-toggle="${attr(k)}"${hidden.has(k)?'':' checked'}> ${esc(l)}</label>`).join('')}<small>Préférence gardée dans ce navigateur.</small></fieldset>`;
  }
  function openAudit(title,metric='',card=null){
    let modal=document.getElementById('obsAuditModal');if(!modal){modal=document.createElement('div');modal.id='obsAuditModal';modal.className='obs-audit-modal';modal.innerHTML='<div class="obs-audit-backdrop" data-audit-close="1"></div><section class="obs-audit-panel"><header><div><span>TRAÇABILITÉ</span><h3 id="obsAuditTitle"></h3></div><button type="button" data-audit-close="1">×</button></header><div id="obsAuditBody"></div></section>';document.body.appendChild(modal);modal.addEventListener('click',e=>{if(e.target.closest('[data-audit-close]'))modal.classList.remove('is-open');});}
    modal.querySelector('#obsAuditTitle').textContent=title||'Source et calcul';modal.querySelector('#obsAuditBody').innerHTML=marginToggleHtml(card)+auditHtml(title,metric);
    modal.querySelectorAll('[data-margin-toggle]').forEach(cb=>cb.onchange=()=>{ const box=cb.closest('[data-margin-toggles]'), id=box.dataset.marginToggles;
      state.marginHidden[id]=[...box.querySelectorAll('[data-margin-toggle]')].filter(x=>!x.checked).map(x=>x.dataset.marginToggle);
      try{localStorage.setItem('newosb.marginHidden.v1',JSON.stringify(state.marginHidden));}catch{}
      renderPage(); });modal.classList.add('is-open');
  }

  function runtime(){ return engine.getRuntime(); }
  function privacy(){ return window.NEWOSB_PRIVACY; }
  function sourceOperations(){ const ops=runtime().connected ? engine.getOperations() : engine.getDemoOperations(); return privacy()?.anonymizeOperations?.(ops)||ops; }
  function sourceTechnicalOperations(){ const ops=runtime().connected ? (engine.getTechnicalOperations?.()||engine.getOperations()) : (engine.getDemoTechnicalOperations?.()||engine.getDemoOperations()); return privacy()?.anonymizeOperations?.(ops)||ops; }
  function operationAffairStage(op){
    if(core?.affairStage) return core.affairStage(op);
    if(String(op?.affairStage||'').trim()) return String(op.affairStage).trim();
    return '';
  }
  function isLostAbandonedOperation(op){
    if(core?.isExcludedOperation) return core.isExcludedOperation(op);
    return Boolean(op?.analysisExcluded);
  }
  function excludedOperations(){ return sourceOperations().filter(isLostAbandonedOperation); }
  function baseOperations(){ return sourceOperations().filter(o=>!isLostAbandonedOperation(o)); }
  function baseTechnicalOperations(){ const excludedCodes=new Set(excludedOperations().map(o=>String(o.code))); return sourceTechnicalOperations().filter(o=>!excludedCodes.has(String(o.projectCode||String(o.code).split('::')[0]))&&!isLostAbandonedOperation(o)); }
  function regionName(code){ return engine.regionForDepartment(code) || 'Non localisé'; }
  function operationRegion(op){
    const direct=String(op?.region||'').trim();
    return direct||regionName(op?.department);
  }
  function departmentName(code){ return engine.departmentName(code) || code || 'Non localisé'; }

  function matchesTag(value, wanted){
    if (!wanted) return true;
    return norm(value).includes(norm(wanted));
  }

  function rawValue(op,key){
    if(core?.rawValue) return core.rawValue(op,key);
    if(op && Object.prototype.hasOwnProperty.call(op,key) && String(op[key]??'').trim()!=='') return op[key];
    return '';
  }
  function rawNumber(op,key){
    if(core?.rawNumber) return core.rawNumber(op,key);
    const n=Number(rawValue(op,key));return Number.isFinite(n)?n:null;
  }
  function dpeLetter(op,key){ return String(rawValue(op,key)||'').toUpperCase().match(/[A-G]/)?.[0] || ''; }
  function operationHasTag(op,kind,label){
    if(engine.operationHasTag) return engine.operationHasTag(op,kind,label);
    return matchesTag(kind==='mention'?op.mentions:op.performance,label);
  }

  function technicalChildrenForProject(op){
    if(!op||!Array.isArray(op.rawRows)||op.rawRows.length<=1)return [];
    const code=String(op.code||'');
    return sourceTechnicalOperations().filter(x=>String(x.projectCode||'')===code);
  }
  function isTechnicalCrossKey(key){
    return ['structure','roofStructure','wallStructure','floorStructure','wallInsulation','roofInsulation','floorInsulation','windowMaterial','windowGlazing','windowShading','ventilation','cooling','heatingBefore','heatingAfter','heatingModeAfter','ecsBefore','ecsAfter','dpeEnergyBefore','dpeEnergyAfter','dpeGesBefore','dpeGesAfter'].includes(key)||key.startsWith('range:')||key.startsWith('threshold:')||key.startsWith('dpeGain:')||key.startsWith('transition:');
  }

  function chronologyStatus(op){
    const stage=norm(operationAffairStage(op)||''), raw=norm(op?.rawStatus||''), combined=`${stage} ${raw}`.trim();
    if(isLostAbandonedOperation(op)||op?.status==='cancelled'||/(^| )(perdu|perdue|perte|abandon|abandonne|abandonnee|annul|annule|annulee)( |$)/.test(combined)){
      if(/annul/.test(combined)) return 'cancelledAffair';
      if(/abandon/.test(combined)) return 'abandonedAffair';
      if(/perdu|perte/.test(combined)) return 'lostAffair';
      return 'cancelledAffair';
    }
    return op?.status||'notStarted';
  }

  function matchesCross(op,f){
    const value=f.value;
    if(Array.isArray(op?.rawRows)&&op.rawRows.length>1&&isTechnicalCrossKey(f.key)){
      const children=technicalChildrenForProject(op); if(children.length)return children.some(child=>matchesCross(child,f));
    }
    if(f.key==='region') return norm(operationRegion(op))===norm(value);
    if(f.key==='department') return String(op.department)===String(value);
    if(f.key==='city') return norm(op.city||'Non précisé')===norm(value);
    if(f.key==='commune') return core.cityKey(op)===String(value);
    if(f.key==='intercommunality') return norm(op.intercommunality||'Non précisé')===norm(value);
    if(f.key==='moa') return norm(op.moa)===norm(value);
    if(f.key==='moaType') return norm(op.moaType||'Non précisé')===norm(value);
    if(f.key==='status') return op.status===value;
    if(f.key==='rawStatus') return norm(op.rawStatus||STATUS_LABELS[op.status])===norm(value);
    if(f.key==='sold') return Boolean(op.sold)===String(value)==='true';
    if(f.key==='referential') return norm(op.referential)===norm(value);
    if(f.key==='nature') return norm(op.nature)===norm(value);
    if(f.key==='year') return String(op.year)===String(value);
    if(f.key==='socialZone') return norm(op.socialZone||'Non précisé')===norm(value);
    if(f.key==='mention') return operationHasTag(op,'mention',value);
    if(f.key==='performance') return operationHasTag(op,'performance',value);
    if(f.key==='mentionPerformance'){
      const [m,p]=String(value).split('\u0001');
      return operationHasTag(op,'mention',m) && operationHasTag(op,'performance',p);
    }
    if(f.key==='statusYear'){
      const [year,status]=String(value).split('\u0001');
      return String(op.createdYear)===String(year) && chronologyStatus(op)===status;
    }
    if(f.key.startsWith('transition:')){
      const [,beforeKey,afterKey]=f.key.split(':');
      const [before,after]=String(value).split('\u0001');
      return norm(transitionValue(op,beforeKey))===norm(before) && norm(transitionValue(op,afterKey))===norm(after);
    }
    if(f.key.startsWith('range:')){
      const metric=f.key.slice(6), [loRaw,hiRaw]=String(value).split('\u0001');
      const n=rawNumber(op,metric), lo=Number(loRaw), hi=Number(hiRaw);
      return n!==null && n>=lo && n<=hi;
    }
    if(f.key.startsWith('threshold:')){
      const metric=f.key.slice(10), maxKey=metric==='icEnergy'?'icEnergyMax':'icConstructionMax';
      const v=rawNumber(op,metric), max=rawNumber(op,maxKey);
      if(v===null||max===null||max===0) return false;
      return value==='under' ? v<=max : v>max;
    }
    if(f.key.startsWith('dpeGain:')){
      const type=f.key.slice(8), beforeKey=type==='energy'?'dpeEnergyBefore':'dpeGesBefore', afterKey=type==='energy'?'dpeEnergyAfter':'dpeGesAfter';
      const b='ABCDEFG'.indexOf(dpeLetter(op,beforeKey))+1, a='ABCDEFG'.indexOf(dpeLetter(op,afterKey))+1;
      if(!b||!a) return false;
      const gain=b-a;
      if(value==='2plus') return gain>=2;
      if(value==='1') return gain===1;
      if(value==='stable') return gain===0;
      if(value==='worse') return gain<0;
      if(value==='0') return gain===0;
      if(value==='2') return gain===2;
      if(value==='3') return gain===3;
      if(value==='4plus') return gain>=4;
      return false;
    }
    if(f.key.startsWith('norm:')) return norm(normalizedValue(op,f.key.slice(5)))===norm(value);
    if(['structure','roofStructure','wallStructure','floorStructure','wallInsulation','roofInsulation','floorInsulation','windowMaterial','windowGlazing','windowShading','ventilation','cooling','heatingBefore','heatingAfter','heatingModeAfter','ecsBefore','ecsAfter'].includes(f.key)){
      return norm(op[f.key]||'Non précisé')===norm(value);
    }
    if(['dpeEnergyBefore','dpeEnergyAfter','dpeGesBefore','dpeGesAfter'].includes(f.key)) return dpeLetter(op,f.key)===String(value).toUpperCase();
    return true;
  }

  function transitionValue(op,key){
    if(['dpeEnergyBefore','dpeEnergyAfter','dpeGesBefore','dpeGesAfter'].includes(key)) return dpeLetter(op,key)||'Non précisé';
    return String(op?.[key]||'Non précisé').trim()||'Non précisé';
  }

  function normalizedTokens(value){
    return norm(value||'').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
  }
  function normalizeInsulationFamily(value){
    const s=normalizedTokens(value);
    if(!s||s==='non precise'||s==='non renseigne') return 'Non renseigné';
    if(/sans isol|non isol|aucun isol|absence d.isol/.test(s)) return 'Sans isolant';
    const families=[];
    const add=v=>{if(!families.includes(v))families.push(v);};
    if(/laines? de verre|laines? de roche|laines? miner|isover|isoconfort|isofacade|gr ?32|gr32|jetrock|rockwool|ecorock|rockfeu|fibrexpan|promaspray|flocage fibre/.test(s)) add('Laines minérales');
    if(/pse|eps|xps|polysty|knauf therm|sto top|doublissimo/.test(s)) add('Polystyrène');
    if(/polyure|\bpur\b|\bpir\b|efigreen/.test(s)) add('Polyuréthane / PIR');
    if(/fibre de bois|laine de bois|panneau bois/.test(s)) add('Fibre de bois');
    if(/ouate|cellulose/.test(s)) add('Ouate de cellulose');
    if(/chanvre|\blin\b|coton|textile|biosource|bio-source/.test(s)) add('Biosourcés');
    if(/verre cellulaire|foamglas/.test(s)) add('Verre cellulaire');
    if(/isolant mince|multicouche/.test(s)) add('Isolant mince');
    if(families.length>1) return 'Mixte';
    if(families.length===1) return families[0];
    // V6.55 : flocage / projection sans matériau cité ; isolant cité sans matériau → « Isolant non précisé » (jamais deviné).
    if(/flocage|projection|projete/.test(s)) return 'Flocage / projection';
    if(/non precis|non specifi|non connu|isolant thermique|isolation thermique|^isolants?\b|^isolation\b|doublage|complexe isolant/.test(s)) return 'Isolant non précisé';
    return 'Autre isolant';
  }
  function normalizeStructureFamily(value){
    const s=normalizedTokens(value);
    if(!s||s==='non precise'||s==='non renseigne') return 'Non renseigné';
    const families=[]; const add=v=>{if(!families.includes(v))families.push(v);};
    if(/ossature bois|clt|bois massif/.test(s)) add('Bois / ossature bois');
    else if(/plancher bois|solive bois|charpente bois|\bbois\b/.test(s)) add('Bois / ossature bois');
    if(/parpaing|bloc beton|bloc de beton|agglo/.test(s)) add('Parpaing / bloc béton');
    else if(/beton|dalle|voile/.test(s)) add('Béton');
    if(/brique/.test(s)) add('Brique');
    if(/pierre|pise|terre crue|meuliere|moellon|bauge/.test(s)) add('Pierre / terre');
    if(/acier|metal|metallique/.test(s)) add('Métal');
    if(families.length>1) return 'Mixte';
    // V6.55 : toitures décrites par leur forme (combles, rampants) sans matériau.
    if(!families.length&&/comble|rampant/.test(s)) return 'Combles / rampants';
    return families[0]||'Autre structure';
  }
  function normalizeFloorFamily(value){
    const s=normalizedTokens(value);
    if(!s||s==='non precise'||s==='non renseigne') return 'Non renseigné';
    const out=[]; const add=v=>{if(!out.includes(v))out.push(v);};
    if(/terre.?plein/.test(s)) add('Terre-plein');
    if(/vide sanitaire/.test(s)) add('Vide sanitaire');
    if(/sous.?sol|parking|cave/.test(s)) add('Sous-sol / cave / parking');
    if(/local non chauffe|hall|circulation/.test(s)) add('Local non chauffé');
    if(/bois|solive/.test(s)) add('Plancher bois');
    if(/beton|dalle|hourdis/.test(s)) add('Dalle / plancher béton');
    if(out.length>1) return 'Mixte';
    return out[0]||'Autre plancher';
  }
  function normalizeEnergyVectorFamily(value){
    const s=normalizedTokens(value);
    if(!s) return 'Non renseigné';
    if(/rcu|reseau de chaleur|chauffage urbain|cpcu/.test(s)) return 'RCU';
    if(/pac|pompe a chaleur|thermodynam/.test(s)) return 'PAC';
    if(/gaz/.test(s)) return 'Gaz';
    if(/electri|effet joule|radiateur elect|ballon elect/.test(s)) return 'Électricité';
    if(/bois|biomasse|granule|pellet/.test(s)) return 'Bois / biomasse';
    if(/fioul|fuel/.test(s)) return 'Fioul';
    if(/solaire/.test(s)) return 'Solaire';
    if(/hybride/.test(s)) return 'Hybride';
    if(/aucun|sans/.test(s)) return 'Aucun';
    return 'Autre';
  }
  function normalizeHeatingFamily(op){
    const s=normalizedTokens(`${op.heatingModeAfter||''} ${op.heatingAfter||''}`);
    if(!s) return 'Non renseigné';
    if(/rcu|reseau de chaleur|chauffage urbain|cpcu/.test(s)) return 'Réseau de chaleur';
    if(/pac air.?air|air\/air/.test(s)) return 'PAC air / air';
    if(/pac air.?eau|air\/eau/.test(s)) return 'PAC air / eau';
    if(/pac eau.?eau|eau\/eau/.test(s)) return 'PAC eau / eau';
    if(/geotherm/.test(s)) return 'PAC géothermique';
    if(/chaudiere.*gaz|gaz.*chaudiere|condensation|chaufferie.*gaz|gaz.*chaufferie|chauffage collectif gaz/.test(s)) return 'Chaudière gaz';
    if(/chaudiere.*fioul|fioul.*chaudiere/.test(s)) return 'Chaudière fioul';
    if(/chaudiere.*bois|biomasse/.test(s)) return 'Chaudière bois / biomasse';
    if(/poele|insert/.test(s)) return 'Poêle / insert bois';
    if(/radiateurs? elect|effet joule|convecteur|electrique direct|chauffage electrique|panneaux? rayonnants?/.test(s)) return 'Électrique direct';
    if(/plancher chauffant/.test(s)) return 'Plancher chauffant';
    if(/hybride/.test(s)) return 'Système hybride';
    return normalizeEnergyVectorFamily(op.heatingAfter||op.heatingModeAfter)==='PAC'?'PAC':'Autre système';
  }
  function normalizeEcsFamily(op){
    const s=normalizedTokens(`${op.ecs||''} ${op.ecsAfter||''}`);
    if(!s) return 'Non renseigné';
    if(/thermodynam|cet|chauffe.?eau thermo/.test(s)) return 'Chauffe-eau thermodynamique';
    if(/rcu|reseau de chaleur|chauffage urbain|cpcu/.test(s)) return 'Réseau de chaleur';
    if(/solaire/.test(s)) return 'Solaire thermique';
    if(/ballon.*elect|chauffe.?eau.*elect/.test(s)) return 'Ballon électrique';
    if(/chaudiere.*gaz|gaz.*chaudiere|gaz/.test(s)) return 'ECS sur chaudière gaz';
    if(/pac|pompe a chaleur/.test(s)) return 'PAC';
    if(/collectif/.test(s)) return 'Système collectif';
    if(/individuel/.test(s)) return 'Système individuel';
    if(/aucun|sans/.test(s)) return 'Aucun';
    return 'Autre système';
  }
  function normalizeVentilationFamily(value){
    const s=normalizedTokens(value);
    if(!s) return 'Non renseigné';
    if(/double flux/.test(s)) return 'VMC double flux';
    if(/hygro.*b|hygroreglable b|hygro b/.test(s)) return 'VMC simple flux Hygro B';
    if(/hygro.*a|hygroreglable a|hygro a/.test(s)) return 'VMC simple flux Hygro A';
    if(/autoregl|auto-regl/.test(s)) return 'VMC simple flux autoréglable';
    if(/naturelle/.test(s)) return 'Ventilation naturelle';
    if(/hybride/.test(s)) return 'Ventilation hybride';
    if(/simple flux|vmc/.test(s)) return 'VMC simple flux';
    if(/aucun|sans/.test(s)) return 'Sans ventilation identifiée';
    return 'Autre ventilation';
  }
  function normalizeCoolingFamily(value){
    const s=normalizedTokens(value);
    if(!s) return 'Non renseigné';
    if(/aucun|sans|non refroid/.test(s)) return 'Aucun';
    if(/vrv|drv/.test(s)) return 'VRV / DRV';
    if(/plancher rafra/.test(s)) return 'Plancher rafraîchissant';
    if(/adiab/.test(s)) return 'Adiabatique';
    if(/groupe froid/.test(s)) return 'Groupe froid';
    if(/reseau de froid|rcu froid/.test(s)) return 'Réseau de froid';
    if(/brasseur|hvls/.test(s)) return 'Brasseurs d’air / HVLS';
    if(/pac air.?air|air\/air|split|multisplit/.test(s)) return 'PAC air / air réversible';
    if(/pac air.?eau|air\/eau/.test(s)) return 'PAC air / eau réversible';
    return 'Autre refroidissement';
  }
  // V6.52 : familles menuiseries calculées par newosb-core.js (règles testées et documentées au Dictionnaire).
  const normalizeWindowMaterialFamily=v=>core.windowMaterialFamily(v), normalizeGlazingFamily=v=>core.glazingFamily(v), normalizeShadingFamily=v=>core.shadingFamily(v);
  function normalizedValue(op,key){
    if(key==='heatingCombo') return [normalizeEnergyVectorFamily(op.heatingAfter),normalizeHeatingFamily(op)].join(' · ');
    if(key==='ecsCombo') return [normalizeEnergyVectorFamily(op.ecsAfter||op.ecs),normalizeEcsFamily(op)].join(' · ');
    if(key==='ventCoolCombo') return [normalizeVentilationFamily(op.ventilation),normalizeCoolingFamily(op.cooling)].join(' · ');
    if(key==='roofCombo') return [normalizeStructureFamily(op.roofStructure),normalizeInsulationFamily(op.roofInsulation)].join(' · ');
    if(key==='wallCombo') return [normalizeStructureFamily(op.wallStructure),normalizeInsulationFamily(op.wallInsulation)].join(' · ');
    if(key==='floorCombo') return [normalizeFloorFamily(op.floorStructure),normalizeInsulationFamily(op.floorInsulation)].join(' · ');
    if(key==='windowCombo') return [normalizeWindowMaterialFamily(op.windowMaterial),normalizeGlazingFamily(op.windowGlazing),normalizeShadingFamily(op.windowShading)].join(' · ');
    if(key==='structure'||key==='roofStructure'||key==='wallStructure') return normalizeStructureFamily(op[key]);
    if(key==='floorSolution') return normalizeFloorFamily(op.floorStructure);
    if(key==='roofInsulation'||key==='wallInsulation'||key==='floorInsulation') return normalizeInsulationFamily(op[key]);
    if(key==='windowMaterial') return normalizeWindowMaterialFamily(op.windowMaterial);
    if(key==='windowGlazing') return normalizeGlazingFamily(op.windowGlazing);
    if(key==='windowShading') return normalizeShadingFamily(op.windowShading);
    if(key==='heatingVector') return normalizeEnergyVectorFamily(op.heatingAfter);
    if(key==='heatingSystem') return normalizeHeatingFamily(op);
    if(key==='ecsVector') return normalizeEnergyVectorFamily(op.ecsAfter||op.ecs);
    if(key==='ecsSystem') return normalizeEcsFamily(op);
    if(key==='ventilationFamily') return normalizeVentilationFamily(op.ventilation);
    if(key==='coolingFamily') return normalizeCoolingFamily(op.cooling);
    return 'Non renseigné';
  }
  function globalFilterValues(key){
    const v=state.filters?.[key];
    if(Array.isArray(v)) return v;
    if(String(v??'').trim()==='') return [];
    return [String(v)];
  }
  function globalFilterHas(key,value){
    return globalFilterValues(key).some(v=>norm(v)===norm(value));
  }
  function globalFilterMatch(key,value){
    const selected=globalFilterValues(key);
    if(!selected.length) return true;
    return selected.some(v=>norm(v)===norm(value));
  }
  function filterOperationList(source,options={}){
    const q=norm(state.search), ignoreCrossKey=options.ignoreCrossKey||'', ignoreCrossKeys=new Set([...(options.ignoreCrossKeys||[]),...(ignoreCrossKey?[ignoreCrossKey]:[])]);
    return (source||[]).filter(o=>{
      if(!globalFilterMatch('year',String(o.year))) return false;
      if(!globalFilterMatch('createdYear',String(o.createdYear))) return false;
      if(!globalFilterMatch('referential',o.referential)) return false;
      if(!globalFilterMatch('programType',o.programType||PROGRAM_TYPE_MISSING)) return false;
      if(!globalFilterMatch('moaGroup',o.moaGroup||'Non précisé')) return false;
      if(!globalFilterMatch('status',o.status)) return false;
      if(!globalFilterMatch('moa',o.moa)) return false;
      if(!globalFilterMatch('region',operationRegion(o))) return false;
      if(!globalFilterMatch('department',String(o.department))) return false;
      if(!globalFilterMatch('profile',o.profile||'Non précisé')) return false;
      if(!globalFilterMatch('socialZone',o.socialZone||'Non précisé')) return false;
      if(q && !keywordMatch(o)) return false;
      if(q && !options.keepExcluded && state.searchExcluded.has(String(o.code))) return false;
      for(const cf of state.crossFilters){
        if(ignoreCrossKeys.has(cf.key)) continue;
        if(!matchesCross(o,cf)) return false;
      }
      return true;
    });
  }
  // V6.43 : recherche exhaustive. Variantes séparées par « , » « ; » « | » ou « ou » (l'une ou l'autre) ; dans une variante,
  // tous les mots, dans n'importe quel ordre ; « 3ème », « 3e », « troisième » = 3. Une variante qui contient un nombre doit
  // être entière dans la même mention (ou le même champ) : « Biosourcé niveau 3 2024 » ne mélange pas deux labels.
  const SEARCH_ORD={premier:'1',premiere:'1',deuxieme:'2',second:'2',seconde:'2',troisieme:'3',quatrieme:'4',cinquieme:'5'};
  const SEARCH_SUFFIX=new Set(['e','eme','er','ere','nd','nde']);
  const searchTokens=t=>norm(t).split(' ').filter(w=>w&&!SEARCH_SUFFIX.has(w)).map(w=>SEARCH_ORD[w]||w.replace(/^(\d+)(?:er|ere|eme|e|nd|nde)$/,'$1'));
  let searchParsed={raw:null,alts:[]};
  function searchAlternatives(){
    const raw=String(state.search||'');
    // V6.69 : « | », « ; », « , » ou « ou » = l'une OU l'autre ; « & » ou « ET » (majuscules) = l'une ET l'autre (prioritaire : a & b | c = (a et b) ou c).
    if(searchParsed.raw!==raw){ const alts=[]; raw.replace(/([A-Za-zÀ-ÿ0-9]),(?=[A-Za-zÀ-ÿ])/g,'$1 ').split(/\s*(?:[,;|]|\bou\b)\s*/i).forEach((part,grp)=>part.split(/\s*&\s*|\s+ET\s+/).map(searchTokens).filter(a=>a.length).forEach(words=>alts.push({words,num:words.some(w=>/^\d+$/.test(w)),grp}))); searchParsed={raw,alts}; }
    return searchParsed.alts;
  }
  const searchSegmentsCache=new WeakMap(), searchPerfCache=new WeakMap();
  // V6.69 : recherche limitée aux labels et performances recensés (case « Labels & perf. » à côté de la recherche).
  function searchSegments(o){
    if(state.searchPerf){ let p=searchPerfCache.get(o); if(!p){ p=[o.mentions,o.performance].flatMap(v=>String(v??'').split(/&lt;br\s*\/?\s*&gt;|<br\s*\/?\s*>|[;|\n]/i)).map(searchTokens).filter(t=>t.length); searchPerfCache.set(o,p); } return p; }
    let segs=searchSegmentsCache.get(o);
    if(!segs){ segs=[o.code,o.name,o.moa,o.moaGroup,o.referential,o.department,o.city,o.nature,o.rawStatus,o.mentions,o.performance,o.tags]
      .flatMap(v=>String(v??'').split(/&lt;br\s*\/?\s*&gt;|<br\s*\/?\s*>|[;|\n]/i)).map(searchTokens).filter(t=>t.length); searchSegmentsCache.set(o,segs); }
    return segs;
  }
  // Petit nombre (niveau, numéro) : mot entier ; année, code : début ou morceau du mot ; texte : morceau du mot.
  const searchHit=(seg,w)=>/^\d{1,2}$/.test(w)?seg.includes(w):seg.some(t=>t.includes(w));
  function keywordMatch(o){
    const alts=searchAlternatives(); if(!alts.length) return true;
    const segs=searchSegments(o);
    const hit=a=>a.num||state.searchPerf?segs.some(seg=>a.words.every(w=>searchHit(seg,w))):a.words.every(w=>segs.some(seg=>searchHit(seg,w)));
    const groups=new Map(); alts.forEach(a=>{ if(!groups.has(a.grp)) groups.set(a.grp,[]); groups.get(a.grp).push(a); });
    return [...groups.values()].some(g=>g.every(hit));
  }
  // V6.41 : recherche de la vue d'ensemble pour l'onglet Exigences (codes réels), indépendante des autres filtres.
  let keywordCache=null;
  function keywordScope(){
    const q=norm(state.search); if(!q) return null;
    const raw=runtime().connected?engine.getOperations():engine.getDemoOperations(), anon=!!privacy()?.enabled?.();
    const key=`${q}\u0001${state.searchPerf?'perf':''}\u0001${[...state.searchExcluded].join('\u0002')}\u0001${anon}`;
    if(keywordCache&&keywordCache.raw===raw&&keywordCache.key===key) return keywordCache.scope;
    const ops=sourceOperations().filter(o=>keywordMatch(o)&&!state.searchExcluded.has(String(o.code)));
    let codes=ops.map(o=>String(o.code||'').trim()).filter(Boolean);
    if(anon&&runtime().connected){const real=engine.resolveRealCodes?.(codes);if(real?.codes)codes=real.codes;}
    const scope={search:String(state.search).trim(),codes,count:ops.length,removed:sourceOperations().filter(o=>keywordMatch(o)&&state.searchExcluded.has(String(o.code))).length};
    keywordCache={raw,key,scope}; return scope;
  }
  // Résultats de la recherche : retirer les faux positifs (ex. « crèche » cité sans en être une).
  // V6.58 : une opération annulée / perdue / abandonnée est hors statistiques ; la recherche la signale au lieu de répondre « 0 ».
  function keywordExcludedNote(){
    const out=filteredExcludedOperations({keepExcluded:true});
    if(!out.length)return '';
    return `<div class="obs-kw-excluded" role="note"><b>${fmt(out.length)} opération${out.length>1?'s':''} correspondante${out.length>1?'s':''} hors statistiques</b><span>Statut commercial annulé, perdu ou abandonné : ${out.length>1?'elles ne sont':'elle n’est'} pas comptée${out.length>1?'s':''} dans les onglets, mais ${out.length>1?'leurs fiches restent':'sa fiche reste'} consultable${out.length>1?'s':''}.</span><ul>${out.slice(0,20).map(o=>`<li>${o.code?`<button type="button" class="obs-kw-code" data-op-code="${attr(o.code)}">${esc(o.code)}</button>`:'<small class="obs-muted-cell">sans code</small>'} ${esc(o.name||'')} <small>${esc(operationAffairStage(o)||'Hors statistiques')}</small></li>`).join('')}</ul>${out.length>20?`<small>+${fmt(out.length-20)} autres</small>`:''}</div>`;
  }
  function keywordCard(){
    const q=norm(state.search); if(!q) return '';
    const ops=filteredOperations({keepExcluded:true}), removed=ops.filter(o=>state.searchExcluded.has(String(o.code))).length;
    return `<article class="obs-card obs-kw-card"><div class="obs-card-head"><div><span>RECHERCHE</span><h2>« ${esc(String(state.search).trim())} » : ${fmt(ops.length-removed)} opération${ops.length-removed>1?'s':''} retenue${ops.length-removed>1?'s':''}</h2></div><div class="obs-kw-tools"><button type="button" class="obs-card-action" data-kw-collapse aria-expanded="${!state.kwCollapsed}">${state.kwCollapsed?'▸ Afficher la liste':'▾ Réduire'}</button>${state.kwCollapsed?'':`<small>Retire celles qui ne correspondent pas : elles sortent de tous les onglets, de l’onglet Exigences et des liens de partage.</small>`}${removed?`<button type="button" class="btn btn-secondary" data-kw-reset>Tout remettre (${fmt(removed)})</button>`:''}</div></div>
      ${state.kwCollapsed||!ops.length?'':`<div class="obs-table-wrap obs-kw-list"><table class="obs-table"><thead><tr><th>Code</th><th>Projet</th><th>MOA</th><th>Localisation</th><th><span class="sr-only">Action</span></th></tr></thead><tbody>${ops.map(o=>{const out=state.searchExcluded.has(String(o.code));return `<tr class="${out?'is-removed':''}"><td><button type="button" class="obs-kw-code" data-op-code="${attr(o.code)}">${esc(o.code)}</button></td><td>${esc(o.name)}</td><td>${esc(o.moa)}</td><td>${esc([o.city,departmentName(o.department)].filter(Boolean).join(' · '))}</td><td><button type="button" class="btn ${out?'btn-secondary':'obs-kw-remove'}" data-kw-toggle="${attr(o.code)}" aria-pressed="${out}">${out?'Remettre':'Retirer'}</button></td></tr>`;}).join('')}</tbody></table></div>`}${keywordExcludedNote()}</article>`;
  }
  function filteredOperations(options={}){ return filterOperationList(baseOperations(),options); }
  function filteredTechnicalOperations(options={}){ return filterOperationList(baseTechnicalOperations(),options); }
  function filteredExcludedOperations(options={}){ return filterOperationList(excludedOperations(),options); }

  function countBy(ops,getter){
    const map=new Map();
    ops.forEach(o=>{
      const label=String(getter(o)||'Non précisé').trim() || 'Non précisé';
      const key=norm(label);
      if(!map.has(key)) map.set(key,{name:label,value:0,dwellings:0,buildings:0});
      const x=map.get(key); x.value++; x.dwellings+=Number(o.dwellings)||0; x.buildings+=Number(o.buildings)||0;
    });
    return [...map.values()].sort((a,b)=>b.value-a.value || a.name.localeCompare(b.name,'fr'));
  }

  function paged(items,page=1,pageSize=15){
    const total=Math.max(0,items.length),pages=Math.max(1,Math.ceil(total/pageSize)),safe=Math.max(1,Math.min(pages,Number(page)||1)),start=(safe-1)*pageSize;
    return {items:items.slice(start,start+pageSize),page:safe,pages,total,start,end:Math.min(total,start+pageSize)};
  }
  function paginationHtml(kind,model){
    if(model.pages<=1)return `<div class="obs-table-pager obs-table-pager-single"><span>${fmt(model.total)} ligne${model.total>1?'s':''}</span></div>`;
    return `<div class="obs-table-pager obs-table-pager-simple"><div><button type="button" data-table-page="${kind}" data-page="${Math.max(1,model.page-1)}" ${model.page<=1?'disabled':''} aria-label="Page précédente">‹ Précédent</button><span>Page ${model.page} / ${model.pages}</span><button type="button" data-table-page="${kind}" data-page="${Math.min(model.pages,model.page+1)}" ${model.page>=model.pages?'disabled':''} aria-label="Page suivante">Suivant ›</button></div></div>`;
  }
  function tableSearchHtml(kind,value,placeholder){
    return `<label class="obs-table-search"><span>⌕</span><input type="search" data-table-search="${kind}" value="${attr(value||'')}" placeholder="${attr(placeholder)}" autocomplete="off"></label>`;
  }

  function tableViewToggle(kind,view,modes=['list','bar']){
    const labels={list:'Liste',bar:'Barres',histogram:'Histogramme',tiles:'Tuiles',map:'Carte',matrix:'Matrice',pie:'Camembert',summary:'Récapitulatif par label'};
    const icons={list:'☷',bar:'▥',histogram:'▤',tiles:'▦',map:'⌖',matrix:'▦',pie:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8V1.8A6.2 6.2 0 0 1 14.2 8Z" fill="currentColor"/></svg>',summary:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="1.5" y="2" width="13" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1.5 6h13M6 6v8" stroke="currentColor" stroke-width="1.5"/><path d="M8 9h4.5M8 11.5h3" stroke="currentColor" stroke-width="1.3"/></svg>'};
    return `<div class="obs-view-toggle obs-table-view-toggle" role="group" aria-label="Mode d’affichage">${modes.map(m=>`<button type="button" class="${view===m?'is-active':''}" data-table-view="${attr(kind)}" data-view="${attr(m)}" title="${attr(labels[m]||m)}">${icons[m]||'●'}</button>`).join('')}</div>`;
  }
  function tableBarRows(items,{name=x=>x.name,value=x=>x.value,secondary=x=>'',crossKey='',crossValue=x=>x.name,crossLabel=x=>x.name,total=0}={}){
    if(!items.length)return '<div class="obs-empty">Aucune donnée disponible.</div>';
    const max=Math.max(1,...items.map(x=>Number(value(x))||0)),base=Number(total)||items.reduce((s,x)=>s+(Number(value(x))||0),0)||1;
    return `<div class="obs-table-chart-bars">${items.map((x,i)=>{const v=Number(value(x))||0,cv=crossValue(x),cl=crossLabel(x);return `<button type="button" class="obs-table-chart-row ${crossKey&&activeCross(crossKey,cv)?'is-active':''}" ${crossKey?crossAttrs(crossKey,cv,cl):''}><span class="obs-table-chart-rank">${i+1}</span><span class="obs-table-chart-label"><b>${esc(name(x))}</b><small>${esc(secondary(x)||'')}</small></span><span class="obs-table-chart-track"><i style="width:${Math.max(2,100*v/max).toFixed(1)}%"></i></span><strong>${fmt(v)}<small>${fmt(pct(v,base),1)} %</small></strong></button>`}).join('')}</div>`;
  }

  function activeCross(key,value){ return state.crossFilters.some(f=>f.key===key && String(f.value)===String(value)); }
  function crossAttrs(key,value,label){
    return `data-cross-key="${attr(key)}" data-cross-value="${attr(encodeURIComponent(String(value)))}" data-cross-label="${attr(encodeURIComponent(String(label||value)))}" data-cross-encoded="1"`;
  }
  function setCrossFilter(key,value,label){
    const idx=state.crossFilters.findIndex(f=>f.key===key);
    if(idx>=0 && String(state.crossFilters[idx].value)===String(value)) state.crossFilters.splice(idx,1);
    else {
      const item={key:String(key),value:String(value),label:String(label||value)};
      if(idx>=0) state.crossFilters.splice(idx,1,item); else state.crossFilters.push(item);
    }
    renderPage();
  }


  function renderFilterDependencies(){
    if(!filterDependenciesEl)return;
    const groups=globalFilterValues('moaGroup');
    if(!groups.length){filterDependenciesEl.innerHTML='';filterDependenciesEl.hidden=true;return;}
    const base=baseOperations();
    filterDependenciesEl.hidden=false;
    filterDependenciesEl.innerHTML=groups.map(group=>{const ops=base.filter(o=>norm(o.moaGroup||'Non précisé')===norm(group));const moas=uniq(ops.map(o=>o.moa).filter(Boolean));return `<span class="obs-dependency-pill"><b>${esc(group)}</b><i>${fmt(moas.length)} MOA</i><i>${fmt(ops.length)} projets</i></span>`;}).join('');
  }

  function pageHead(page, right=''){
    const [title,sub]=pageMeta[page]||pageMeta.overview;
    const total=filteredOperations().length;
    return `<div class="obs-page-head"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${right||`<div class="obs-selection-note">${fmt(total)} projet${total>1?'s':''} sélectionné${total>1?'s':''}</div>`}</div>`;
  }

  function analyticsToolbar(){
    const ops=filteredOperations(), chips=state.crossFilters;
    return `<div class="obs-analytics-toolbar ${chips.length?'has-filters':''}">
      <div class="obs-analytics-copy"><span>ANALYSE CROISÉE</span><b>${chips.length?`${chips.length} filtre${chips.length>1?'s':''} analytique${chips.length>1?'s':''}`:'Clique sur un élément pour croiser les données'}</b><small>${privacy()?.enabled?.()?'Mode anonymisé actif · identités et adresses exactes masquées.':'Les sélections restent actives quand tu changes de dashboard.'}</small></div>
      <div class="obs-cross-chips">${chips.length?chips.map((f,i)=>`<button type="button" class="obs-cross-chip" data-remove-cross="${i}" title="Retirer ce filtre"><span>${esc(f.label)}</span><b>×</b></button>`).join(''):'<span class="obs-cross-empty">Aucun filtre analytique actif</span>'}</div>
      <div class="obs-analytics-actions"><button type="button" class="obs-drill-btn" data-drilldown-current="1">Voir les ${fmt(ops.length)} projets →</button>${chips.length?'<button type="button" class="obs-clear-cross" data-clear-cross="1">Effacer l’analyse</button>':''}</div>
    </div>`;
  }

  function visualIconFor(label){
    const l=norm(label||'');
    if(l.includes('surface')) return '◰';
    if(l.includes('logement')) return '⌂';
    if(l.includes('batiment')) return '▥';
    if(l.includes('maitre')||l.includes('moa')) return '◎';
    if(l.includes('operation')) return '▤';
    if(l.includes('energie')||l.includes('cep')) return 'ϟ';
    if(l.includes('construction')) return '▦';
    if(l.includes('carbone')||l.includes('ic ')) return '◒';
    if(l.includes('region')||l.includes('departement')||l.includes('territoire')) return '⌖';
    if(l.includes('performance')||l.includes('mention')||l.includes('label')) return '◆';
    if(l.includes('conforme')||l.includes('seuil')) return '✓';
    if(l.includes('annule')) return '×';
    return '●';
  }

  function kpiGrid(items,cls=''){
    return `<div class="obs-grid-kpi ${cls}">${items.map(item=>`<article class="obs-kpi obs-kpi-visual ${item.className||''}" data-audit-label="${attr(item.label)}" data-audit-metric="${attr(item.metric||'')}" ${item.crossKey?crossAttrs(item.crossKey,item.crossValue,item.crossLabel||item.label):''}><i class="obs-kpi-visual-icon" aria-hidden="true">${visualIconFor(item.label)}</i><span>${esc(item.label)}</span><strong>${item.raw?item.value:esc(item.value)}</strong><small>${esc(item.note||'')}${item.sample!==undefined?lowSample(item.sample):''}</small><em class="obs-kpi-visual-ring" aria-hidden="true"></em></article>`).join('')}</div>`;
  }
  function kpis(ops){
    const grid=kpiGrid([
      {label:'Projets',value:fmt(ops.length),note:'codes internes uniques',metric:'code'},
      {label:'Logements',value:fmt(sum(ops,o=>o.dwellings)),note:'total déclaré',metric:'dwellings'},
      {label:'Bâtiments',value:fmt(sum(ops,o=>o.buildings)),note:'total déclaré',metric:'buildings'},
      {label:'Maîtres d’ouvrage',value:fmt(uniq(ops.map(o=>o.moa)).length),note:'acteurs distincts',metric:'moa'},
      {label:'Surface cumulée',value:`${fmt(sum(ops,o=>o.surface))}<em class="obs-kpi-unit"> m²</em>`,raw:true,note:surfaceNote(ops),metric:'surface'}
    ],'obs-grid-kpi-5');
    return `<section class="obs-kpi-summary-group" aria-label="Chiffres clés de la sélection"><button type="button" class="obs-kpi-group-pres-btn" data-add-presentation="1" title="Ajouter les 5 chiffres clés à la présentation" aria-label="Ajouter les 5 chiffres clés à la présentation">▣</button>${grid}</section>`;
  }

  function crossBars(items,{maxItems=10,key='',labelPrefix='',valueKey='name',totalOverride=0,rankOffset=0}={}){
    const top=items.slice(0,maxItems), max=Math.max(1,...top.map(x=>x.value)), total=Number(totalOverride)||items.reduce((s,x)=>s+(Number(x.value)||0),0)||1;
    if(!top.length) return '<div class="obs-empty">Aucune donnée disponible pour cette sélection.</div>';
    return `<div class="obs-bars obs-bars-visual">${top.map((item,index)=>{
      const value=item[valueKey], label=labelPrefix?`${labelPrefix} : ${item.name}`:item.name, fixed=key?crossKeyValueFix(key,value,label):null, active=key&&fixed&&activeCross(fixed.key,fixed.value), share=pct(item.value,total);
      return `<button class="obs-bar-row obs-bar-row-visual ${active?'is-active':''}" type="button" ${key?crossAttrs(key,value,label):''}><span class="obs-bar-label"><i>${rankOffset+index+1}</i><b title="${attr(item.name)}">${esc(item.name)}</b></span><span class="obs-bar-track"><i class="obs-bar-fill" style="width:${Math.max(2,100*item.value/max).toFixed(1)}%"></i></span><strong><b>${fmt(item.value)}</b><small>${fmt(share,1)} %</small></strong></button>`;
    }).join('')}</div>`;
  }
  function pagedCrossBars(items,{pageKey='territorySummaryPage',pageKind='territory-summary',pageSize=15,key='',labelPrefix='',valueKey='name'}={}){
    const model=paged(items,state[pageKey],pageSize); state[pageKey]=model.page;
    const total=items.reduce((s,x)=>s+(Number(x.value)||0),0)||1;
    return `${crossBars(model.items,{maxItems:pageSize,key,labelPrefix,valueKey,totalOverride:total,rankOffset:model.start})}${paginationHtml(pageKind,model)}`;
  }
  function topBars(items,maxItems=8,field='',valueKey='name'){
    const top=items.slice(0,maxItems), max=Math.max(1,...top.map(x=>x.value)), total=items.reduce((s,x)=>s+(Number(x.value)||0),0)||1;
    if(!top.length) return '<div class="obs-empty">Aucune donnée disponible pour cette sélection.</div>';
    return `<div class="obs-bars obs-bars-visual">${top.map((item,index)=>`<button class="obs-bar-row obs-bar-row-visual" type="button" ${field?`data-quick-filter="${attr(field)}" data-quick-value="${attr(item[valueKey])}"`:''}><span class="obs-bar-label"><i>${index+1}</i><b title="${attr(item.name)}">${esc(item.name)}</b></span><span class="obs-bar-track"><i class="obs-bar-fill" style="width:${Math.max(2,100*item.value/max).toFixed(1)}%"></i></span><strong><b>${fmt(item.value)}</b><small>${fmt(pct(item.value,total),1)} %</small></strong></button>`).join('')}</div>`;
  }

  // V6.14.2 : depuis la V6.13.1 la courbe ne lisait que l'année de certification ; une sélection de projets en cours
  // (MOA, Rénovation, avancement…) n'en a pas et le graphique disparaissait. L'axe peut maintenant suivre l'année de
  // certification ou de création ; en mode automatique, la création est utilisée si la sélection n'a aucune année de certification.
  const isYear=y=>/^\d{4}$/.test(String(y??''));
  function evolutionBasis(ops){
    if(state.overviewYearBasis==='certification'||state.overviewYearBasis==='created')return state.overviewYearBasis;
    return ops.some(o=>isYear(o.year))?'certification':'created';
  }
  function evolutionSvg(ops,showTotal=true){
    const basis=evolutionBasis(ops),yearOf=o=>basis==='created'?o.createdYear:o.year,yearFilter=basis==='created'?'createdYear':'year';
    const dated=ops.filter(o=>isYear(yearOf(o)));
    const years=uniq(dated.map(yearOf)).sort((a,b)=>Number(a)-Number(b));
    const refs=uniq(dated.map(o=>o.referential||'Non précisé'));
    const missing=ops.length-dated.length;
    const basisTools=`<div class="obs-evolution-basis" role="group" aria-label="Année utilisée"><span>Année :</span>${[['auto','Automatique'],['certification','Certification'],['created','Création']].map(([k,l])=>`<button type="button" data-overview-year-basis="${k}" class="${state.overviewYearBasis===k?'is-active':''}" aria-pressed="${state.overviewYearBasis===k}">${l}</button>`).join('')}</div>`;
    const note=`<p class="obs-evolution-note">${basis==='created'?'Axe : année de <b>création</b>':'Axe : année de <b>certification</b>'}${state.overviewYearBasis==='auto'&&basis==='created'?' (aucun projet de la sélection n’a encore de date de décision de certification)':''}${missing?` · ${fmt(missing)} projet${missing>1?'s':''} sans ${basis==='created'?'date de création':'décision de certification'} non représenté${missing>1?'s':''}`:''}.</p>`;
    if(!years.length) return `${basisTools}<div class="obs-empty">Aucune année ${basis==='created'?'de création':'de certification'} exploitable dans la sélection.</div>`;
    if(!refs.length) return '<div class="obs-empty">Aucun référentiel exploitable dans la sélection.</div>';
    const palette=['#0B6B43','#FF7A24','#2376D2','#7B4CC7','#E0A11B','#C85050','#3AA66A','#2A8A91','#B45C8A','#65707A','#A36D2D','#425CB5'];
    const series=refs.map((ref,idx)=>({ref,color:palette[idx%palette.length],values:years.map(year=>dated.filter(o=>String(yearOf(o))===String(year)&&String(o.referential||'Non précisé')===String(ref)).length)})).sort((a,b)=>b.values.reduce((s,v)=>s+v,0)-a.values.reduce((s,v)=>s+v,0));
    const totals=years.map(year=>dated.filter(o=>String(yearOf(o))===String(year)).length);
    const W=820,H=300,pad={l:48,r:24,t:28,b:42}, max=Math.max(1,...series.flatMap(s=>s.values),...(showTotal?totals:[]));
    const x=i=>years.length===1?W/2:pad.l+i*(W-pad.l-pad.r)/(years.length-1);
    const y=v=>H-pad.b-(v/max)*(H-pad.t-pad.b);
    const grid=[0,.25,.5,.75,1].map(k=>{const yy=y(max*k);return `<line class="obs-gridline" x1="${pad.l}" y1="${yy}" x2="${W-pad.r}" y2="${yy}"/><text class="obs-axis-label" x="4" y="${yy+4}">${fmt(max*k)}</text>`}).join('');
    const defs=`<defs>${series.map((s,i)=>`<linearGradient id="obsEvoGrad${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${s.color}" stop-opacity=".16"/><stop offset="100%" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`).join('')}<linearGradient id="obsTotalGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#06402B" stop-opacity=".12"/><stop offset="100%" stop-color="#06402B" stop-opacity="0"/></linearGradient></defs>`;
    const paths=series.map((s,si)=>{
      const points=s.values.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
      const area=`${x(0).toFixed(1)},${(H-pad.b).toFixed(1)} ${points} ${x(years.length-1).toFixed(1)},${(H-pad.b).toFixed(1)}`;
      const showLabels=series.length<=5 || si<3;
      return `<g class="obs-evolution-series"><polygon points="${area}" fill="url(#obsEvoGrad${si})"/><polyline fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${points}"/>${s.values.map((v,i)=>`<g><circle class="obs-evolution-ref-dot" data-quick-filter="${yearFilter}" data-quick-value="${attr(years[i])}" cx="${x(i)}" cy="${y(v)}" r="4.8" fill="${s.color}"><title>${esc(s.ref)} · ${esc(years[i])} : ${fmt(v)} projet${v>1?'s':''}</title></circle>${showLabels&&v?`<text class="obs-evolution-value" x="${x(i)}" y="${Math.max(12,y(v)-9)}" text-anchor="middle" fill="${s.color}">${fmt(v)}</text>`:''}</g>`).join('')}</g>`;
    }).join('');
    const totalPts=totals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), totalArea=`${x(0).toFixed(1)},${H-pad.b} ${totalPts} ${x(years.length-1).toFixed(1)},${H-pad.b}`;
    const totalPath=showTotal?`<g class="obs-evolution-total"><polygon points="${totalArea}" fill="url(#obsTotalGrad)"/><polyline fill="none" stroke="#06402B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" points="${totalPts}"/>${totals.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="5.5" fill="#06402B" stroke="#fff" stroke-width="2"><title>Total · ${esc(years[i])} : ${fmt(v)}</title></circle><text class="obs-evolution-total-value" x="${x(i)}" y="${Math.max(13,y(v)-12)}" text-anchor="middle">${fmt(v)}</text>`).join('')}</g>`:'';
    const labels=years.map((yr,i)=>`<text class="obs-axis-label" x="${x(i)}" y="${H-11}" text-anchor="middle">${esc(yr)}</text>`).join('');
    const legend=`<div class="obs-evolution-legend obs-evolution-legend-visual">${series.map(s=>`<button type="button" data-quick-filter="referential" data-quick-value="${attr(s.ref)}" title="Filtrer sur ${attr(s.ref)}"><i style="background:${s.color}"></i><span>${esc(s.ref)}</span></button>`).join('')}<button type="button" class="obs-evolution-total-legend ${showTotal?'is-active':'is-muted'}" data-overview-total-toggle="1" aria-pressed="${showTotal?'true':'false'}" title="${showTotal?'Masquer':'Afficher'} le Total général"><i></i><span>Total général</span></button></div>`;
    return `${basisTools}<div class="obs-evolution-multi obs-evolution-visual"><svg class="obs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution des projets par année et par référentiel">${defs}${grid}${paths}${totalPath}${labels}</svg>${legend}${note}</div>`;
  }

  // V6.13.7 : includeExcluded=true compte aussi les affaires annulées / abandonnées / perdues
  // (chiffres bruts de la colonne BC) ; sinon elles sont hors tunnel (comportement historique).
  function tunnel(ops,{analytic=false,includeExcluded=false,excludedCount=0,exits=null}={}){
    let a=engine.aggregateTunnel(ops);
    if(includeExcluded){const counts={};PROGRESS_ORDER.forEach(k=>counts[k]=0);let unknown=0;ops.forEach(o=>{if(counts[o.status]!==undefined)counts[o.status]++;else unknown++;});a={...a,counts,unknown};}
    const order=PROGRESS_ORDER;
    const icons={proposal:'✎',notStarted:'▤',incomplete:'◔',complete:'◕',planned:'▣',analysis:'⌕',visit:'⌂',compliant:'✓'};
    return `<div class="obs-tunnel-scroll"><div class="obs-tunnel obs-tunnel-visual obs-tunnel-oneline" style="--obs-tunnel-steps:${order.length}">${order.map((key,index)=>{const v=a.counts[key]||0, active=analytic&&activeCross('status',key), share=pct(v,ops.length);return `<button class="obs-tunnel-step ${active?'is-active':''}" type="button" ${analytic?crossAttrs('status',key,STATUS_LABELS[key]):`data-quick-filter="status" data-quick-value="${key}"`} style="--obs-step-color:${STATUS_COLORS[key]}"><i class="obs-tunnel-icon">${icons[key]||'●'}</i><span>${esc(STATUS_LABELS[key])}</span><strong>${fmt(v)}</strong><small>${fmt(share,1)} %</small><em>${index+1}</em></button>`}).join('')}</div></div>${exits?tunnelExits(exits,{inTunnel:includeExcluded}):''}${tunnelUnknownNote(a,analytic)}${exits?tunnelReconciliation(ops,exits,a,includeExcluded):''}${exits?tunnelExitListBlock(exits):''}${includeExcluded?'<p class="obs-tunnel-note is-info">Les cartes incluent les affaires annulées, abandonnées et perdues : elles reprennent les chiffres de la colonne BC. Le reste de la page les exclut.</p>':(excludedCount?`<p class="obs-tunnel-note is-info"><b>${fmt(excludedCount)}</b> affaire${excludedCount>1?'s':''} annulée${excludedCount>1?'s':''} / abandonnée${excludedCount>1?'s':''} / perdue${excludedCount>1?'s':''} ne ${excludedCount>1?'sont':'est'} pas comptée${excludedCount>1?'s':''} dans le tunnel (cocher « Inclure annulés / abandonnés » pour retrouver les chiffres de la Sheet).</p>`:'')}`;
  }
  function hasAnyFilter(){return Object.keys(state.filters||{}).some(k=>globalFilterValues(k).length)||(state.crossFilters||[]).length>0||!!String(state.search||'').trim()||matrixSelectionValues('mention').length>0||matrixSelectionValues('performance').length>0;}
  // V6.59 : sorties commerciales (annulées, abandonnées, perdues) toujours visibles à côté des étapes, et rapprochement :
  // chaque opération de la sélection est retrouvée quelque part (étapes, sans avancement, ou sortie commerciale).
  const EXIT_KEYS=['cancelledAffair','abandonedAffair','lostAffair'], EXIT_LABELS={cancelledAffair:'Annulées',abandonedAffair:'Abandonnées',lostAffair:'Perdues'};
  function tunnelExits(exits,{inTunnel=false}={}){
    const by=k=>exits.filter(o=>chronologyStatus(o)===k);
    return `<div class="obs-tunnel-exits" role="group" aria-label="Sorties commerciales, hors statistiques"><span class="obs-tunnel-exits-title">SORTIES COMMERCIALES · hors statistiques${inTunnel?' (aussi comptées dans les étapes ci-dessus selon leur avancement)':''}</span>${EXIT_KEYS.map(k=>{const n=by(k).length,open=state.tunnelExitOpen===k;return `<button type="button" class="obs-tunnel-exit ${open?'is-active':''}" data-tunnel-exit="${k}" aria-expanded="${open}" style="--obs-step-color:${CHRONOLOGY_STATUS_COLORS[k]}" ${n?'':'disabled'}><span>${EXIT_LABELS[k]}</span><strong>${fmt(n)}</strong><small>${open?'masquer la liste':n?'voir la liste':'aucune'}</small></button>`;}).join('')}</div>`;
  }
  function tunnelExitListBlock(exits){return state.tunnelExitOpen&&EXIT_KEYS.includes(state.tunnelExitOpen)?tunnelExitList(exits.filter(o=>chronologyStatus(o)===state.tunnelExitOpen),state.tunnelExitOpen):'';}
  function tunnelExitList(list,key){
    const model=paged([...list].sort((a,b)=>String(a.code).localeCompare(String(b.code),'fr')),state.tunnelExitPage,15);state.tunnelExitPage=model.page;
    return `<div class="obs-tunnel-exit-list"><div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Code</th><th>Projet</th><th>MOA</th><th>Statut commercial</th><th>Avancement (BC)</th><th>Année de création</th></tr></thead><tbody>${model.items.map(o=>`<tr><td>${o.code?`<button type="button" class="obs-kw-code" data-op-code="${attr(o.code)}">${esc(o.code)}</button>`:`<small class="obs-muted-cell">${o.contractNumber?`contrat n° ${esc(String(o.contractNumber).replace(/\.0+$/,''))}`:'sans code'}</small>`}</td><td>${esc(o.name||'')}</td><td>${esc(o.moa||'')}</td><td>${esc(operationAffairStage(o)||EXIT_LABELS[key])}</td><td>${esc(o.rawStatus||STATUS_LABELS[o.status]||'')}</td><td>${esc(o.createdYear||'')}</td></tr>`).join('')}</tbody></table>${paginationHtml('tunnel-exit',model)}</div></div>`;
  }
  function tunnelReconciliation(ops,exits,a,includeExcluded){
    const active=includeExcluded?ops.filter(o=>!isLostAbandonedOperation(o)):ops, nExit=exits.length, total=active.length+nExit, unknown=active.filter(o=>!PROGRESS_ORDER.includes(o.status)).length, inSteps=active.length-unknown, proposal=active.filter(o=>o.status==='proposal').length;
    const by=k=>exits.filter(o=>chronologyStatus(o)===k).length;
    const sheet=!hasAnyFilter()&&engine.getSheetReconciliation?engine.getSheetReconciliation():null;
    return `<p class="obs-tunnel-reconcile"><b>${fmt(total)} opération${total>1?'s':''} dans la sélection</b> = ${fmt(inSteps)} dans les étapes (dont ${fmt(proposal)} proposition${proposal>1?'s':''} commerciale${proposal>1?'s':''} en cours)${unknown?` + ${fmt(unknown)} sans avancement exploitable`:''} + ${fmt(by('cancelledAffair'))} annulée${by('cancelledAffair')>1?'s':''} + ${fmt(by('abandonedAffair'))} abandonnée${by('abandonedAffair')>1?'s':''} + ${fmt(by('lostAffair'))} perdue${by('lostAffair')>1?'s':''}.${sheet?` <span>Sheet : ${fmt(sheet.rows)} ligne${sheet.rows>1?'s':''} lue${sheet.rows>1?'s':''} → ${fmt(sheet.operations)} opérations${sheet.notCounted?` (${esc(sheet.summary)} ; détail dans la fenêtre Données)`:''}.</span>`:''}</p>`;
  }
  // V6.13.6 : les projets sans avancement exploitable restent visibles et listables.
  function tunnelUnknownNote(a,analytic){
    const unk=Number(a?.unknown)||0;if(!unk)return '';
    const btn=analytic?`<button type="button" class="obs-link-btn" ${crossAttrs('status','unknown','Non renseigné')}>afficher la liste</button>`:`<button type="button" class="obs-link-btn" data-quick-filter="status" data-quick-value="unknown">afficher la liste</button>`;
    return `<p class="obs-tunnel-note"><b>${fmt(unk)}</b> projet${unk>1?'s':''} sans avancement exploitable (colonne BC vide, ou valeur non reconnue) · ${btn}</p>`;
  }

  function tags(ops,kind,max=12){
    const items=engine.aggregateTags(ops,kind).slice(0,max);
    if(!items.length) return '<div class="obs-empty">Aucune information renseignée.</div>';
    return `<div class="obs-tags">${items.map(x=>`<button class="obs-tag" type="button" data-tag-filter="${kind}" data-tag-value="${attr(x.name)}">${esc(x.name)} <b>${fmt(x.value)}</b></button>`).join('')}</div>`;
  }

  function compactViewToggle(kind,view,modes=['list','bar']){
    const labels={list:'Liste',bar:'Barres',treemap:'Treemap'};
    return `<div class="obs-view-toggle" role="group" aria-label="Mode d’affichage">${modes.map(m=>`<button type="button" class="${view===m?'is-active':''}" data-overview-view="${kind}" data-view="${m}" title="${labels[m]}">${m==='list'?'☷':m==='bar'?'▥':'▦'}</button>`).join('')}</div>`;
  }
  function tagTreemap(items,kind,max=15){
    const top=items.slice(0,max),total=top.reduce((a,x)=>a+x.value,0)||1;
    if(!top.length)return '<div class="obs-empty">Aucune information renseignée.</div>';
    return `<div class="obs-mini-treemap">${top.map((x,i)=>`<button type="button" data-tag-filter="${kind}" data-tag-value="${attr(x.name)}" style="--share:${Math.max(1,100*x.value/total)};--rank:${i}"><span>${escLines(x.name)}</span><b>${fmt(x.value)}</b></button>`).join('')}</div>`;
  }
  function overviewTagList(items,kind,pageKey){
    const model=paged(items,state[pageKey],15);state[pageKey]=model.page;
    return `<div class="obs-compact-list">${model.items.map(x=>`<button type="button" class="obs-compact-list-row" data-tag-filter="${kind}" data-tag-value="${attr(x.name)}"><span title="${attr(x.name)}">${escLines(x.name)}</span><b>${fmt(x.value)}</b></button>`).join('')}</div>${paginationHtml(`overview-${kind}`,model)}`;
  }
  function overviewTagWidget(ops,kind){
    const items=engine.aggregateTags(ops,kind),view=kind==='mention'?state.overviewMentionView:state.overviewPerformanceView,pageKey=kind==='mention'?'overviewMentionPage':'overviewPerformancePage';
    if(!items.length)return '<div class="obs-empty">Aucune information renseignée.</div>';
    if(view==='bar'){
      const top=items.slice(0,5),mx=Math.max(1,...top.map(x=>x.value)),total=items.reduce((s,x)=>s+(Number(x.value)||0),0)||1;
      return `<div class="obs-bars obs-bars-visual">${top.map((x,index)=>`<button class="obs-bar-row obs-bar-row-visual" type="button" data-tag-filter="${kind}" data-tag-value="${attr(x.name)}"><span class="obs-bar-label"><i>${index+1}</i><b title="${attr(x.name)}">${escLines(x.name)}</b></span><span class="obs-bar-track"><i class="obs-bar-fill" style="width:${Math.max(2,100*x.value/mx).toFixed(1)}%"></i></span><strong><b>${fmt(x.value)}</b><small>${fmt(pct(x.value,total),1)} %</small></strong></button>`).join('')}</div>`;
    }
    if(view==='treemap')return tagTreemap(items,kind,15);
    return overviewTagList(items,kind,pageKey);
  }

  // V6.45 : surfaces (colonne « Total surface »), logement individuel / collectif, labels par année et par région.
  function surfaceNote(ops){const n=ops.filter(o=>Number(o.surface)>0).length;return n===ops.length?'toutes opérations':`${fmt(n)} / ${fmt(ops.length)} opérations renseignées`;}
  function surfaceByReferential(ops){
    const map=new Map();ops.forEach(o=>{const v=Number(o.surface)||0;if(v<=0)return;const name=String(o.referential||'Non précisé').trim()||'Non précisé',k=norm(name);if(!map.has(k))map.set(k,{name,value:0,ops:0});const x=map.get(k);x.value+=v;x.ops++;});
    const items=[...map.values()].sort((a,b)=>b.value-a.value);
    if(!items.length)return '<div class="obs-empty">Aucune surface renseignée (colonne « Total surface »).</div>';
    return `${crossBars(items,{maxItems:8,key:'referential',labelPrefix:'Référentiel'})}<div class="obs-table-note">${items.length>8?`8 premiers référentiels sur ${fmt(items.length)} · `:''}${esc(surfaceNote(ops))}.</div>`;
  }
  function housingTypeTotals(ops){
    const kinds=[['Individuel (dont groupé)',o=>/individuel/i.test(o.programType||'')],['Collectif',o=>/^logement collectif/i.test(o.programType||'')]];
    const rows=kinds.map(([label,test])=>{const sel=ops.filter(test);return {label,ops:sel.length,buildings:sum(sel,o=>o.buildings),dwellings:sum(sel,o=>o.dwellings)};});
    const total={label:'Total',ops:rows[0].ops+rows[1].ops,buildings:rows[0].buildings+rows[1].buildings,dwellings:rows[0].dwellings+rows[1].dwellings};
    if(!total.ops)return '<div class="obs-empty">Aucune opération de logement individuel ou collectif dans la sélection.</div>';
    const others=ops.length-total.ops;
    return `<div class="obs-table-wrap"><table class="obs-table obs-housing-table"><thead><tr><th>Logement</th><th title="Opérations">Opér.</th><th title="Bâtiments">Bât.</th><th title="Logements">Lgts</th></tr></thead><tbody>${[...rows,total].map((r,i)=>`<tr class="${i===2?'is-total':''}"><td><strong>${esc(r.label)}</strong></td><td>${fmt(r.ops)}</td><td>${fmt(r.buildings)}</td><td>${fmt(r.dwellings)}</td></tr>`).join('')}</tbody></table></div>${others?`<div class="obs-table-note">${fmt(others)} opération${others>1?'s':''} d’un autre type (tertiaire, résidences gérées, non déterminé…) non comptée${others>1?'s':''} ici.</div>`:''}`;
  }
  const LABEL_STATUS_VIEWS={all:'Toutes',ongoing:'En cours',compliant:'Certifiées'};
  const LABEL_OTHER='Autres labels',LABEL_OTHER_COLOR='#c9d6cf';
  // Déclinaison de verts, foncé et clair en alternance pour séparer les segments voisins.
  const LABEL_GREENS=['#06402b','#8fd4ad','#1e985f','#cdebd8','#2f5d46','#5cbf8a','#0b6b45','#b0dcc0'];
  function labelStatusScope(ops){const v=state.labelStatusView;return v==='compliant'?ops.filter(o=>o.status==='compliant'):v==='ongoing'?ops.filter(o=>o.status!=='compliant'&&o.status!=='proposal'):ops;}
  // Avec une recherche, seules les mentions qui y répondent (« biosourcé 2024 » → 1er, 2e, 3e niveau) ; sinon toutes (BEE+, BEE, BBCA…).
  function mentionMatchesSearch(name){const alts=searchAlternatives();if(!alts.length)return true;const seg=searchTokens(name);return alts.some(a=>a.words.every(w=>searchHit(seg,w)));}
  // V6.47 : regroupement des labels. Automatique : « Avec / Sans dérogation de points » fusionnés (désactivable).
  // Personnalisé : groupes nommés (ex. « Label biosourcé 2024 1er niveau »), mémorisés dans ce navigateur.
  const LABEL_GROUPS_KEY='newosb.labelGroups.v1',LABEL_MERGE_KEY='newosb.labelMergeDerogation';
  let labelUserGroups=(()=>{try{const g=JSON.parse(localStorage.getItem(LABEL_GROUPS_KEY)||'[]');return Array.isArray(g)?g.filter(x=>x&&x.name&&Array.isArray(x.members)):[];}catch{return [];}})();
  function saveLabelUserGroups(){try{localStorage.setItem(LABEL_GROUPS_KEY,JSON.stringify(labelUserGroups));}catch{}}
  const isNoLabel=m=>/^sans\s+mention$/i.test(String(m||'').trim());
  function labelBaseName(m){
    const t=String(m||'').replace(/\s+/g,' ').trim();
    return state.labelMergeDerogation?t.replace(/\s*[-–,(]?\s*\b(?:avec|sans)\s+d[ée]rogations?\b(?:\s+(?:de|des|aux?)\s+(?:seuils?\s+(?:de\s+)?)?points?)?\)?/gi,'').replace(/\s{2,}/g,' ').trim()||t:t;
  }
  function labelGroupOf(m){const b=labelBaseName(m),k=norm(b),g=labelUserGroups.find(g=>g.members.includes(k));return g?g.name:b;}
  function labelSeries(ops){
    const searched=!!searchAlternatives().length;
    const labelsOf=(o,filter)=>[...new Set(cachedOperationTags(o,'mention').filter(m=>!isNoLabel(m)&&(!filter||mentionMatchesSearch(m)||mentionMatchesSearch(labelGroupOf(m)))).map(labelGroupOf))];
    const rank=filter=>{const c=new Map();ops.forEach(o=>labelsOf(o,filter).forEach(n=>c.set(n,(c.get(n)||0)+1)));return [...c.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')).map(([n])=>n);};
    let filter=searched,pick=rank(filter);if(filter&&!pick.length){filter=false;pick=rank(false);}
    const top=new Set(pick.slice(0,8)),names=[...top,...(pick.length>8?[LABEL_OTHER]:[])];
    // Couleur liée au label (rang dans toute la sélection), stable quand on passe de « Toutes » à « Certifiées ».
    const color=n=>n===LABEL_OTHER?LABEL_OTHER_COLOR:LABEL_GREENS[Math.max(0,names.indexOf(n))%LABEL_GREENS.length];
    return {names,color,searched:filter,of:o=>[...new Set(labelsOf(o,filter).map(n=>top.has(n)?n:LABEL_OTHER))]};
  }
  // Panneau « Regrouper » : cases à cocher sur les labels (après regroupement automatique) + nom du groupe.
  function labelGroupPanel(ops){
    if(!state.labelGroupsOpen)return '';
    const filterOn=!!searchAlternatives().length,counts=new Map();
    ops.forEach(o=>new Set(cachedOperationTags(o,'mention').filter(m=>!isNoLabel(m)).map(labelBaseName)).forEach(b=>{const k=norm(b);if(!counts.has(k))counts.set(k,{key:k,name:b,value:0,hit:false});const x=counts.get(k);x.value++;if(mentionMatchesSearch(b))x.hit=true;}));
    let items=[...counts.values()];if(filterOn&&items.some(x=>x.hit))items=items.filter(x=>x.hit);
    items.sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name,'fr'));
    const groupOfKey=k=>labelUserGroups.find(g=>g.members.includes(k))?.name||'';
    return `<div class="obs-label-groups" data-label-group-panel>
      <label class="obs-label-merge"><input type="checkbox" data-label-merge-derog ${state.labelMergeDerogation?'checked':''}><span>Regrouper automatiquement « avec » et « sans dérogation de points »</span></label>
      ${labelUserGroups.length?`<div class="obs-label-group-chips"><b>Groupes :</b>${labelUserGroups.map((g,i)=>`<span class="obs-label-group-chip">${esc(g.name)} <small>(${fmt(g.members.length)} label${g.members.length>1?'s':''})</small><button type="button" data-label-group-delete="${i}" title="Supprimer ce groupe" aria-label="Supprimer le groupe ${attr(g.name)}">✕</button></span>`).join('')}</div>`:''}
      <div class="obs-label-group-list">${items.length?items.map(x=>{const g=groupOfKey(x.key);return `<label><input type="checkbox" data-label-group-pick value="${attr(x.key)}" data-label-name="${attr(x.name)}"><span>${esc(x.name)}</span><small>${fmt(x.value)}${g?` · groupe « ${esc(g)} »`:''}</small></label>`;}).join(''):'<div class="obs-empty">Aucun label dans la sélection.</div>'}</div>
      <div class="obs-label-group-form"><input type="text" data-label-group-name placeholder="Nom du groupe, ex. Label biosourcé 2024 1er niveau" maxlength="80"><button type="button" class="btn" data-label-group-create>Regrouper les labels cochés</button></div>
      <small class="obs-label-group-help">Coche au moins deux labels puis donne un nom : ils sont comptés ensemble dans les graphiques Labels (Certification et Territoires). Réglage mémorisé dans ce navigateur.</small>
    </div>`;
  }
  function labelGroupsButton(){return `<button type="button" class="obs-card-action ${state.labelGroupsOpen?'is-active':''}" data-label-groups-toggle aria-expanded="${!!state.labelGroupsOpen}">Regrouper${labelUserGroups.length?` (${fmt(labelUserGroups.length)})`:''}</button>`;}
  function toastMessage(text){const t=document.getElementById('toast');if(!t)return;t.textContent=text;t.classList.add('is-visible');setTimeout(()=>t.classList.remove('is-visible'),3200);}
  function createLabelGroup(panel){
    const picks=[...panel.querySelectorAll('[data-label-group-pick]:checked')];
    if(picks.length<2){toastMessage('Coche au moins deux labels à regrouper.');return;}
    const name=String(panel.querySelector('[data-label-group-name]')?.value||'').trim()||picks[0].dataset.labelName;
    const members=picks.map(p=>p.value);
    labelUserGroups=labelUserGroups.map(g=>({...g,members:g.members.filter(k=>!members.includes(k))})).filter(g=>g.members.length);
    const same=labelUserGroups.find(g=>norm(g.name)===norm(name));
    if(same)same.members=[...new Set([...same.members,...members])];else labelUserGroups.push({name,members});
    saveLabelUserGroups();preserveUiScroll(()=>renderPage());
  }
  function labelGroups(ops,groupOf,series){
    const map=new Map();ops.forEach(o=>{const g=groupOf(o),ls=g?series.of(o):[];if(!ls.length)return;if(!map.has(g))map.set(g,new Map());const m=map.get(g);ls.forEach(l=>m.set(l,(m.get(l)||0)+1));});
    return [...map.entries()].map(([name,m])=>({name,m,total:[...m.values()].reduce((a,b)=>a+b,0)}));
  }
  function labelChartTitle(series,by){return `${series.searched?`Labels « ${esc(String(state.search).trim())} »`:'Labels et mentions'} par ${by}`;}
  function labelStatusToggle(){return `<div class="obs-view-toggle obs-label-status" role="group" aria-label="Avancement des opérations">${Object.entries(LABEL_STATUS_VIEWS).map(([k,l])=>`<button type="button" class="${state.labelStatusView===k?'is-active':''}" data-label-status="${k}" aria-pressed="${state.labelStatusView===k}">${l}</button>`).join('')}</div>`;}
  function labelLegend(series,shown){return `<div class="obs-status-year-legend">${series.names.filter(n=>shown.has(n)).map(n=>`<span><i style="background:${series.color(n)}"></i>${esc(n)}</span>`).join('')}</div><div class="obs-table-note">Une opération qui porte plusieurs labels compte dans chacun.${state.labelStatusView==='ongoing'?' En cours : hors propositions commerciales.':''}</div>`;}
  // V6.47 : nombre d'opérations écrit dans chaque segment assez grand (hauteur utile ≈ 210 px ; largeur ≥ 4 % de la plus longue barre).
  const LABEL_SEG_PX=210,LABEL_LIGHT=new Set(['#8fd4ad','#cdebd8','#5cbf8a','#b0dcc0','#c9d6cf']);
  function labelInk(color){return LABEL_LIGHT.has(color)?'#06402b':'#fff';}
  function labelSegTitle(group,n,v){return `${group} · ${n} : ${fmt(v)} opération${v>1?'s':''}`;}
  function labelYearCard(ops){
    const series=labelSeries(ops),groups=labelGroups(labelStatusScope(ops),o=>isYear(o.createdYear)?String(o.createdYear):'',series).sort((a,b)=>Number(a.name)-Number(b.name));
    const mx=Math.max(1,...groups.map(g=>g.total)),shown=new Set(groups.flatMap(g=>[...g.m.keys()]));
    const body=groups.length?`<div class="obs-status-year-chart obs-label-year-chart">${groups.map(g=>`<div class="obs-status-year-col"><div class="obs-status-year-stack" style="height:${Math.max(10,100*g.total/mx)}%">${series.names.map(n=>{const v=g.m.get(n)||0;return v?`<span style="height:${100*v/g.total}%;--status-color:${series.color(n)};--seg-ink:${labelInk(series.color(n))}" title="${attr(labelSegTitle(g.name,n,v))}">${LABEL_SEG_PX*v/mx>=14?fmt(v):''}</span>`:'';}).join('')}</div><strong>${fmt(g.total)}</strong><span>${esc(g.name)}</span></div>`).join('')}</div>${labelLegend(series,shown)}`:'<div class="obs-empty">Aucun label renseigné avec une année de création pour cette sélection.</div>';
    return `<article class="obs-card obs-label-chart-card"><div class="obs-card-head"><div><span>LABELS</span><h2>${labelChartTitle(series,'année de création')}</h2></div><div class="obs-card-head-tools">${labelGroupsButton()}${labelStatusToggle()}</div></div>${labelGroupPanel(ops)}${body}</article>`;
  }
  function labelRegionCard(ops){
    const series=labelSeries(ops),groups=labelGroups(labelStatusScope(ops),o=>operationRegion(o),series).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'fr'));
    const mx=Math.max(1,...groups.map(g=>g.total)),shown=new Set(groups.flatMap(g=>[...g.m.keys()]));
    const body=groups.length?`<div class="obs-hstack">${groups.map(g=>`<div class="obs-hstack-row"><b title="${attr(g.name)}">${esc(g.name)}</b><div class="obs-hstack-track"><div class="obs-hstack-bar" style="width:${Math.max(1,100*g.total/mx).toFixed(1)}%">${series.names.map(n=>{const v=g.m.get(n)||0;return v?`<span style="flex:${v};background:${series.color(n)};color:${labelInk(series.color(n))}" title="${attr(labelSegTitle(g.name,n,v))}">${v/mx>=.04?fmt(v):''}</span>`:'';}).join('')}</div></div><strong>${fmt(g.total)}</strong></div>`).join('')}</div>${labelLegend(series,shown)}`:'<div class="obs-empty">Aucun label renseigné pour cette sélection.</div>';
    return `<article class="obs-card obs-label-chart-card"><div class="obs-card-head"><div><span>LABELS</span><h2>${labelChartTitle(series,'région')}</h2></div><div class="obs-card-head-tools">${labelGroupsButton()}${labelStatusToggle()}</div></div>${labelGroupPanel(ops)}${body}</article>`;
  }

  function lostAbandonedNotice(){
    const excluded=filteredExcludedOperations();
    if(!excluded.length)return '';
    const nonStarted=excluded.filter(o=>o.status==='notStarted').length;
    const byStage=countBy(excluded,o=>operationAffairStage(o)||'Perdu / abandonné').slice(0,4);
    const byYear=countBy(excluded,o=>String(o.createdYear||'Année de création non renseignée')).sort((a,b)=>{const an=Number(a.name),bn=Number(b.name);if(Number.isFinite(an)&&Number.isFinite(bn))return an-bn;return String(a.name).localeCompare(String(b.name),'fr');}).slice(0,8);
    const stageText=byStage.map(x=>`${x.name} : ${fmt(x.value)}`).join(' · ');
    const yearText=byYear.map(x=>`${x.name} : ${fmt(x.value)}`).join(' · ');
    return `<div class="obs-excluded-projects"><div><i>!</i><strong>${fmt(excluded.length)} projet${excluded.length>1?'s':''} perdu${excluded.length>1?'s':''} / abandonné${excluded.length>1?'s':''} exclu${excluded.length>1?'s':''} des statistiques</strong><span>Détection via <b>Statut</b>${nonStarted?` · dont ${fmt(nonStarted)} classé${nonStarted>1?'s':''} « Non démarré » côté évaluation`:''}.</span></div><small>${esc(stageText)}${yearText?` · ${esc(yearText)}`:''}</small></div>`;
  }

  function renderOverview(){
    const ops=filteredOperations();
    const deps=countBy(ops,o=>departmentName(o.department));
    const moas=countBy(ops,o=>o.moa);
    return `${pageHead('overview')}${kpis(ops)}${keywordCard()}${overviewMapCard(ops)}
      <div class="obs-grid-2">
        <article class="obs-card"><div class="obs-card-head"><div><span>SURFACES</span><h2>Répartition des surfaces par référentiel</h2></div><small>m² cumulés · clique pour filtrer</small></div>${surfaceByReferential(ops)}</article>
        <article class="obs-card"><div class="obs-card-head"><div><span>LOGEMENT</span><h2>Bâtiments et logements par type</h2></div><small>Type de programme calculé</small></div>${housingTypeTotals(ops)}</article>
      </div>
      <div class="obs-grid-2">
        <article class="obs-card"><div class="obs-card-head"><div><span>DYNAMIQUE</span><h2>Évolution des projets</h2></div><div class="obs-evolution-head-tools"><small>Une courbe par référentiel · clique sur une année ou la légende pour filtrer · clique sur « Total général » dans la légende pour l’afficher/masquer</small></div></div><div class="obs-chart">${evolutionSvg(ops,state.overviewShowTotal)}</div>${lostAbandonedNotice()}</article>
        <article class="obs-card obs-territory-unit-card"><div class="obs-card-head"><div><span>TERRITOIRES</span><h2>${state.territoryUnit==='city'?'Villes':'Départements'} les plus représentés</h2></div><button class="obs-card-action" data-page-link="territories">Explorer</button></div><div class="obs-territory-unit-row">${territoryUnitToggle()}</div>${state.territoryUnit==='city'?cityBars(ops,8):topBars(deps,8,'departmentName')}</article>
      </div>
      <article class="obs-card" style="margin-bottom:12px"><div class="obs-card-head"><div><span>CERTIFICATION</span><h2>Avancement</h2></div><button class="obs-card-action" data-page-link="certification">Voir le détail</button></div>${tunnel(ops,{exits:filteredExcludedOperations()})}</article>
      <div class="obs-grid-3">
        <article class="obs-card"><div class="obs-card-head"><div><span>ACTEURS</span><h2>Principaux maîtres d’ouvrage</h2></div><button class="obs-card-action" data-page-link="stakeholders">Tous</button></div>${topBars(moas,7,'moa')}</article>
        <article class="obs-card"><div class="obs-card-head"><div><span>MENTIONS</span><h2>Labels et mentions</h2></div>${compactViewToggle('mention',state.overviewMentionView,['list','bar','treemap'])}</div>${overviewTagWidget(ops,'mention')}</article>
        <article class="obs-card"><div class="obs-card-head"><div><span>PERFORMANCES</span><h2>Niveaux déclarés</h2></div>${compactViewToggle('performance',state.overviewPerformanceView,['list','bar','treemap'])}</div>${overviewTagWidget(ops,'performance')}</article>
      </div>`;
  }

  // V6.54 : carte de tous les projets géolocalisés de la sélection (Vue d'ensemble) + fiche résumé.
  // V6.62 : fond de carte Plan IGN v2 (Géoplateforme : gratuit, sans clé, noms des villes et communes) avec Leaflet ;
  // OpenStreetMap en secours. Les serveurs de tuiles ne reçoivent que des numéros de tuiles (zoom / x / y), jamais une donnée
  // projet ; geo.api.gouv.fr n'est appelée qu'avec un code département. Rien n'est écrit dans localStorage / sessionStorage.
  const OV_TILES={
    ign:{url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',attribution:'© IGN – Géoplateforme (Plan IGN v2)',maxZoom:19},
    osm:{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:'© contributeurs OpenStreetMap',maxZoom:19}
  };
  const OV_FRANCE=[[41.3,-5.2],[51.15,9.6]];
  const OV_ANON_MAXZOOM=12, OV_CLUSTER_PX=18;
  const ovCommuneLists=new Map();
  let ovMapModel=null, ovMap=null, ovTileSource='ign';
  function ovAnon(){return !!privacy()?.enabled?.();}
  function overviewMapCard(ops){
    const anon=ovAnon();
    const statuses=countBy(ops,o=>o.status||'unknown');
    const detail=String(state.ovPdfDetail??'1');
    return `<article class="obs-card obs-ovmap-card"><div class="obs-card-head"><div><span>CARTE</span><h2>Projets géolocalisés de la sélection</h2></div><div class="obs-card-head-tools"><small data-ovmap-count>Localisation en cours…</small><label class="obs-ovmap-pdf-detail" title="Netteté de la carte dans le PDF : ×2 et ×4 gardent les noms lisibles quand on zoome dans le PDF (fichier plus lourd)"><span>Netteté PDF</span><select data-ovmap-pdf-detail><option value="0" ${detail==='0'?'selected':''}>×1</option><option value="1" ${detail==='1'?'selected':''}>×2</option><option value="2" ${detail==='2'?'selected':''}>×4</option></select></label><button type="button" class="obs-card-action" data-ovmap-pdf title="PDF de la vue affichée : carte zoomable, pastilles cliquables vers la fiche de chaque projet">Exporter en PDF</button><button class="obs-card-action" data-page-link="territories">Explorer</button></div></div>
      <div class="obs-ovmap-wrap"><div id="obsOverviewMap" class="obs-ovmap" data-anon="${anon?'1':'0'}"><div class="obs-map-loading">Chargement du fond de carte…</div></div>
      <div class="obs-ovmap-zoom" role="group" aria-label="Zoom de la carte"><button type="button" data-ovmap-zoom="in" aria-label="Zoomer">+</button><button type="button" data-ovmap-zoom="out" aria-label="Dézoomer">−</button><button type="button" data-ovmap-zoom="reset" aria-label="Recentrer la carte">⤢</button></div>
      <aside class="obs-ovmap-panel" data-ovmap-panel hidden role="dialog" aria-label="Fiche résumé du projet"></aside></div>
      <div class="obs-ovmap-legend">${statuses.map(x=>`<button type="button" class="${activeCross('status',x.name)?'is-active':''}" ${crossAttrs('status',x.name,`Avancement : ${STATUS_LABELS[x.name]||x.name}`)}><i style="background:${STATUS_COLORS[x.name]||'#9AA8A2'}"></i>${esc(STATUS_LABELS[x.name]||x.name)} <small>${fmt(x.value)}</small></button>`).join('')}<span class="obs-ovmap-key"><i class="precise"></i>position précise</span><span class="obs-ovmap-key"><i class="approx"></i>position approximative (${anon?'commune ou département':'commune'})</span></div>
      <p class="obs-ovmap-note" data-ovmap-note></p></article>`;
  }
  function ovDepFromInsee(insee){const s=String(insee||'').toUpperCase();return /^97/.test(s)?s.slice(0,3):s.slice(0,2);}
  function ovCommunes(dep){
    if(!ovCommuneLists.has(dep))ovCommuneLists.set(dep,fetchGeoJson(`https://geo.api.gouv.fr/departements/${encodeURIComponent(dep)}/communes?fields=nom,code,centre&format=json`).then(list=>{const byCode=new Map(),byName=new Map();(list||[]).forEach(c=>{const xy=c?.centre?.coordinates;if(!Array.isArray(xy))return;const v={lon:Number(xy[0]),lat:Number(xy[1]),name:c.nom};byCode.set(String(c.code).toUpperCase(),v);const k=norm(c.nom);if(!byName.has(k))byName.set(k,v);});return {byCode,byName};}).catch(err=>{console.warn('NEWOSB communes du département',dep,err);ovCommuneLists.delete(dep);return null;}));
    return ovCommuneLists.get(dep);
  }
  async function ovLimit(items,n,fn){const out=[];let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]);}}));return out;}
  // Centre approximatif d'un département (moyenne des sommets du contour), pour le mode anonymisé.
  function ovDepCentres(geo){const out=new Map();(geo?.features||[]).forEach(f=>{let sx=0,sy=0,n=0;const walk=a=>{if(typeof a?.[0]==='number'){sx+=a[0];sy+=a[1];n++;}else(a||[]).forEach(walk);};walk(f?.geometry?.coordinates);if(n)out.set(featureCode(f),[sy/n,sx/n]);});return out;}
  async function hydrateOverviewMap(token){
    const host=document.getElementById('obsOverviewMap'); if(!host)return;
    const alive=()=>token===state.renderToken&&host.isConnected, anon=host.dataset.anon==='1', card=host.closest('.obs-ovmap-card');
    if(!window.L){host.innerHTML='<div class="obs-empty">Fond de carte indisponible (bibliothèque Leaflet non chargée).</div>';return;}
    const projects=filteredOperations(), plan=core.geoPlan(projects,{anonymized:anon});
    try{
      const depCentres=plan.some(p=>p.kind==='department')&&engine.getDepartmentGeoJSON?ovDepCentres(await engine.getDepartmentGeoJSON()):new Map(); if(!alive())return;
      const deps=uniq(plan.filter(p=>p.kind==='commune').map(p=>p.insee?ovDepFromInsee(p.insee):p.department).filter(Boolean));
      const lists=new Map(); await ovLimit(deps,6,async d=>lists.set(d,await ovCommunes(d))); if(!alive())return;
      const points=[],missing=[];
      plan.forEach(p=>{
        let ll=null,approx=true,where='';
        if(p.kind==='precise'){ll=[p.lat,p.lon];approx=false;}
        else if(p.kind==='commune'){const dep=p.insee?ovDepFromInsee(p.insee):p.department,l=lists.get(dep),c=p.insee?l?.byCode.get(p.insee):l?.byName.get(norm(p.city));if(c){ll=[c.lat,c.lon];where='commune';}}
        else if(p.kind==='department'&&depCentres.get(p.department)){ll=depCentres.get(p.department);where='département';}
        if(ll&&Number.isFinite(ll[0])&&Number.isFinite(ll[1])){points.push({op:p.op,lat:ll[0],lon:ll[1],approx,where:where||'précise'});return;}
        missing.push({op:p.op,reason:p.kind==='none'?'ni coordonnées ni code INSEE':p.kind==='commune'?'commune introuvable':'département inconnu'});
      });
      ovMapModel={points,missing,anon,total:projects.length};
      if(ovMap){try{ovMap.remove();}catch{}ovMap=null;}
      host.innerHTML='';
      const map=L.map(host,{zoomControl:false,minZoom:3,maxZoom:anon?OV_ANON_MAXZOOM:18,zoomSnap:.5,zoomDelta:.5,wheelPxPerZoomLevel:90,keyboard:false});
      ovMap=map;
      map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
      ovAddTiles(map);
      map.getContainer().setAttribute('aria-label',`Carte : ${points.length} projets géolocalisés sur ${projects.length}`);
      const v=state.ovMapView; if(v&&Number.isFinite(v.lat))map.setView([v.lat,v.lng],Math.min(v.zoom,map.getMaxZoom()),{animate:false}); else ovFitAll(map,false);
      map.on('moveend',()=>{const c=map.getCenter();state.ovMapView={lat:c.lat,lng:c.lng,zoom:map.getZoom()};});
      map.on('zoomend',()=>ovDrawPoints());
      ovDrawPoints();
      const precise=points.filter(p=>!p.approx).length,n=points.length;
      const countEl=card?.querySelector('[data-ovmap-count]');if(countEl)countEl.innerHTML=`${fmt(n)} projet${n>1?'s':''} géolocalisé${n>1?'s':''} sur ${fmt(projects.length)}${n&&n<MIN_SAMPLE?` · <b class="obs-low-sample">⚠ échantillon faible</b>`:''}`;
      const note=card?.querySelector('[data-ovmap-note]');if(note)note.innerHTML=`${fmt(precise)} position${precise>1?'s':''} précise${precise>1?'s':''} · ${fmt(n-precise)} position${n-precise>1?'s':''} approximative${n-precise>1?'s':''} (${anon?'commune, ou département quand la commune compte moins de 5 projets':'commune'})${missing.length?` · <button type="button" class="obs-link-btn" data-ovmap-missing>${fmt(missing.length)} projet${missing.length>1?'s':''} non localisé${missing.length>1?'s':''} (voir la liste)</button>`:''}${anon?` · mode anonymisé : aucune adresse ni coordonnée exacte, zoom limité au niveau ${OV_ANON_MAXZOOM}`:''}`;
      if(state.ovMapOpenCode){const hit=[...points,...missing].find(p=>String(p.op.code)===state.ovMapOpenCode);if(hit)ovPanel(ovSummaryHtml(hit.op),state.ovMapOpenCode,false);else state.ovMapOpenCode='';}
    }catch(err){console.warn('NEWOSB carte Vue d’ensemble',err);if(alive())host.innerHTML='<div class="obs-empty">Fond de carte indisponible.</div>';}
  }
  // Plan IGN d'abord ; si aucune tuile ne se charge (service indisponible), bascule sur OpenStreetMap.
  function ovAddTiles(map){
    const src=OV_TILES[ovTileSource];
    const layer=L.tileLayer(src.url,{attribution:src.attribution,maxNativeZoom:src.maxZoom,maxZoom:19,crossOrigin:'anonymous'}).addTo(map);
    let loaded=0,errors=0;
    layer.on('tileload',()=>{loaded++;});
    layer.on('tileerror',()=>{errors++;if(ovTileSource==='ign'&&!loaded&&errors>=4){ovTileSource='osm';map.removeLayer(layer);ovAddTiles(map);}});
    map._ovTiles=layer;
  }
  function ovFitAll(map=ovMap,animate=true){
    if(!map)return;const pts=ovMapModel?.points||[];
    if(pts.length)map.fitBounds(L.latLngBounds(pts.map(p=>[p.lat,p.lon])),{padding:[36,36],maxZoom:Math.min(12,map.getMaxZoom()),animate});
    else map.fitBounds(OV_FRANCE,{animate});
  }
  function ovClusters(map=ovMap){
    const pts=(ovMapModel?.points||[]).map(p=>{const q=map.latLngToLayerPoint([p.lat,p.lon]);return {...p,x:q.x,y:q.y};});
    return core.clusterPoints(pts,OV_CLUSTER_PX).map(c=>({...c,latlng:map.layerPointToLatLng([c.x,c.y])}));
  }
  function ovDrawPoints(){
    const map=ovMap;if(!map||!ovMapModel)return;
    if(map._ovLayer)map._ovLayer.remove();
    const layer=L.layerGroup().addTo(map);map._ovLayer=layer;
    const clusters=ovClusters(map);map._ovClusters=clusters;
    clusters.forEach((c,i)=>{
      let html,size;
      if(c.items.length===1){const p=c.items[0],code=String(p.op.code||'');size=14;
        html=`<span class="obs-ovmap-pt ${p.approx?'is-approx':''}" style="--pt:${STATUS_COLORS[p.op.status]||'#9AA8A2'}" data-ovmap-op="${attr(code)}" tabindex="0" role="button" aria-label="${attr(`Projet ${code}${ovMapModel.anon?'':` · ${p.op.name||''}`} · ${STATUS_LABELS[p.op.status]||''}${p.approx?' · position approximative':''}`)}" title="${attr(`${code}${ovMapModel.anon?'':` · ${p.op.name||''}`}${p.approx?` · position approximative (${p.where})`:''}`)}"></span>`;
        L.marker([p.lat,p.lon],{icon:L.divIcon({className:'obs-ovmap-icon',html,iconSize:[size,size],iconAnchor:[size/2,size/2]}),keyboard:false}).addTo(layer);
        return;}
      const n=c.items.length;size=Math.round(24+Math.min(18,Math.sqrt(n)*3));
      html=`<span class="obs-ovmap-cluster" data-ovmap-cluster="${i}" tabindex="0" role="button" aria-label="${attr(`${n} projets regroupés : cliquer pour zoomer ou lister`)}" title="${attr(`${n} projets regroupés`)}">${fmt(n)}</span>`;
      L.marker(c.latlng,{icon:L.divIcon({className:'obs-ovmap-icon',html,iconSize:[size,size],iconAnchor:[size/2,size/2]}),keyboard:false,zIndexOffset:500}).addTo(layer);
    });
  }
  // V6.62 : export PDF de la vue affichée. Le fond est redessiné à partir des tuiles à 1, 2 ou 4 fois la résolution de l'écran
  // (noms lisibles en zoomant dans le PDF) ; les pastilles sont dessinées en vecteur (nettes à tout zoom) et chacune est un
  // lien vers la fiche du projet en annexe (et retour vers la carte). Mode anonymisé : codes pseudonymisés, ni nom ni adresse.
  let ovPdfLib=null;
  function ovLoadPdfLib(){
    if(window.jspdf?.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
    if(!ovPdfLib)ovPdfLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src='jspdf.umd.min.js?v=2.5.2';s.onload=()=>window.jspdf?.jsPDF?res(window.jspdf.jsPDF):rej(new Error('jsPDF absent'));s.onerror=()=>{ovPdfLib=null;rej(new Error('jsPDF non chargé'));};document.head.appendChild(s);});
    return ovPdfLib;
  }
  // Polices standard du PDF (WinAnsi) : on remplace les rares caractères hors jeu.
  function ovPdfText(v){return String(v??'').replace(/[  ]/g,' ').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/[₀-₉]/g,c=>String(c.charCodeAt(0)-0x2080)).replace(/→/g,'->').replace(/[^\x20-\x7E -ÿ–—‘’“”•…€Œœ]/g,'');}
  function ovHexRgb(hex){const h=String(hex||'#9AA8A2').replace('#','');const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);return [(n>>16)&255,(n>>8)&255,n&255];}
  function ovLoadTile(url){return new Promise(res=>{const img=new Image();let done=false;const end=v=>{if(!done){done=true;res(v);}};img.crossOrigin='anonymous';img.onload=()=>end(img);img.onerror=()=>end(null);setTimeout(()=>end(null),15000);img.src=url;});}
  async function ovRenderBase(map,extra,progress=()=>{}){
    const size=map.getSize(),z0=map.getZoom(),src=OV_TILES[ovTileSource];
    let zt=Math.min(src.maxZoom,Math.ceil(z0)+extra);
    while(zt>Math.ceil(z0)&&size.x*2**(zt-z0)>9000)zt--;
    const s=2**(zt-z0),W=Math.round(size.x*s),H=Math.round(size.y*s);
    const o=map.project(map.containerPointToLatLng([0,0]),zt);
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#eef1ec';ctx.fillRect(0,0,W,H);
    const tiles=core.tileRange(Math.round(o.x),Math.round(o.y),W,H,zt);let failed=0,done=0;progress(0,tiles.length);
    await ovLimit(tiles,12,async t=>{const url=src.url.replace('{z}',zt).replace('{x}',t.x).replace('{y}',t.y);const img=await ovLoadTile(url)||await ovLoadTile(url);if(img)ctx.drawImage(img,t.dx,t.dy,256,256);else failed++;progress(++done,tiles.length);});
    return {canvas,failed,total:tiles.length,attribution:src.attribution};
  }
  function ovOpLines(op,p,anon){
    const where=anon?(p?.where==='commune'?prettyCityName(op.city):p?.where==='département'?departmentName(op.department):'')
      :ovAddress(op);
    const dep=op.department?`${departmentName(op.department)} (${op.department})`:'';
    const lines=[];
    lines.push(['Localisation',[where,dep&&!String(where).includes(departmentName(op.department))?dep:''].filter(Boolean).join(' · ')+(p?` — position ${p.approx?`approximative (${p.where})`:'précise'}`:' — non localisé')]);
    lines.push(['Avancement',op.rawStatus||STATUS_LABELS[op.status]||'Non renseigné']);
    const facts=[op.referential,op.nature,op.dwellings?`${fmt(op.dwellings)} logement${op.dwellings>1?'s':''}`:'',op.buildings?`${fmt(op.buildings)} bâtiment${op.buildings>1?'s':''}`:'',op.surface?`${fmt(op.surface)} m²`:''].filter(Boolean).join(' · ');
    if(facts)lines.push(['Projet',facts]);
    if(op.moa)lines.push(['Maître d’ouvrage',op.moa]);
    // Libellés combinés (lignes <br> d'une même cellule) : une entrée par ligne, sans doublon.
    const flat=list=>{const seen=new Set();return list.flatMap(t=>String(t).split('\n')).map(t=>t.trim()).filter(t=>t&&!seen.has(norm(t))&&seen.add(norm(t)));};
    const mentions=flat(cachedOperationTags(op,'mention')),perfs=flat(cachedOperationTags(op,'performance')),tags=core.columnTags(op);
    if(mentions.length)lines.push(['Mentions / labels',mentions.join(' · ')]);
    if(perfs.length)lines.push(['Performances',perfs.join(' · ')]);
    if(tags.length)lines.push(['Tags',tags.join(' · ')]);
    return lines;
  }
  // Adresse lisible : code postal seulement s'il a 5 chiffres (la colonne contient parfois un nom de personne), ville non répétée.
  function ovAddress(op){const addr=String(op.address||'').trim(),cp=/^\d{5}$/.test(String(op.postalCode||'').trim())?String(op.postalCode).trim():'',city=prettyCityName(op.city);const tail=[cp,city].filter(Boolean).join(' ');return addr&&city&&norm(addr).includes(norm(city))?addr:[addr,tail].filter(Boolean).join(', ');}
  function prettyCityName(v){return core.prettyCity?core.prettyCity(v):String(v||'');}
  async function ovExportPdf(btn){
    const map=ovMap;if(!map||!ovMapModel||btn?.disabled)return;
    const label=btn.textContent;btn.disabled=true;btn.textContent='Préparation du PDF…';
    try{
      const jsPDF=await ovLoadPdfLib();
      const extra=Math.max(0,Math.min(2,Number(state.ovPdfDetail??1)));
      const base=await ovRenderBase(map,extra,(d,n)=>{btn.textContent=`Fond de carte ${d}/${n}…`;});btn.textContent='Mise en page…';
      const anon=!!ovMapModel.anon,size=map.getSize(),clusters=ovClusters(map).map(c=>({...c,cp:map.latLngToContainerPoint(c.latlng)})).filter(c=>c.cp.x>=-4&&c.cp.y>=-4&&c.cp.x<=size.x+4&&c.cp.y<=size.y+4);
      const doc=new jsPDF({orientation:size.x>=size.y?'landscape':'portrait',unit:'mm',format:'a4',compress:true});
      const PW=doc.internal.pageSize.getWidth(),PH=doc.internal.pageSize.getHeight(),M=10;
      const T=t=>ovPdfText(t),green=[6,64,43],muted=[95,109,104];
      const today=new Date().toLocaleDateString('fr-FR');
      doc.setProperties({title:'Observatoire Prestaterre – carte des projets',creator:'Observatoire Prestaterre'});
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(...green);doc.text(T('Projets géolocalisés de la sélection'),M,M+5);
      doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...muted);
      const shown=clusters.reduce((s,c)=>s+c.items.length,0);
      doc.text(T(`${fmt(shown)} projet${shown>1?'s':''} sur cette vue · ${fmt(ovMapModel.points.length)} géolocalisé${ovMapModel.points.length>1?'s':''} sur ${fmt(ovMapModel.total)} · export du ${today}${anon?' · mode anonymisé':''}`),M,M+10);
      const scope=activeFilterScopeText();if(scope)doc.text(doc.splitTextToSize(T(`Sélection : ${scope}`),PW-2*M).slice(0,1),M,M+14);
      const top=M+17,bottom=PH-M-12,availW=PW-2*M,availH=bottom-top,k=Math.min(availW/size.x,availH/size.y),mw=size.x*k,mh=size.y*k,mx=M+(availW-mw)/2,my=top;
      doc.addImage(base.canvas.toDataURL('image/jpeg',.9),'JPEG',mx,my,mw,mh,undefined,'FAST');
      doc.setDrawColor(201,214,208);doc.setLineWidth(.2);doc.rect(mx,my,mw,mh);
      // Annexe : une section par pastille (projet seul ou groupe), dans l'ordre nord → sud puis ouest → est.
      const order=[...clusters].sort((a,b)=>a.cp.y-b.cp.y||a.cp.x-b.cp.x);
      const sections=order.map((c,i)=>({c,n:i+1,page:0,y:0}));
      const missing=ovMapModel.missing;
      doc.addPage();let page=doc.getNumberOfPages(),y=M+6;
      const header=()=>{doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(...green);doc.text(T('Fiches des projets'),M,M+4);doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...muted);const back=T('Retour à la carte');doc.textWithLink(back,PW-M-doc.getTextWidth(back),M+4,{pageNumber:1});y=M+11;};
      header();
      const ensure=h=>{if(y+h>PH-M){doc.addPage();page=doc.getNumberOfPages();header();}};
      const writeOp=(op,p)=>{
        const lines=ovOpLines(op,p,anon),wrapped=lines.map(([k,v])=>[k,doc.splitTextToSize(T(v),PW-2*M-38)]);
        const h=6+wrapped.reduce((s,[,v])=>s+v.length*3.6,0)+2;ensure(h);
        const color=ovHexRgb(STATUS_COLORS[op.status]);doc.setFillColor(...color);doc.circle(M+1.6,y-1.1,1.4,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(20,39,31);
        doc.text(T(`${op.code||'—'}${anon?'':op.name?` · ${op.name}`:''}`).slice(0,140),M+4.5,y);y+=4.6;
        doc.setFontSize(7.8);wrapped.forEach(([k,v])=>{doc.setFont('helvetica','bold');doc.setTextColor(...muted);doc.text(T(k),M+4.5,y);doc.setFont('helvetica','normal');doc.setTextColor(20,39,31);doc.text(v,M+38,y);y+=v.length*3.6;});
        y+=2.4;
      };
      sections.forEach(sec=>{
        const items=[...sec.c.items].sort((a,b)=>String(a.op.code).localeCompare(String(b.op.code),'fr'));
        const place=items.every(p=>p.where==='département')?departmentName(items[0].op.department):(countBy(items.filter(p=>p.op.city&&(!anon||p.where==='commune')),p=>prettyCityName(p.op.city))[0]?.name||departmentName(items[0].op.department));
        ensure(14);sec.page=page;
        doc.setFillColor(238,243,240);doc.rect(M,y-3.6,PW-2*M,5.4,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(...green);
        doc.text(T(`Repère ${sec.n}${place?` · ${place}`:''} · ${items.length} projet${items.length>1?'s':''}`),M+1.5,y);y+=6;
        items.forEach(p=>writeOp(p.op,p));
      });
      // Projets non localisés : liste compacte des codes (absents de la carte), 600 au plus.
      if(missing.length){ensure(14);doc.setFillColor(248,240,228);doc.rect(M,y-3.6,PW-2*M,5.4,'F');doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(120,72,0);doc.text(T(`Projets non localisés · ${fmt(missing.length)} (absents de la carte : ni coordonnées ni commune connue)`),M+1.5,y);y+=6;
        const codes=missing.slice(0,600).map(m=>String(m.op.code||'—')).join(' · ')+(missing.length>600?` … et ${fmt(missing.length-600)} autres`:'');doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(...muted);doc.splitTextToSize(T(codes),PW-2*M).forEach(line=>{ensure(3.4);doc.text(line,M,y);y+=3.2;});}
      // Retour sur la carte : pastilles vectorielles + numéro de repère + lien vers la section.
      doc.setPage(1);
      sections.forEach(sec=>{
        const {c}=sec,x=mx+c.cp.x*k,yy=my+c.cp.y*k;
        if(c.items.length===1){const p=c.items[0];doc.setFillColor(...ovHexRgb(STATUS_COLORS[p.op.status]));doc.setDrawColor(p.approx?20:255,p.approx?39:255,p.approx?31:255);doc.setLineWidth(.35);if(p.approx)doc.setLineDashPattern([.6,.45],0);doc.circle(x,yy,1.5,'FD');doc.setLineDashPattern([],0);}
        else{const r=2.2+Math.min(2.2,Math.sqrt(c.items.length)*.45);doc.setFillColor(255,255,255);doc.setDrawColor(...green);doc.setLineWidth(.45);doc.circle(x,yy,r,'FD');doc.setFont('helvetica','bold');doc.setFontSize(6.2);doc.setTextColor(...green);doc.text(String(c.items.length),x,yy+.8,{align:'center'});}
        doc.setFont('helvetica','bold');doc.setFontSize(5.2);doc.setTextColor(20,39,31);doc.text(String(sec.n),x+2.1,yy-1.6);
        const r=c.items.length>1?4.4:2.6;doc.link(x-r,yy-r,2*r,2*r,{pageNumber:sec.page});
      });
      // Légende + sources.
      let lx=M,ly=bottom+5;doc.setFontSize(7.2);
      countBy(ovMapModel.points.map(p=>p.op),o=>o.status||'unknown').forEach(x=>{const t=T(`${STATUS_LABELS[x.name]||x.name} (${x.value})`);doc.setFillColor(...ovHexRgb(STATUS_COLORS[x.name]));doc.circle(lx+1.2,ly-1,1.1,'F');doc.setFont('helvetica','normal');doc.setTextColor(20,39,31);doc.text(t,lx+3.2,ly);lx+=doc.getTextWidth(t)+8;if(lx>PW-60){lx=M;ly+=3.6;}});
      doc.setFontSize(6.6);doc.setTextColor(...muted);
      doc.text(T(`Cliquer sur une pastille ouvre la fiche du projet (repère numéroté). Pointillés : position approximative. Fond de carte : ${base.attribution}${base.failed?` (${base.failed}/${base.total} tuiles indisponibles)`:''}.`),M,PH-M+1);
      doc.save(`Observatoire_carte_projets_${new Date().toISOString().slice(0,10)}.pdf`);
      btn.textContent='PDF exporté';setTimeout(()=>{if(btn.isConnected){btn.textContent=label;}},1800);
    }catch(err){console.warn('NEWOSB export PDF carte',err);btn.textContent='Export impossible';setTimeout(()=>{if(btn.isConnected)btn.textContent=label;},2500);}
    finally{btn.disabled=false;}
  }
  // La fiche ouverte est retenue en mémoire (jamais stockée) et rouverte si la page est redessinée.
  function ovPanel(html,code='',refocus=true){const panel=document.querySelector('[data-ovmap-panel]');if(!panel)return;panel.innerHTML=`<button type="button" class="obs-ovmap-close" data-ovmap-close aria-label="Fermer">×</button>${html}`;panel.hidden=false;state.ovMapOpenCode=code;if(refocus)panel.querySelector('[data-ovmap-close]')?.focus({preventScroll:true});}
  function ovClosePanel(){state.ovMapOpenCode='';const panel=document.querySelector('[data-ovmap-panel]');if(panel&&!panel.hidden){panel.hidden=true;panel.innerHTML='';}}
  // Fiche résumé : adresse (masquée si anonymisé), avancement exact, mentions et performances, tags de la colonne TAG.
  function ovSummaryHtml(op){
    const p=ovMapModel?.points.find(x=>String(x.op.code)===String(op.code)), anon=!!ovMapModel?.anon, code=String(op.code||'');
    const addr=[op.address,[op.postalCode,op.city].filter(Boolean).join(' ')].filter(x=>String(x||'').trim()).join(', ');
    const mentions=cachedOperationTags(op,'mention'), perfs=cachedOperationTags(op,'performance'), tags=core.columnTags(op);
    const chips=list=>list.map(x=>`<span class="obs-ovmap-chip">${esc(x)}</span>`).join('');
    return `<header><span>${esc(code)}</span><h3>${anon?`Projet ${esc(code)}`:esc(op.name||code)}</h3>${anon?'<p class="obs-ovmap-masked">Adresse et nom masqués (mode anonymisé ou lien de partage).</p>':`<p>${addr?esc(addr):'Adresse non renseignée'}</p>`}${p?.approx?`<p class="obs-ovmap-approx">Position approximative (${esc(p.where)})</p>`:''}</header>
      <dl><dt>Avancement</dt><dd><i class="obs-ovmap-dot" style="background:${STATUS_COLORS[op.status]||'#9AA8A2'}"></i>${esc(op.rawStatus||STATUS_LABELS[op.status]||'Non renseigné')}</dd>
      ${mentions.length?`<dt>Mentions / labels</dt><dd>${chips(mentions)}</dd>`:''}${perfs.length?`<dt>Performances</dt><dd>${chips(perfs)}</dd>`:''}${tags.length?`<dt>Tags</dt><dd>${chips(tags)}</dd>`:''}</dl>
      <button type="button" class="obs-btn obs-btn-primary obs-ovmap-open" data-op-code="${attr(code)}">Ouvrir la fiche complète</button>`;
  }
  function ovListHtml(title,items){return `<header><h3>${esc(title)}</h3></header><ul class="obs-ovmap-list">${items.map(({op,reason})=>`<li><button type="button" class="obs-link-btn" data-ovmap-op="${attr(op.code||'')}">${esc(op.code||'—')}${ovMapModel?.anon?'':` · ${esc(op.name||'')}`}</button>${reason?`<small>${esc(reason)}</small>`:''}</li>`).join('')}</ul>`;}
  function ovHandleClick(e){
    const host=document.getElementById('obsOverviewMap'); if(!host)return false;
    if(e.target.closest('[data-ovmap-close]')){ovClosePanel();return true;}
    if(e.target.closest('[data-ovmap-pdf]')){ovExportPdf(e.target.closest('[data-ovmap-pdf]'));return true;}
    const z=e.target.closest('[data-ovmap-zoom]');if(z){const k=z.dataset.ovmapZoom;if(!ovMap)return true;if(k==='reset'){state.ovMapView=null;ovFitAll();}else if(k==='in')ovMap.zoomIn(1);else ovMap.zoomOut(1);return true;}
    if(e.target.closest('[data-ovmap-missing]')){ovPanel(ovListHtml(`${fmt(ovMapModel?.missing.length||0)} projets non localisés`,ovMapModel?.missing||[]));return true;}
    // Pastille groupée : zoom sur ses projets ; s'ils sont au même endroit (ou zoom maximal atteint), liste.
    const c=e.target.closest('[data-ovmap-cluster]');if(c&&ovMap?._ovClusters){const cl=ovMap._ovClusters[Number(c.dataset.ovmapCluster)];if(!cl)return true;const b=L.latLngBounds(cl.items.map(p=>[p.lat,p.lon])),same=b.getNorthEast().distanceTo(b.getSouthWest())<40;
      if(!same&&ovMap.getZoom()<ovMap.getMaxZoom())ovMap.fitBounds(b,{padding:[60,60],maxZoom:ovMap.getMaxZoom()});else ovPanel(ovListHtml(`${fmt(cl.items.length)} projets au même endroit`,cl.items.map(p=>({op:p.op,reason:STATUS_LABELS[p.op.status]||''}))));return true;}
    const pt=e.target.closest('[data-ovmap-op]');if(pt){const op=(ovMapModel?.points.find(p=>String(p.op.code)===pt.dataset.ovmapOp)||ovMapModel?.missing.find(p=>String(p.op.code)===pt.dataset.ovmapOp))?.op;if(op)ovPanel(ovSummaryHtml(op),String(op.code));return true;}
    if(e.target.closest('.obs-ovmap-open'))ovClosePanel();
    return false;
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const panel=document.querySelector('[data-ovmap-panel]');if(panel&&!panel.hidden){ovClosePanel();e.stopPropagation();}}else if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('[data-ovmap-op],[data-ovmap-cluster]')){e.preventDefault();ovHandleClick(e);}},true);
  document.addEventListener('pointerdown',e=>{const panel=document.querySelector('[data-ovmap-panel]');if(panel&&!panel.hidden&&!panel.contains(e.target)&&!e.target.closest?.('[data-ovmap-op],[data-ovmap-cluster],[data-ovmap-missing]'))ovClosePanel();},true);

  function renderTerritories(){
    const ops=filteredOperations();
    const regionUniverse=filteredOperations({ignoreCrossKey:'region'}), depUniverse=filteredOperations({ignoreCrossKey:'department'});
    const regions=countBy(regionUniverse,o=>operationRegion(o));
    const deps=countBy(depUniverse,o=>departmentName(o.department));
    const groupingRegion=!state.mapFocusRegion&&!state.mapFocusDepartment&&state.mapOperationGrouping==='region';
    const summaryItems=groupingRegion?regions:deps;
    const summaryKey=groupingRegion?'region':'departmentNameProxy';
    const summaryLabel=groupingRegion?'Région':'Département';
    const layer=(key,label,icon)=>`<button type="button" class="obs-layer-toggle ${state.mapLayers[key]?'is-active':''}" data-map-layer="${key}"><span>${icon}</span>${label}</button>`;
    return `${pageHead('territories')}${analyticsToolbar()}${kpiGrid([
      {label:'Opérations',value:fmt(ops.length),note:'population croisée'},
      {label:'Logements',value:fmt(sum(ops,o=>o.dwellings)),note:'total sélectionné'},
      {label:'Régions',value:fmt(uniq(ops.map(o=>operationRegion(o))).length),note:'territoires représentés'},
      {label:'Départements',value:fmt(uniq(ops.map(o=>o.department)).length),note:'départements représentés'}
    ])}
    <div class="obs-grid-map obs-grid-map-focus">
      <article class="obs-card obs-map-card"><div class="obs-card-head obs-map-head"><div><span>CARTE TERRITORIALE</span><h2>Répartition des projets</h2></div><div class="obs-map-head-actions"><small>${state.mapFocusDepartment?`Département : ${esc(departmentName(state.mapFocusDepartment))} (${esc(state.mapFocusDepartment)}) · opérations par commune`:state.mapFocusRegion?`Région : ${esc(state.mapFocusRegion)} · clique sur un département pour zoomer`:'Clique sur une région pour zoomer · sur une pastille pour la liste des opérations'}</small>${state.mapFocusDepartment?'<button type="button" class="obs-card-action" data-map-back-region="1">← Région</button>':''}${state.mapFocusRegion||state.mapFocusDepartment?'<button type="button" class="obs-card-action" data-map-reset-region="1">← Retour France</button>':''}<button type="button" class="obs-card-action obs-map-fullscreen-btn" data-map-fullscreen="1">⛶ Plein écran</button></div></div>
        <div class="obs-map-basemapbar"><b>Regrouper les opérations</b><label class="obs-map-group-switch ${state.mapFocusRegion||state.mapFocusDepartment?'is-locked':''}"><span>Département</span><input type="checkbox" data-map-grouping-toggle="1" ${groupingRegion?'checked':''} ${state.mapFocusRegion||state.mapFocusDepartment?'disabled':''}><i></i><span>Région</span></label></div>
        <div class="obs-map-layerbar"><b>Couches</b>${layer('regions','Régions','▱')}${layer('departments','Départements','▦')}${layer('intercommunalities','Intercommunalités','◎')}${layer('operations',`Opérations · ${groupingRegion?'région':'département'}`,'●')}${layer('zoning','Zonage 1·2·3','◫')}</div>
        <div id="obsTerritoryMap" class="obs-map-stage"><div class="obs-map-loading">Chargement du fond de carte…</div></div>
      </article>
      <article class="obs-card obs-territory-summary"><div class="obs-card-head"><div><span>${groupingRegion?'RÉGIONS':'DÉPARTEMENTS'}</span><h2>${state.mapFocusRegion?`Départements de ${esc(state.mapFocusRegion)}`:(groupingRegion?'Régions':'Départements')+' les plus représentés'}</h2></div><small>15 lignes maximum</small></div>${pagedCrossBars(summaryItems,{pageKey:'territorySummaryPage',pageKind:'territory-summary',pageSize:15,key:summaryKey,labelPrefix:summaryLabel})}</article>
    </div>
    ${labelRegionCard(ops)}
    <article class="obs-card"><div class="obs-card-head"><div><span>DRILL-DOWN TERRITORIAL</span><h2>${state.territoryUnit==='city'?'Villes de la sélection':state.mapFocusRegion?`Départements de ${esc(state.mapFocusRegion)}`:'Départements de la sélection'}</h2></div><div class="obs-card-head-tools">${territoryUnitToggle()}<small>15 lignes par page</small>${tableViewToggle('territory',state.territoryTableView,['list','bar'])}</div></div>${state.territoryUnit==='city'?cityTable(ops):territoryTable(ops)}</article>`;
  }

  // V6.62 : répartition par département ou par ville (commune de la Sheet « Ville », complétée par TotalRecoll).
  function territoryUnitToggle(){const u=state.territoryUnit==='city'?'city':'department';return `<div class="obs-view-toggle obs-territory-unit" role="group" aria-label="Répartition territoriale">${[['department','Départements'],['city','Villes']].map(([k,l])=>`<button type="button" class="${u===k?'is-active':''}" data-territory-unit="${k}" aria-pressed="${u===k}">${l}</button>`).join('')}</div>`;}
  function cityItems(ops){return core.cityGroups(ops,{anonymized:ovAnon()});}
  function cityNote(items){const named=items.filter(x=>x.key),miss=items.find(x=>x.missing),merged=items.find(x=>x.merged);return `<p class="obs-territory-city-note">${fmt(named.length)} commune${named.length>1?'s':''} nommée${named.length>1?'s':''}${merged?` · ${fmt(merged.communes)} commune${merged.communes>1?'s':''} de moins de ${core.GEO_MIN_K} projets regroupée${merged.communes>1?'s':''} (mode anonymisé)`:''}${miss?` · ${fmt(miss.value)} projet${miss.value>1?'s':''} sans commune (colonne Ville vide, ni TotalRecoll)`:''}</p>`;}
  function cityBars(ops,max=8){
    const items=cityItems(ops),named=items.filter(x=>x.key),extra=items.filter(x=>!x.key);
    if(!items.length)return '<div class="obs-empty">Aucune donnée disponible pour cette sélection.</div>';
    const top=[...named.slice(0,max),...extra],peak=Math.max(1,...named.slice(0,max).map(x=>x.value)),total=items.reduce((s,x)=>s+x.value,0)||1;
    return `<div class="obs-bars obs-bars-visual">${top.map((item,index)=>{const active=item.key&&activeCross('commune',item.key);return `<button class="obs-bar-row obs-bar-row-visual ${active?'is-active':''} ${item.key?'':'is-muted'}" type="button" ${item.key?crossAttrs('commune',item.key,`Commune : ${item.name}`):'disabled'}><span class="obs-bar-label"><i>${item.key?index+1:'–'}</i><b title="${attr(item.name)}">${esc(item.name)}</b></span><span class="obs-bar-track">${item.key?`<i class="obs-bar-fill" style="width:${Math.max(2,100*item.value/peak).toFixed(1)}%"></i>`:''}</span><strong><b>${fmt(item.value)}</b><small>${fmt(pct(item.value,total),1)} %</small></strong></button>`;}).join('')}</div>${cityNote(items)}`;
  }
  function cityTable(ops){
    const groups=cityItems(ops),byKey=new Map(groups.filter(g=>g.key).map(g=>[g.key,{...g,dwellings:0,buildings:0,moas:new Set()}]));
    ops.forEach(o=>{const x=byKey.get(core.cityKey(o));if(!x)return;x.dwellings+=Number(o.dwellings)||0;x.buildings+=Number(o.buildings)||0;x.moas.add(o.moa);});
    const rows=[...byKey.values()],model=paged(rows,state.territoryPage,15);state.territoryPage=model.page;
    const foot=cityNote(groups);
    if(state.territoryTableView==='bar'){const total=groups.reduce((s,x)=>s+x.value,0)||1;return `${tableBarRows(model.items,{name:x=>x.name,value:x=>x.value,secondary:x=>`${departmentName(x.department)} · ${fmt(x.dwellings)} lgts · ${fmt(x.buildings)} bât.`,crossKey:'commune',crossValue:x=>x.key,crossLabel:x=>`Commune : ${x.name}`,total})}${paginationHtml('territory',model)}${foot}`;}
    return `<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Commune</th><th>Département</th><th>Opérations</th><th>Logements</th><th>Bâtiments</th><th>MOA</th></tr></thead><tbody>${model.items.map(x=>`<tr class="obs-cross-row ${activeCross('commune',x.key)?'is-active':''}" ${crossAttrs('commune',x.key,`Commune : ${x.name}`)}><td><strong>${esc(x.city)}</strong></td><td>${esc(departmentName(x.department))}</td><td>${fmt(x.value)}</td><td>${fmt(x.dwellings)}</td><td>${fmt(x.buildings)}</td><td>${fmt(x.moas.size)}</td></tr>`).join('')}</tbody></table></div>${paginationHtml('territory',model)}${foot}`;
  }
  function territoryTable(ops){
    const byName=new Map();
    ops.forEach(o=>{
      const name=departmentName(o.department);
      if(!byName.has(name)) byName.set(name,{code:o.department,region:operationRegion(o),ops:0,dwellings:0,buildings:0,moas:new Set()});
      const x=byName.get(name);x.ops++;x.dwellings+=Number(o.dwellings)||0;x.buildings+=Number(o.buildings)||0;x.moas.add(o.moa);
    });
    const rows=[...byName.entries()].sort((a,b)=>b[1].ops-a[1].ops),model=paged(rows,state.territoryPage,15);state.territoryPage=model.page;
    if(state.territoryTableView==='bar'){
      const total=rows.reduce((s,[,x])=>s+x.ops,0)||1;
      return `${tableBarRows(model.items,{name:([name])=>name,value:([,x])=>x.ops,secondary:([,x])=>`${x.region} · ${fmt(x.dwellings)} lgts · ${fmt(x.buildings)} bât.`,crossKey:'department',crossValue:([,x])=>x.code,crossLabel:([name])=>`Département : ${name}`,total})}${paginationHtml('territory',model)}`;
    }
    return `<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Département</th><th>Région</th><th>Opérations</th><th>Logements</th><th>Bâtiments</th><th>MOA</th></tr></thead><tbody>${model.items.map(([name,x])=>`<tr class="obs-cross-row ${activeCross('department',x.code)?'is-active':''}" ${crossAttrs('department',x.code,`Département : ${name}`)}><td><strong>${esc(name)}</strong></td><td>${esc(x.region)}</td><td>${fmt(x.ops)}</td><td>${fmt(x.dwellings)}</td><td>${fmt(x.buildings)}</td><td>${fmt(x.moas.size)}</td></tr>`).join('')}</tbody></table>${paginationHtml('territory',model)}</div>`;
  }


  function renderStakeholders(){
    const ops=filteredOperations(), moaUniverse=filteredOperations({ignoreCrossKey:'moa'}), typeUniverse=filteredOperations({ignoreCrossKey:'moaType'}), statusUniverse=filteredOperations({ignoreCrossKey:'status'});
    const moas=engine.aggregateMoa(moaUniverse).sort((a,b)=>b.value-a.value), types=countBy(typeUniverse,o=>o.moaType||'Non précisé'), statuses=countBy(statusUniverse,o=>STATUS_LABELS[o.status]||o.rawStatus||o.status);
    const distinct=uniq(ops.map(o=>o.moa)).length, top=engine.aggregateMoa(ops).sort((a,b)=>b.value-a.value)[0], avg=distinct?ops.length/distinct:0;
    return `${pageHead('stakeholders')}${analyticsToolbar()}${kpiGrid([
      {label:'Maîtres d’ouvrage',value:fmt(distinct),note:'acteurs distincts'},
      {label:'Opérations / MOA',value:fmt(avg,1),note:'moyenne sur la sélection'},
      {label:'Part du 1er portefeuille',value:top?`${fmt(pct(top.value,ops.length),1)} %`:'—',note:top?.name||'aucune donnée'},
      {label:'Logements',value:fmt(sum(ops,o=>o.dwellings)),note:'portefeuille sélectionné'}
    ])}
    <div class="obs-stakeholder-top">
      <article class="obs-card obs-portfolio-card"><div class="obs-card-head"><div><span>PORTEFEUILLES</span><h2>Maîtres d’ouvrage</h2></div><div class="obs-card-head-tools"><small>15 par page</small>${tableViewToggle('moa',state.moaTableView,['list','bar'])}</div></div>${moaTable(moas,ops)}</article>
      <article class="obs-card obs-family-pie-card"><div class="obs-card-head"><div><span>FAMILLES</span><h2>Familles de maîtres d’ouvrage</h2></div><small>Groupe principal · Secteur d’activité</small></div>${pieDistribution(types,{key:'moaType',labelPrefix:'Famille MOA',maxItems:12})}</article>
    </div>
    <article class="obs-card obs-stakeholder-progress"><div class="obs-card-head"><div><span>AVANCEMENT</span><h2>Statuts des portefeuilles</h2></div><small>Toute la largeur pour comparer les étapes</small></div>${crossBars(statuses,{maxItems:15,key:'statusLabelProxy',labelPrefix:'Avancement'})}</article>`;
  }

  function moaTable(moas,currentOps){
    const currentByMoa=new Map();
    currentOps.forEach(o=>{const k=norm(o.moa);if(!currentByMoa.has(k)){currentByMoa.set(k,{total:0,compliant:0});}const x=currentByMoa.get(k);x.total++;if(o.status==='compliant')x.compliant++;});
    const model=paged(moas,state.moaPage,15);state.moaPage=model.page;
    if(state.moaTableView==='bar'){
      const total=moas.reduce((s,x)=>s+(Number(x.value)||0),0)||1;
      return `${tableBarRows(model.items,{name:x=>x.name,value:x=>x.value,secondary:x=>`${fmt(x.dwellings)} lgts · ${fmt(x.buildings)} bât.`,crossKey:'moa',crossValue:x=>x.name,crossLabel:x=>`MOA : ${x.name}`,total})}${paginationHtml('moa',model)}<div class="obs-table-note">Classement sur le nombre de projets du portefeuille.</div>`;
    }
    return `<div class="obs-table-wrap obs-table-compact"><table class="obs-table"><thead><tr><th>Maître d’ouvrage</th><th>Opérations</th><th>Logements</th><th>Bâtiments</th><th>Taux conforme*</th></tr></thead><tbody>${model.items.map(x=>{const c=currentByMoa.get(norm(x.name))||{total:x.value,compliant:0};return `<tr class="obs-cross-row ${activeCross('moa',x.name)?'is-active':''}" ${crossAttrs('moa',x.name,`MOA : ${x.name}`)}><td><strong>${escLines(x.name)}</strong></td><td>${fmt(x.value)}</td><td>${fmt(x.dwellings)}</td><td>${fmt(x.buildings)}</td><td>${fmt(pct(c.compliant,c.total),1)} %</td></tr>`}).join('')}</tbody></table>${paginationHtml('moa',model)}<div class="obs-table-note">* Taux calculé sur la population actuellement croisée quand le MOA est présent.</div></div>`;
  }


  function renderCertification(){
    const ops=filteredOperations(), statusUniverse=filteredOperations({ignoreCrossKey:'status'}), excluded=filteredExcludedOperations({ignoreCrossKey:'status'});
    const inactiveByCode=new Map();[...ops.filter(o=>['lostAffair','abandonedAffair','cancelledAffair'].includes(chronologyStatus(o))),...excluded].forEach(o=>inactiveByCode.set(String(o.code||o.name),o));
    const inactive=[...inactiveByCode.values()],a=engine.aggregateTunnel(ops), compliant=a.counts.compliant||0;
    return `${pageHead('certification')}${analyticsToolbar()}${kpiGrid([
      {label:'Opérations',value:fmt(ops.length),note:'population croisée'},
      {label:'Évaluations conformes',value:fmt(compliant),note:`${fmt(pct(compliant,ops.length),1)} % de la sélection`,crossKey:'status',crossValue:'compliant',crossLabel:'Évaluation conforme'},
      {label:'Soldés',value:fmt(a.sold),note:'dossiers marqués soldés',crossKey:'sold',crossValue:'true',crossLabel:'Dossiers soldés'},
      {label:'Perdus / abandonnés / annulés',value:fmt(inactive.length),note:'hors tunnel actif'}
    ])}
    <article class="obs-card" style="margin-bottom:12px"><div class="obs-card-head"><div><span>AVANCEMENT</span><h2>Avancement</h2></div><div class="obs-cert-head-controls"><label class="obs-cert-excluded-toggle" title="Compter aussi les affaires annulées, abandonnées et perdues, comme dans la colonne BC de la Sheet"><input type="checkbox" data-tunnel-excluded-toggle="1" ${state.tunnelShowExcluded?'checked':''}><span>Inclure annulés / abandonnés</span></label><small>Chaque étape filtre l’ensemble du dashboard</small></div></div>${tunnel(state.tunnelShowExcluded?[...statusUniverse,...excluded]:statusUniverse,{analytic:true,includeExcluded:state.tunnelShowExcluded,exits:excluded,excludedCount:0})}</article>
    <article class="obs-card obs-cert-chronology"><div class="obs-card-head"><div><span>CHRONOLOGIE</span><h2>Statut par année de création</h2></div><div class="obs-cert-head-controls"><label class="obs-cert-excluded-toggle" title="Afficher ou masquer les affaires perdues, abandonnées et annulées dans cette chronologie"><input type="checkbox" data-status-year-excluded-toggle="1" ${state.statusYearShowExcluded?'checked':''}><span>Afficher perdus / abandonnés / annulés</span></label><div class="obs-card-head-tools"><small>Non démarrée reste distinct des sorties commerciales</small>${tableViewToggle('status-year',state.statusYearView,['list','histogram'])}</div></div></div>${statusYearMatrix([...filteredOperations({ignoreCrossKey:'statusYear'}),...(state.statusYearShowExcluded&&!globalFilterValues('status').length?filteredExcludedOperations({ignoreCrossKey:'statusYear'}):[])])}</article>
    ${labelYearCard(ops)}`;
  }

  function statusYearMatrix(ops){
    // V6.13.1 : la chronologie de l'avancement suit l'année de création (un dossier en cours n'a pas encore d'année de certification).
    const years=uniq(ops.map(o=>o.createdYear)).filter(v=>/^\d{4}$/.test(String(v))).sort((a,b)=>Number(a)-Number(b));
    const activeStatuses=[...PROGRESS_ORDER,'unknown'];
    const excludedStatuses=['lostAffair','abandonedAffair','cancelledAffair'];
    const statuses=state.statusYearShowExcluded?[...activeStatuses,...excludedStatuses]:activeStatuses;
    if(!years.length) return '<div class="obs-empty">Aucune année disponible.</div>';
    const count=(year,status)=>ops.filter(o=>String(o.createdYear)===String(year)&&chronologyStatus(o)===status).length;
    if(state.statusYearView==='histogram'){
      const totals=years.map(y=>({year:y,total:statuses.reduce((n,s)=>n+count(y,s),0)})),mx=Math.max(1,...totals.map(x=>x.total));
      return `<div class="obs-status-year-chart">${totals.map(({year,total})=>`<div class="obs-status-year-col"><div class="obs-status-year-stack" style="height:${Math.max(10,100*total/mx)}%">${statuses.map(s=>{const v=count(year,s),share=total?100*v/total:0,value=`${year}\u0001${s}`,excluded=excludedStatuses.includes(s);return v?`<button type="button" class="${excluded?'is-excluded-status':''}" style="height:${share}% ;--status-color:${CHRONOLOGY_STATUS_COLORS[s]||'#8b9892'}" ${excluded?'':crossAttrs('statusYear',value,`${year} · ${CHRONOLOGY_STATUS_LABELS[s]||s}`)} title="${attr(CHRONOLOGY_STATUS_LABELS[s]||s)} : ${fmt(v)}${excluded?' · hors statistiques actives':''}"></button>`:''}).join('')}</div><strong>${fmt(total)}</strong><span>${esc(year)}</span></div>`).join('')}</div><div class="obs-status-year-legend">${statuses.map(s=>`<span class="${excludedStatuses.includes(s)?'is-excluded-status':''}"><i style="background:${CHRONOLOGY_STATUS_COLORS[s]||'#8b9892'}"></i>${esc(CHRONOLOGY_STATUS_LABELS[s]||s)}${excludedStatuses.includes(s)?' · hors stats':''}</span>`).join('')}</div>`;
    }
    const max=Math.max(1,...years.flatMap(y=>statuses.map(s=>count(y,s)))),model=paged(years,state.statusYearPage,15);state.statusYearPage=model.page;
    return `<div class="obs-heatmap"><table><thead><tr><th>Année</th>${statuses.map(s=>`<th>${esc(shorten(CHRONOLOGY_STATUS_LABELS[s]||s,15))}</th>`).join('')}</tr></thead><tbody>${model.items.map(y=>`<tr><th>${esc(y)}</th>${statuses.map(s=>{const v=count(y,s), key='statusYear', value=`${y}\u0001${s}`, active=!excludedStatuses.includes(s)&&activeCross(key,value),excluded=excludedStatuses.includes(s);return `<td class="${v?'':'is-zero'} ${active?'is-active':''} ${excluded?'is-excluded-status':''}" style="--heat:${v/max}" ${v&&!excluded?crossAttrs(key,value,`${y} · ${CHRONOLOGY_STATUS_LABELS[s]||s}`):''} title="${excluded&&v?'Hors statistiques actives':''}">${fmt(v)}</td>`}).join('')}</tr>`).join('')}</tbody></table>${paginationHtml('status-year-list',model)}</div>`;
  }


  const operationTagCache=new WeakMap();
  function cachedOperationTags(op,kind){
    if(!op)return[];let rec=operationTagCache.get(op);if(!rec){rec={};operationTagCache.set(op,rec);}if(!rec[kind])rec[kind]=(engine.aggregateTags([op],kind)||[]).map(x=>x.name);return rec[kind];
  }
  function aggregateCachedTags(ops,kind){
    const map=new Map();
    (ops||[]).forEach(o=>cachedOperationTags(o,kind).forEach(name=>{const k=norm(name);if(!map.has(k))map.set(k,{name,value:0,dwellings:0,buildings:0});const x=map.get(k);x.value++;x.dwellings+=Number(o.dwellings)||0;x.buildings+=Number(o.buildings)||0;}));
    return [...map.values()].sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name,'fr'));
  }
  function performanceIndex(ops){
    const mentions=aggregateCachedTags(ops,'mention'),performances=aggregateCachedTags(ops,'performance'),pairs=new Map();
    (ops||[]).forEach(o=>{const ms=cachedOperationTags(o,'mention'),ps=cachedOperationTags(o,'performance');ms.forEach(m=>ps.forEach(p=>{const k=`${norm(m)}\u0000${norm(p)}`;pairs.set(k,(pairs.get(k)||0)+1);}));});
    return {mentions,performances,pairs};
  }
  function renderPerformance(){
    const ops=filteredOperations(), mentionUniverse=filteredOperations({ignoreCrossKey:'mention'}), perfUniverse=filteredOperations({ignoreCrossKey:'performance'}),idx=performanceIndex(ops);
    const mentionCoverage=ops.filter(o=>cachedOperationTags(o,'mention').length>0).length, perfCoverage=ops.filter(o=>cachedOperationTags(o,'performance').length>0).length;
    return `${pageHead('performance')}${analyticsToolbar()}${kpiGrid([
      {label:'Opérations',value:fmt(ops.length),note:'population croisée'},
      {label:'Avec mention / label',value:fmt(mentionCoverage),note:`${fmt(pct(mentionCoverage,ops.length),1)} % renseignées`},
      {label:'Avec performance',value:fmt(perfCoverage),note:`${fmt(pct(perfCoverage,ops.length),1)} % renseignées`},
      {label:'Logements',value:fmt(sum(ops,o=>o.dwellings)),note:'dans la population'}
    ])}
    <div class="obs-grid-2">
      <article class="obs-card"><div class="obs-card-head obs-card-head-search"><div><span>MENTIONS</span><h2>Mentions et labels</h2></div><div class="obs-card-head-tools">${tableSearchHtml('mention',state.mentionSearch,'Rechercher une mention…')}${tableViewToggle('mention',state.mentionTableView,['list','bar','tiles','pie'])}</div></div>${tagTable(mentionUniverse,'mention')}</article>
      <article class="obs-card"><div class="obs-card-head obs-card-head-search"><div><span>PERFORMANCES</span><h2>Niveaux de performance</h2></div><div class="obs-card-head-tools">${tableSearchHtml('performance',state.performanceSearch,'Rechercher une performance…')}${tableViewToggle('performance',state.performanceTableView,['list','bar','tiles','pie'])}</div></div>${tagTable(perfUniverse,'performance')}</article>
    </div>
    <article class="obs-card"><div class="obs-card-head"><div><span>CROISEMENT</span><h2>Mentions × performances</h2></div><div class="obs-card-head-tools"><small>Sélection personnalisable + matrice rapide</small>${tableViewToggle('performance-matrix',state.performanceMatrixView,['list','matrix','pie','summary'])}</div></div>${tagMatrix(ops,idx)}</article>`;
  }

  function tagTable(ops,kind){
    const all=aggregateCachedTags(ops,kind), key=kind==='mention'?'mention':'performance', query=norm(kind==='mention'?state.mentionSearch:state.performanceSearch);
    const items=query?all.filter(x=>norm(x.name).includes(query)):all;
    if(!items.length) return '<div class="obs-empty">Aucun résultat pour cette recherche.</div>';
    const pageKey=kind==='mention'?'mentionPage':'performancePage',view=kind==='mention'?state.mentionTableView:state.performanceTableView,model=paged(items,state[pageKey],15);state[pageKey]=model.page;
    if(view==='bar'){
      const total=items.reduce((ss,x)=>ss+(Number(x.value)||0),0)||1;
      return `${tableBarRows(model.items,{name:x=>x.name,value:x=>x.value,secondary:x=>`${fmt(x.dwellings)} lgts · ${fmt(x.buildings)} bât.`,crossKey:key,crossValue:x=>x.name,crossLabel:x=>`${kind==='mention'?'Mention':'Performance'} : ${x.name}`,total})}${paginationHtml(kind,model)}`;
    }
    // V6.30 : camembert (10 premiers + « Autres ») ; une opération peut cumuler plusieurs mentions / performances.
    if(view==='pie'){
      const rank=new Map(items.map((x,i)=>[x.name,i]));
      return `${pieDistribution(items,{key,labelPrefix:kind==='mention'?'Mention':'Performance',maxItems:10,colorFn:n=>rank.has(n)?tagPaletteColor(rank.get(n)):'#c9d3cf'})}<p class="obs-pie-note">Parts calculées sur les occurrences : une opération peut cumuler plusieurs ${kind==='mention'?'mentions ou labels':'niveaux de performance'}.</p>`;
    }
    if(view==='tiles'){
      // V6.30 : tuiles colorées, mêmes couleurs que le camembert (rang dans la liste complète).
      const max=Math.max(1,...model.items.map(x=>x.value)),total=items.reduce((ss,x)=>ss+(Number(x.value)||0),0)||1;
      return `<div class="obs-table-tiles is-colored">${model.items.map(x=>{const c=tagPaletteColor(items.indexOf(x));return `<button type="button" class="obs-table-tile ${activeCross(key,x.name)?'is-active':''}" ${crossAttrs(key,x.name,`${kind==='mention'?'Mention':'Performance'} : ${x.name}`)} style="--tile-weight:${Math.max(.12,x.value/max)};--tile-color:${c};--tile-tint:${hexToRgba(c,.10)};--tile-tint2:${hexToRgba(c,.22)}"><span>${escLines(x.name)}</span><strong>${fmt(x.value)}</strong><small>${fmt(pct(x.value,total),1)} % · ${fmt(x.dwellings)} lgts</small></button>`;}).join('')}</div>${paginationHtml(kind,model)}`;
    }
    return `<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Libellé</th><th>Opérations</th><th>Logements</th><th>Bâtiments</th><th>Part</th></tr></thead><tbody>${model.items.map(x=>`<tr class="obs-cross-row ${activeCross(key,x.name)?'is-active':''}" ${crossAttrs(key,x.name,`${kind==='mention'?'Mention':'Performance'} : ${x.name}`)}><td><strong>${escLines(x.name)}</strong></td><td>${fmt(x.value)}</td><td>${fmt(x.dwellings)}</td><td>${fmt(x.buildings)}</td><td>${fmt(pct(x.value,ops.length),1)} %</td></tr>`).join('')}</tbody></table>${paginationHtml(kind,model)}</div>`;
  }

  function matrixSelectionValues(kind){
    const key=kind==='mention'?'performanceMatrixMentions':'performanceMatrixPerformances';
    return Array.isArray(state[key])?state[key]:[];
  }
  function matrixSelectionHas(kind,value){ return matrixSelectionValues(kind).some(v=>norm(v)===norm(value)); }
  function matrixSelectionMatch(op){
    const ms=matrixSelectionValues('mention'), ps=matrixSelectionValues('performance');
    const opM=cachedOperationTags(op,'mention'), opP=cachedOperationTags(op,'performance');
    const mentionOk=!ms.length||ms.some(sel=>opM.some(v=>norm(v)===norm(sel)));
    const performanceOk=!ps.length||ps.some(sel=>opP.some(v=>norm(v)===norm(sel)));
    return mentionOk&&performanceOk;
  }
  function applyMatrixSelection(ops){ return (ops||[]).filter(matrixSelectionMatch); }
  // V6.13.5 : recherche dans les listes à cocher « Mentions × performances ».
  // Tous les mots saisis doivent apparaître (ordre libre, accents et casse ignorés).
  // V6.68 : plusieurs expressions séparées par « | », « ; » ou « ou » (l'une OU l'autre) ; dans une expression, tous les mots
  // doivent apparaître (ordre libre) — un nombre doit être un mot entier (« 10 » ne trouve pas « 100 »), un mot peut être un début de mot.
  function matrixSearchTokens(query){return String(query||'').split(/\s*(?:\||;|\bou\b)\s*/i).map(q=>norm(q).split(/\s+/).filter(Boolean)).filter(a=>a.length);}
  function matrixNormMatches(n,groups){if(!groups.length)return true;const words=String(n||'').split(' ');return groups.some(g=>g.every(t=>/^\d+$/.test(t)?words.includes(t):words.some(w=>w.startsWith(t))||n.includes(t)&&t.length>3));}
  function matrixOptionMatches(name,tokens){return matrixNormMatches(norm(name),tokens);}
  function matrixCheckboxPanel(kind,items){
    const selected=matrixSelectionValues(kind), label=kind==='mention'?'Mentions / labels':'Performances';
    const query=String(state.matrixSearch?.[kind]||''), tokens=matrixSearchTokens(query);
    const visible=items.filter(x=>matrixOptionMatches(x.name,tokens)).length;
    return `<section class="obs-matrix-check-panel"><header><div><span>${esc(label)}</span><b>${selected.length?`${fmt(selected.length)} sélectionnée${selected.length>1?'s':''}`:'Toutes'}</b></div><button type="button" data-matrix-clear="${kind}" ${selected.length?'':'disabled'}>Tout afficher</button></header><label class="obs-matrix-check-search"><span>⌕</span><input type="search" data-matrix-search="${kind}" value="${attr(query)}" placeholder="Rechercher… (plusieurs : a | b)" autocomplete="off" title="Plusieurs expressions séparées par | ou ; (l’une ou l’autre). Ex. : cep -10% | cep nr -10%"></label><div class="obs-matrix-bulk" data-matrix-bulk="${kind}" ${tokens.length&&visible?'':'hidden'}><button type="button" data-matrix-checkall="${kind}">Cocher les ${fmt(visible)} résultat${visible>1?'s':''}</button><button type="button" data-matrix-uncheckall="${kind}">Décocher les résultats</button></div><div class="obs-matrix-check-empty" data-matrix-empty="${kind}" ${visible?'hidden':''}>Aucun résultat pour cette recherche.</div><div class="obs-matrix-check-list" data-matrix-check-list="${kind}" data-scroll-key="matrix-list-${kind}">${items.map(x=>`<label data-matrix-option="${attr(norm(x.name))}" ${matrixOptionMatches(x.name,tokens)?'':'hidden'}><input type="checkbox" data-performance-matrix-check="${kind}" value="${attr(x.name)}" ${matrixSelectionHas(kind,x.name)?'checked':''}><span>${escLines(x.name)}</span><small>${fmt(x.value)}</small></label>`).join('')}</div></section>`;
  }
  function matrixSelectionSummary(ops){
    const ms=matrixSelectionValues('mention'),ps=matrixSelectionValues('performance');
    if(!ms.length&&!ps.length)return 'Toutes les mentions et performances';
    return `${ms.length?`${ms.length} mention${ms.length>1?'s':''}`:'toutes mentions'} · ${ps.length?`${ps.length} performance${ps.length>1?'s':''}`:'toutes performances'}`;
  }
  function tagMatrix(ops,idx=performanceIndex(ops)){
    const allM=idx.mentions,allP=idx.performances;
    if(!allM.length||!allP.length) return '<div class="obs-empty">Pas assez de données pour croiser mentions et performances.</div>';
    state.performanceMatrixMentions=matrixSelectionValues('mention').filter(v=>allM.some(x=>norm(x.name)===norm(v)));
    state.performanceMatrixPerformances=matrixSelectionValues('performance').filter(v=>allP.some(x=>norm(x.name)===norm(v)));
    const pairCount=(m,p)=>idx.pairs.get(`${norm(m)}\u0000${norm(p)}`)||0;
    const selectedOps=applyMatrixSelection(ops);
    const selector=`<div class="obs-matrix-selector obs-matrix-selector-multi"><div class="obs-matrix-checks">${matrixCheckboxPanel('mention',allM)}<b class="obs-matrix-times">×</b>${matrixCheckboxPanel('performance',allP)}</div><div class="obs-matrix-selection-kpis"><strong>${fmt(selectedOps.length)}<small>opérations</small></strong><strong>${fmt(sum(selectedOps,o=>o.dwellings))}<small>logements</small></strong><strong>${fmt(sum(selectedOps,o=>o.buildings))}<small>bâtiments</small></strong><strong>${fmt(pct(selectedOps.length,ops.length),1)} %<small>de la sélection</small></strong></div><p class="obs-matrix-scope-note">Cette sélection multicoche alimente aussi les transitions DPE énergie et GES de l’onglet Carbone & DPE. Sans case cochée, toutes les valeurs sont prises en compte.</p></div>`;
    const combos=[];idx.pairs.forEach((value,k)=>{const [mk,pk]=k.split('\u0000'),m=allM.find(x=>norm(x.name)===mk)?.name||mk,p=allP.find(x=>norm(x.name)===pk)?.name||pk;combos.push({mention:m,performance:p,value});});combos.sort((a,b)=>b.value-a.value||a.mention.localeCompare(b.mention,'fr'));
    if(state.performanceMatrixView==='list'){
      const scopedCombos=combos.filter(x=>(!state.performanceMatrixMentions.length||matrixSelectionHas('mention',x.mention))&&(!state.performanceMatrixPerformances.length||matrixSelectionHas('performance',x.performance)));
      const model=paged(scopedCombos,state.performanceMatrixPage,15);state.performanceMatrixPage=model.page;
      return `${selector}<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Mention</th><th>Performance</th><th>Opérations</th><th>Part</th></tr></thead><tbody>${model.items.map(x=>{const value=`${x.mention}\u0001${x.performance}`;return `<tr class="obs-cross-row ${activeCross('mentionPerformance',value)?'is-active':''}" ${crossAttrs('mentionPerformance',value,`${x.mention} + ${x.performance}`)}><td><strong>${escLines(x.mention)}</strong></td><td>${escLines(x.performance)}</td><td>${fmt(x.value)}</td><td>${fmt(pct(x.value,ops.length),1)} %</td></tr>`}).join('')}</tbody></table>${paginationHtml('performance-matrix',model)}</div>`;
    }
    if(state.performanceMatrixView==='pie'||state.performanceMatrixView==='summary') return selector+matrixByLabel(state.performanceMatrixView,allM,allP,pairCount);
    const selectedM=allM.filter(x=>matrixSelectionHas('mention',x.name)), selectedP=allP.filter(x=>matrixSelectionHas('performance',x.name));
    const topM=state.performanceMatrixMentions.length?selectedM:allM.slice(0,6), topP=state.performanceMatrixPerformances.length?selectedP:allP.slice(0,6);
    const visibleM=topM.slice(0,12), visibleP=topP.slice(0,12), max=Math.max(1,...visibleM.flatMap(m=>visibleP.map(p=>pairCount(m.name,p.name))));
    return `${selector}<div class="obs-heatmap obs-performance-heatmap"><table><thead><tr><th>Mention ↓</th>${visibleP.map(p=>`<th class="${matrixSelectionHas('performance',p.name)?'is-selected-axis':''}" title="${attr(p.name)}">${esc(shorten(p.name,14))}</th>`).join('')}</tr></thead><tbody>${visibleM.map(m=>`<tr class="${matrixSelectionHas('mention',m.name)?'is-selected-axis':''}"><th title="${attr(m.name)}">${esc(shorten(m.name,18))}</th>${visibleP.map(p=>{const v=pairCount(m.name,p.name),value=`${m.name}\u0001${p.name}`,active=activeCross('mentionPerformance',value),selected=matrixSelectionHas('mention',m.name)&&matrixSelectionHas('performance',p.name);return `<td class="${v?'':'is-zero'} ${active?'is-active':''} ${selected?'is-target-cell':''}" style="--heat:${v/max}" ${v?crossAttrs('mentionPerformance',value,`${m.name} + ${p.name}`):''}>${fmt(v)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>${(topM.length>visibleM.length||topP.length>visibleP.length)?'<div class="obs-table-note">Affichage matriciel limité à 12 mentions × 12 performances ; la sélection complète reste appliquée aux calculs et aux transitions DPE/GES.</div>':''}`;
  }

  // V6.31 : « Mentions × performances » vu par label — un camembert des performances par label, ou un
  // tableau récapitulatif des performances les plus fréquentes pour chaque label. Les cases cochées
  // restreignent les labels et les performances pris en compte ; sans case cochée, les labels les plus
  // fréquents et toutes les performances sont affichés.
  function matrixByLabel(view,allM,allP,pairCount){
    const ms=matrixSelectionValues('mention'), ps=matrixSelectionValues('performance');
    const labels=(ms.length?allM.filter(x=>matrixSelectionHas('mention',x.name)):allM).slice(0,view==='pie'?(ms.length?12:6):(ms.length?40:15));
    const perfs=ps.length?allP.filter(x=>matrixSelectionHas('performance',x.name)):allP;
    const rank=new Map(allP.map((x,i)=>[x.name,i])), color=n=>rank.has(n)?tagPaletteColor(rank.get(n)):'#c9d3cf';
    const scope=ps.length?`des ${fmt(ps.length)} performance${ps.length>1?'s':''} cochée${ps.length>1?'s':''}`:'de toutes les performances';
    const hiddenLabels=(ms.length?ms.length:allM.length)-labels.length;
    const rows=labels.map(m=>{const items=perfs.map(p=>({name:p.name,value:pairCount(m.name,p.name)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name,'fr'));return {m,items,occ:items.reduce((a,x)=>a+x.value,0)};});
    const cellAttrs=(m,p)=>{const value=`${m}\u0001${p}`;return `class="${activeCross('mentionPerformance',value)?'is-active':''}" ${crossAttrs('mentionPerformance',value,`${m} + ${p}`)}`;};
    const more=hiddenLabels>0?`<div class="obs-table-note">${fmt(hiddenLabels)} autre${hiddenLabels>1?'s':''} label${hiddenLabels>1?'s':''} non affiché${hiddenLabels>1?'s':''} : cochez les labels voulus pour les voir.</div>`:'';
    if(view==='pie'){
      const cards=rows.map(({m,items,occ})=>{
        if(!occ) return `<section class="obs-label-pie"><header><strong title="${attr(m.name)}">${esc(m.name)}</strong><small>${fmt(m.value)} opération${m.value>1?'s':''}</small></header><div class="obs-empty">Aucune ${ps.length?'performance cochée':'performance'} pour ce label.</div></section>`;
        const shown=items.slice(0,6), rest=items.slice(6).reduce((a,x)=>a+x.value,0);
        let acc=0; const stops=[]; const legend=[];
        [...shown,...(rest?[{name:'Autres',value:rest,isOther:true}]:[])].forEach(x=>{const c=x.isOther?'#c9d3cf':color(x.name),a=100*acc/occ;acc+=x.value;stops.push(`${c} ${a.toFixed(2)}% ${(100*acc/occ).toFixed(2)}%`);
          legend.push(x.isOther?`<div class="obs-pie-legend-static"><i style="background:${c}"></i><span>Autres</span><strong>${fmt(x.value)}<small>${fmt(pct(x.value,occ),1)} %</small></strong></div>`:`<button type="button" ${cellAttrs(m.name,x.name)}><i style="background:${c}"></i><span title="${attr(x.name)}">${esc(x.name)}</span><strong>${fmt(x.value)}<small>${fmt(pct(x.value,occ),1)} %</small></strong></button>`);});
        return `<section class="obs-label-pie"><header><strong title="${attr(m.name)}">${esc(m.name)}</strong><small>${fmt(m.value)} opération${m.value>1?'s':''}</small></header><div class="obs-pie-layout"><div class="obs-pie-chart" style="background:conic-gradient(${stops.join(',')})" role="img" aria-label="Performances du label ${attr(m.name)}"></div><div class="obs-pie-legend">${legend.join('')}</div></div></section>`;
      }).join('');
      return `<div class="obs-label-pies">${cards}</div><p class="obs-pie-note">Pour chaque label, part ${scope} parmi ses opérations. Parts calculées sur les occurrences : une opération peut cumuler plusieurs niveaux de performance.</p>${more}`;
    }
    const body=rows.map(({m,items})=>`<tr><th scope="row" title="${attr(m.name)}">${escLines(m.name)}</th><td>${fmt(m.value)}</td>${[0,1,2].map(i=>{const x=items[i];return x?`<td><button type="button" ${cellAttrs(m.name,x.name)}><i style="background:${color(x.name)}"></i><span title="${attr(x.name)}">${esc(x.name)}</span><b>${fmt(x.value)} · ${fmt(pct(x.value,m.value),0)} %</b></button></td>`:'<td class="is-zero">—</td>';}).join('')}<td>${fmt(items.length)}</td></tr>`).join('');
    return `<div class="obs-table-wrap obs-label-summary"><table class="obs-table"><thead><tr><th>Label / mention</th><th>Opérations</th><th>1<sup>re</sup> performance</th><th>2<sup>e</sup> performance</th><th>3<sup>e</sup> performance</th><th>Performances distinctes</th></tr></thead><tbody>${body}</tbody></table></div><p class="obs-pie-note">Performances les plus fréquentes pour chaque label, parmi ${scope}. Le pourcentage indique la part des opérations du label qui ont cette performance.</p>${more}`;
  }

  function solutionCardView(cardKey){ return state.solutionViews?.[cardKey]==='pie'?'pie':'bar'; }
  function normalizedDistribution(key,options={}){
    const crossKey=`norm:${key}`, universe=filteredTechnicalOperations({ignoreCrossKey:crossKey});
    return {items:countBy(universe,o=>normalizedValue(o,key)),crossKey,...options};
  }
  function vectorColor(value){
    const s=norm(value);
    if(/gaz/.test(s)) return '#e58a2b';
    if(/electric|electr|elec/.test(s)) return '#e2b600';
    if(/rcu|reseau de chaleur/.test(s)) return '#7b61d1';
    if(/pac|pompe a chaleur|thermodynam|cet/.test(s)) return '#2f80ed';
    if(/bois|biomasse/.test(s)) return '#5b8f45';
    if(/fioul/.test(s)) return '#8b6f61';
    if(/solair/.test(s)) return '#f2a900';
    if(/hybrid/.test(s)) return '#009a93';
    if(/aucun|sans/.test(s)) return '#a8b3ad';
    if(/autre/.test(s)) return '#7c8d85';
    return '#168456';
  }
  function vectorColorStyle(value){return `--vector-color:${vectorColor(value)}`;}

  // Palette catégorielle (teintes bien distinctes, sobres) pour les mentions / labels et les performances.
  const TAG_PALETTE=['#0b6b45','#3f7cac','#d49a2a','#8a5a9e','#c0624f','#2a9d8f','#7a8c3b','#b5577a','#5b6f7c','#e0b34a','#4f5d9e','#9c6b3f'];
  function tagPaletteColor(i){return TAG_PALETTE[Math.max(0,i)%TAG_PALETTE.length];}
  function hexToRgba(hex,a){const h=String(hex).replace('#','');const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;}
  function pieDistribution(items,{key='',labelPrefix='',maxItems=10,colorFn=null}={}){
    if(!items.length) return '<div class="obs-empty">Aucune donnée disponible pour cette sélection.</div>';
    const total=items.reduce((a,x)=>a+(Number(x.value)||0),0)||1;
    let rows=items.slice(0,maxItems).map(x=>({...x}));
    const rest=items.slice(maxItems).reduce((s,x)=>s+(Number(x.value)||0),0);
    if(rest) rows.push({name:'Autres',value:rest,isOther:true});
    const palette=['#06402b','#168456','#4b9881','#79a98f','#a4bcae','#d4a24c','#7d9bb0','#8a769d','#b96d69','#8d9a94','#c2a98a'];
    let acc=0; const stops=[];
    rows.forEach((x,i)=>{const a=100*acc/total;acc+=Number(x.value)||0;const b=100*acc/total;const color=colorFn?colorFn(x.name):palette[i%palette.length];stops.push(`${color} ${a.toFixed(2)}% ${b.toFixed(2)}%`);x._color=color;});
    return `<div class="obs-pie-layout"><div class="obs-pie-chart" style="background:conic-gradient(${stops.join(',')})" role="img" aria-label="Répartition en camembert"></div><div class="obs-pie-legend">${rows.map(x=>{const clickable=key&&!x.isOther;return `<${clickable?'button':'div'} ${clickable?`type="button" class="${activeCross(key,x.name)?'is-active':''}" ${crossAttrs(key,x.name,`${labelPrefix||key} : ${x.name}`)}`:'class="obs-pie-legend-static"'}><i style="background:${x._color}"></i><span>${esc(x.name)}</span><strong>${fmt(x.value)}<small>${fmt(pct(x.value,total),1)} %</small></strong></${clickable?'button':'div'}>`;}).join('')}</div></div>`;
  }

  function tileDistribution(items,{key='',labelPrefix='',maxItems=12,colorFn=null}={}){
    const rows=items.slice(0,maxItems), total=items.reduce((a,x)=>a+(Number(x.value)||0),0)||1, max=Math.max(1,...rows.map(x=>x.value));
    if(!rows.length) return '<div class="obs-empty">Aucune donnée disponible pour cette sélection.</div>';
    return `<div class="obs-visual-dist">${rows.map((item,index)=>{
      const fixed=key?crossKeyValueFix(key,item.name,`${labelPrefix||key} : ${item.name}`):null;
      const active=fixed&&activeCross(fixed.key,fixed.value), share=pct(item.value,total);
      return `<button type="button" class="obs-visual-dist-row ${active?'is-active':''}" ${key?crossAttrs(key,item.name,`${labelPrefix||key} : ${item.name}`):''}><i class="obs-visual-dist-icon">${visualIconFor(item.name)}</i><span><b>${esc(item.name)}</b><em><u style="width:${Math.max(3,100*item.value/max).toFixed(1)}%;${colorFn?`background:${colorFn(item.name)}`:''}"></u></em></span><strong><b>${fmt(item.value)}</b><small>${fmt(share,1)} %</small></strong></button>`;
    }).join('')}</div>`;
  }



  function solutionMetricKpi(ops){
    const metric=state.solutionMetric||'ubat';
    const defs={
      ubat:{label:'Ubat projet moyen',key:'ubatAfter',refKey:'ubatBefore',digits:2,unit:'W/m²·K',note:'Ubat avant → projet'},
      tic:{label:'TIC moyen',key:'tic',refKey:'ticRef',digits:1,unit:'°C',note:'TIC projet / TIC ref'},
      dh:{label:'DH moyen',key:'dh',refKey:'dhMax',digits:0,unit:'°C·h',note:'DH projet / DH max'}
    };
    const d=defs[metric]||defs.ubat, val=averageRaw(ops,d.key), ref=averageRaw(ops,d.refKey);
    return `<article class="obs-kpi obs-kpi-selector"><div class="obs-kpi-selectline"><span>INDICATEUR ENVELOPPE / CONFORT</span><select data-solution-metric aria-label="Indicateur enveloppe et confort"><option value="ubat" ${metric==='ubat'?'selected':''}>Ubat</option><option value="tic" ${metric==='tic'?'selected':''}>TIC</option><option value="dh" ${metric==='dh'?'selected':''}>DH</option></select></div><strong>${val.avg===null?'—':fmt(val.avg,d.digits)}</strong><small>${esc(d.unit)} · ${ref.avg===null?`${fmt(val.count)} / ${fmt(val.population)} opérations · couverture ${fmt(val.coverage,1)} %`:`${d.note} : ${fmt(ref.avg,d.digits)} · couverture ${fmt(val.coverage,1)} %`}${lowSample(val.count)}</small></article>`;
  }

  function solutionRGauge(label,metric,icon,max=10,reference=3){
    const value=metric.avg, pos=value===null?0:Math.max(0,Math.min(100,100*value/max)), ref=Math.max(0,Math.min(100,100*reference/max));
    return `<article class="obs-kpi obs-solution-rgauge"><i class="obs-solution-r-icon">${icon}</i><span>${esc(label)}</span><strong>${value===null?'—':fmt(value,1)}</strong><small>m²·K/W · ${fmt(metric.count)} / ${fmt(metric.population)} opérations · couverture ${fmt(metric.coverage,1)} %${lowSample(metric.count)}</small><div class="obs-solution-r-track"><i style="width:${pos}%"></i><b style="left:${ref}%"></b></div><div class="obs-solution-r-scale"><em>0</em><em>Réf. ${fmt(reference,1)}</em><em>${fmt(max,0)}</em></div></article>`;
  }

  // V6.52 : menuiseries extérieures — bandes 100 % alignées + combinaisons dominantes (ton sobre, sans pictogramme).
  // V6.55 : même composant pour les toitures, façades et planchers bas (structure + isolant).
  const WINDOW_GREENS=['#06402b','#2f6f5b','#4a9a80','#8cc5ad','#b9dccb'], WINDOW_GREY='#cfd6d3';
  function compositionBand(title,crossKey,items,n){
    const others=[];let gi=0;
    const segs=items.map(x=>{const grey=core.isOtherFamily(x.name), color=grey?WINDOW_GREY:WINDOW_GREENS[Math.min(gi++,WINDOW_GREENS.length-1)], light=grey||WINDOW_GREENS.indexOf(color)>=3, share=x.share, roomy=share>=14;
      if(!roomy)others.push(x);
      return `<button type="button" class="obs-window-seg ${light?'is-light':''} ${activeCross(crossKey,x.name)?'is-active':''}" style="flex:${x.count} 1 0;background:${color}" ${crossAttrs(crossKey,x.name,`${title} : ${x.name}`)} title="${attr(`${x.name} : ${fmt(share,0)} % · ${x.count} op.`)}" aria-label="${attr(`${title} ${x.name} : ${fmt(share,0)} %, ${x.count} opération${x.count>1?'s':''}`)}">${roomy?`<b>${esc(x.name)}</b><small>${fmt(share,0)} % · ${fmt(x.count)} op.</small>`:''}</button>`;}).join('');
    return `<div class="obs-window-band"><div class="obs-window-band-name">${esc(title.toUpperCase())}</div><div><div class="obs-window-bar" role="group" aria-label="${attr(`${title} : répartition sur ${n} opérations renseignées`)}">${segs}</div>${others.length?`<div class="obs-window-others">Autres : ${others.map(x=>`<button type="button" class="obs-link-btn" ${crossAttrs(crossKey,x.name,`${title} : ${x.name}`)}>${esc(x.name)} ${fmt(x.share,0)} % (${fmt(x.count)})</button>`).join(' · ')}</div>`:''}</div></div>`;
  }
  // dims : [{label, normKey, value: op => texte source, family: texte => famille}] ; comboKey : clé normalizedValue de la combinaison.
  function compositionCard({kicker='ENVELOPPE NORMALISÉE',title,subject,dims,comboKey,extra='',cls=''}){
    const comp=ops=>core.familyComposition(ops,dims.map(d=>({value:d.value,family:d.family}))), single=dims.length===1;
    const all=comp(filteredTechnicalOperations()), n=all.n, N=all.population;
    const head=`<div class="obs-card-head"><div><span>${esc(kicker)}</span><h2>${esc(title)}</h2></div><small>${fmt(n)} opération${n>1?'s':''} renseignée${n>1?'s':''} sur ${fmt(N)}${lowSample(n)}</small></div>${extra}`;
    if(!n)return `<article class="obs-card obs-windows-wide obs-window-card ${cls}">${head}<div class="obs-empty">Aucune opération ne renseigne ${esc(subject)}.</div></article>`;
    const bands=dims.map((d,i)=>{const c=comp(filteredTechnicalOperations({ignoreCrossKey:`norm:${d.normKey}`}));return compositionBand(d.label,`norm:${d.normKey}`,c.bands[i],c.n);}).join('');
    const cu=comp(filteredTechnicalOperations({ignoreCrossKey:`norm:${comboKey}`})), top=cu.combinations.slice(0,5), peak=Math.max(1,...top.map(x=>x.count));
    const rows=top.map((c,i)=>{const label=c.parts.join(' · ');return `<tr class="${i===0?'is-first':''} ${activeCross(`norm:${comboKey}`,label)?'is-active':''}" ${crossAttrs(`norm:${comboKey}`,label,`${title} : ${label}`)} tabindex="0">${c.parts.map(p=>`<td>${esc(p)}</td>`).join('')}<td><span class="obs-window-share"><i style="width:${(100*c.count/peak).toFixed(1)}%"></i></span><b>${fmt(c.share,0)} %</b> <small>(${fmt(c.count)})</small></td></tr>`;}).join('');
    return `<article class="obs-card obs-windows-wide obs-window-card ${cls}">${head}<div class="obs-window-bands">${bands}</div>
      <div class="obs-subsection-title">${single?'Familles les plus fréquentes':'Combinaisons les plus fréquentes'}</div><div class="obs-table-wrap obs-window-table-wrap"><table class="obs-table obs-window-table"><thead><tr>${dims.map(d=>`<th>${esc(d.label)}</th>`).join('')}<th>Part des opérations</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="obs-margin-foot">Part = opérations ayant ${single?'cette famille':'EXACTEMENT cette combinaison'}, sur les ${fmt(cu.n)} opérations renseignant ${esc(subject)}. Textes libres regroupés en familles (règles au Dictionnaire). Clic sur un segment ou une ligne : filtre croisé.</p></article>`;
  }
  function windowCompositionCard(){
    return compositionCard({title:'Menuiseries extérieures : composition et combinaisons dominantes',subject:'au moins un champ menuiserie',comboKey:'windowCombo',cls:'obs-windows-composition',dims:[
      {label:'Matériau',normKey:'windowMaterial',value:o=>o.windowMaterial,family:normalizeWindowMaterialFamily},
      {label:'Vitrage',normKey:'windowGlazing',value:o=>o.windowGlazing,family:normalizeGlazingFamily},
      {label:'Occultation',normKey:'windowShading',value:o=>o.windowShading,family:normalizeShadingFamily}]});
  }
  function envelopeCompositionCard(title,part){
    const P={roof:{s:'roofStructure',i:'roofInsulation',r:'roofR',t:'roofThickness',combo:'roofCombo',sf:normalizeStructureFamily,sl:'Structure'},walls:{s:'wallStructure',i:'wallInsulation',r:'wallR',t:'wallThickness',combo:'wallCombo',sf:normalizeStructureFamily,sl:'Structure'},floors:{s:'floorStructure',sn:'floorSolution',i:'floorInsulation',r:'floorR',t:'floorThickness',combo:'floorCombo',sf:normalizeFloorFamily,sl:'Type de plancher'}}[part];
    const ops=filteredTechnicalOperations(), r=averageRaw(ops,P.r), th=averageRaw(ops,P.t);
    const extra=`<div class="obs-envelope-metrics obs-envelope-metrics-inline"><div><span>R moyen</span><b>${r.avg===null?'—':fmt(r.avg,2)}</b><small>m²·K/W · ${r.count?`${fmt(r.count)} valeur${r.count>1?'s':''}`:'non renseigné'}${lowSample(r.count)}</small></div><div><span>Épaisseur moy.</span><b>${th.avg===null?'—':fmt(th.avg,0)}</b><small>mm · ${th.count?`${fmt(th.count)} valeur${th.count>1?'s':''}`:'non renseignée'}</small></div></div>`;
    return compositionCard({title,subject:'la structure ou l’isolant',comboKey:P.combo,extra,cls:'obs-envelope-composition',dims:[
      {label:P.sl,normKey:P.sn||P.s,value:o=>o[P.s],family:P.sf},
      {label:'Isolant',normKey:P.i,value:o=>o[P.i],family:normalizeInsulationFamily}]});
  }
  // V6.57 : tout l'onglet au même format (bandes + tableau) — mode constructif et systèmes techniques.
  function constructionCompositionCard(){
    return compositionCard({title:'Mode constructif',subject:'le mode constructif',comboKey:'structure',dims:[{label:'Mode constructif',normKey:'structure',value:o=>o.structure,family:normalizeStructureFamily}]});
  }
  function systemCompositionCard(kind){
    const SYS='SYSTÈMES NORMALISÉS';
    if(kind==='heating')return compositionCard({kicker:SYS,title:'Chauffage après travaux : vecteur et système',subject:'le chauffage après travaux',comboKey:'heatingCombo',dims:[
      {label:'Vecteur',normKey:'heatingVector',value:o=>o.heatingAfter,family:normalizeEnergyVectorFamily},
      {label:'Système',normKey:'heatingSystem',value:o=>[o.heatingModeAfter,o.heatingAfter].filter(Boolean).join(' '),family:(v,o)=>normalizeHeatingFamily(o)}]});
    if(kind==='ecs')return compositionCard({kicker:SYS,title:'ECS après travaux : vecteur et système',subject:'l’ECS après travaux',comboKey:'ecsCombo',dims:[
      {label:'Vecteur',normKey:'ecsVector',value:o=>o.ecsAfter||o.ecs,family:normalizeEnergyVectorFamily},
      {label:'Système',normKey:'ecsSystem',value:o=>[o.ecs,o.ecsAfter].filter(Boolean).join(' '),family:(v,o)=>normalizeEcsFamily(o)}]});
    return compositionCard({kicker:SYS,title:'Ventilation et refroidissement',subject:'la ventilation ou le refroidissement',comboKey:'ventCoolCombo',dims:[
      {label:'Ventilation',normKey:'ventilationFamily',value:o=>o.ventilation,family:normalizeVentilationFamily},
      {label:'Refroidissement',normKey:'coolingFamily',value:o=>o.cooling,family:normalizeCoolingFamily}]});
  }
  function renderSolutions(){
    const ops=filteredTechnicalOperations();
    const roofR=averageRaw(ops,'roofR'), wallR=averageRaw(ops,'wallR'), floorR=averageRaw(ops,'floorR');
    return `${pageHead('solutions',`<div class="obs-selection-note">${fmt(ops.length)} opération${ops.length>1?'s':''} technique${ops.length>1?'s':''}</div>`)}${analyticsToolbar()}<div class="obs-grid-kpi obs-grid-kpi-technical">
      ${solutionRGauge('Toiture · R moyen',roofR,'⌂',12,3)}
      ${solutionRGauge('Façade · R moyen',wallR,'▦',10,3)}
      ${solutionRGauge('Plancher bas · R moyen',floorR,'▱',10,3)}
      ${solutionMetricKpi(ops)}
    </div>
    <div class="obs-section-title"><div><span>01</span><h2>Enveloppe du bâtiment</h2></div><p>Chaque paroi est lue de la même façon : répartition par famille (bandes) et combinaisons les plus fréquentes ; les valeurs détaillées restent dans les données source.</p></div>
    <div class="obs-solutions-grid">
      ${constructionCompositionCard()}
      ${envelopeCompositionCard('Toitures / planchers hauts : structure et isolant','roof')}
      ${envelopeCompositionCard('Façades / parois verticales : structure et isolant','walls')}
      ${envelopeCompositionCard('Planchers bas : type de plancher et isolant','floors')}
      ${windowCompositionCard()}
    </div>
    <div class="obs-section-title"><div><span>02</span><h2>Systèmes techniques</h2></div><p>Chauffage, ECS, ventilation et refroidissement ramenés à des familles homogènes, lus comme l’enveloppe : répartition et combinaisons les plus fréquentes.</p></div>
    <div class="obs-solutions-grid obs-systems-composition">
      ${systemCompositionCard('heating')}
      ${systemCompositionCard('ecs')}
      ${systemCompositionCard('ventcool')}
    </div>`;
  }


  // V6.51 : barre de marge. Le seuil est une butée (trait noir) ; le point = médiane des ratios valeur ÷ seuil.
  function marginCodes(rows,limit=8){const codes=uniq(rows.map(r=>r.code).filter(Boolean));return `${codes.slice(0,limit).map(c=>`<button type="button" class="obs-margin-code" data-op-code="${attr(c)}">${esc(c)}</button>`).join('')}${codes.length>limit?`<em>+${fmt(codes.length-limit)} autre${codes.length-limit>1?'s':''}</em>`:''}`;}
  function marginBarRow(st,{label,unit='',digits=1}){
    return marginBarRowHtml(st,{label,unit,digits}).replace('<div class="obs-margin-row','<div data-margin-key="'+attr(st.valueKey||label)+'" class="obs-margin-row');
  }
  function marginBarRowHtml(st,{label,unit='',digits=1}){
    if(st.spread)return spreadBarRowHtml(st,{label,unit,digits});
    const n=st.n, low=st.lowSample, u=unit?` ${unit}`:'';
    const nText=`${fmt(n)} opération${n>1?'s':''} comparable${n>1?'s':''}`;
    const overHtml=st.over.length?`<div class="obs-margin-over" role="note"><b>⚠ ${fmt(st.over.length)} hors seuil : à contrôler</b><span>${marginCodes(st.over)}</span></div>`:'';
    const dfltNote=st.defaulted?`<small class="obs-margin-default">seuil par défaut : ${fmt(core.DH_DEFAULT_MAX)}${esc(u)} (${fmt(st.defaulted)} op.)</small>`:'';
    if(!n){
      const why=st.reason||'aucune donnée';
      return `<div class="obs-margin-row is-empty"><div class="obs-margin-name"><b>${esc(label)}</b><small>0 opération comparable</small></div><div class="obs-margin-track" role="img" aria-label="${attr(`${label} : non calculable, ${why}`)}"><span class="obs-margin-na">Non calculable</span><i class="obs-margin-limit" aria-hidden="true"></i></div><div class="obs-margin-read"><strong>—</strong><small>${esc(why)}</small>${st.valueKey==='dh'&&!st.withValue?`<small class="obs-margin-default">seuil par défaut : ${fmt(core.DH_DEFAULT_MAX)}${esc(u)}</small>`:''}${overHtml}</div></div>`;
    }
    const pos=r=>Math.max(0,Math.min(100,100*r));
    const med=pos(st.medianRatio), marginPct=Math.round(100*st.margin);
    // V6.60 — définition au survol : la moitié centrale = les 50 % d'opérations entre le repère 25 % et le repère 75 %.
    const iqrTip=st.q1!==null?`Moitié centrale : la moitié des ${fmt(n)} opérations comparables situées au milieu, une fois classées de la plus basse à la plus haute (on écarte les 25 % les plus basses et les 25 % les plus hautes). Valeurs de ${fmt(st.valueQ1,digits)} à ${fmt(st.valueQ3,digits)}${u}, soit ${fmt(100*st.q1,0)} % à ${fmt(100*st.q3,0)} % du seuil.`:'';
    const iqr=st.q1!==null?`<span class="obs-margin-iqr" style="left:${pos(st.q1).toFixed(1)}%;width:${Math.max(.6,pos(st.q3)-pos(st.q1)).toFixed(1)}%" title="${attr(iqrTip)}"></span><i class="obs-margin-qtick" style="left:${pos(st.q1).toFixed(1)}%" aria-hidden="true"><em>25 %</em></i><i class="obs-margin-qtick" style="left:${pos(st.q3).toFixed(1)}%" aria-hidden="true"><em>75 %</em></i>`:'';
    // V6.60 — seuils atteints par 25 / 50 / 75 % des opérations (valeurs) et opérations sous la médiane.
    const half=st.valueQ1!==null?`<small class="obs-margin-half" title="${attr(iqrTip)}">moitié centrale : de <b>${fmt(st.valueQ1,digits)}</b> à <b>${fmt(st.valueQ3,digits)}</b>${esc(u)}</small>`:'';
    const quart=st.valueQ1!==null?`<small class="obs-margin-quart"><span>25 % des opérations ≤ <b>${fmt(st.valueQ1,digits)}</b></span><span>50 % ≤ <b>${fmt(st.valueQ2,digits)}</b></span><span>75 % ≤ <b>${fmt(st.valueQ3,digits)}</b>${esc(u)}</span></small>`:`<small class="obs-margin-quart">quartiles à partir de ${fmt(core.MIN_SAMPLE||5)} opérations</small>`;
    const below=`<small class="obs-margin-below">${fmt(st.belowMedian)} opération${st.belowMedian>1?'s':''} sous la médiane (${fmt(st.medianValue,digits)}${esc(u)})</small>`;
    const aria=`${label} : médiane ${fmt(st.medianValue,digits)}${u}, soit ${fmt(100*st.medianRatio,0)} % du seuil, marge ${marginPct} %, ${nText}${low?', échantillon faible':''}${st.over.length?`, ${st.over.length} hors seuil à contrôler`:''}`;
    return `<div class="obs-margin-row ${low?'is-low':''}"><div class="obs-margin-name"><b>${esc(label)}</b><small>${nText}${low?` · <span class="obs-margin-lowtag">⚠ échantillon faible (${fmt(n)})</span>`:''}</small></div>
      <div class="obs-margin-track" role="img" aria-label="${attr(aria)}">${iqr}<span class="obs-margin-arrow" style="left:${med.toFixed(1)}%" aria-hidden="true"></span><span class="obs-margin-dot" style="left:${med.toFixed(1)}%" aria-hidden="true"><b>${fmt(st.medianValue,digits)}</b></span><i class="obs-margin-limit" aria-hidden="true"></i></div>
      <div class="obs-margin-read"><strong>marge ${marginPct} %</strong><small>seuil médian ${fmt(st.medianMax,digits)}${esc(u)}</small>${quart}${half}${below}<small class="obs-margin-mean">moyenne ${fmt(st.meanValue,digits)}${esc(u)}, tirée par les extrêmes</small>${dfltNote}${overHtml}</div></div>`;
  }
  // V6.61 — valeur sans seuil réglementaire (Stock C) : même jauge, échelle 0 → valeur la plus haute observée, pas de marge ni de trait de seuil.
  function spreadBarRowHtml(st,{label,unit='',digits=1}){
    const n=st.n,low=st.lowSample,u=unit?` ${unit}`:'',nText=`${fmt(n)} opération${n>1?'s':''} renseignée${n>1?'s':''}`;
    if(!n)return `<div class="obs-margin-row is-empty is-spread"><div class="obs-margin-name"><b>${esc(label)}</b><small>0 opération renseignée</small></div><div class="obs-margin-track" role="img" aria-label="${attr(`${label} : non calculable, ${st.reason}`)}"><span class="obs-margin-na">Non calculable</span></div><div class="obs-margin-read"><strong>—</strong><small>${esc(st.reason)}</small></div></div>`;
    const top=st.max>0?st.max:1,pos=v=>Math.max(0,Math.min(100,100*v/top)),med=pos(st.valueQ2);
    const tip=st.valueQ1!==null?`Moitié centrale : la moitié des ${fmt(n)} opérations situées au milieu, une fois classées de la plus basse à la plus haute (on écarte les 25 % les plus basses et les 25 % les plus hautes). Valeurs de ${fmt(st.valueQ1,digits)} à ${fmt(st.valueQ3,digits)}${u}.`:'';
    const iqr=st.valueQ1!==null?`<span class="obs-margin-iqr" style="left:${pos(st.valueQ1).toFixed(1)}%;width:${Math.max(.6,pos(st.valueQ3)-pos(st.valueQ1)).toFixed(1)}%" title="${attr(tip)}"></span><i class="obs-margin-qtick" style="left:${pos(st.valueQ1).toFixed(1)}%" aria-hidden="true"><em>25 %</em></i><i class="obs-margin-qtick" style="left:${pos(st.valueQ3).toFixed(1)}%" aria-hidden="true"><em>75 %</em></i>`:'';
    const quart=st.valueQ1!==null?`<small class="obs-margin-quart"><span>25 % des opérations ≤ <b>${fmt(st.valueQ1,digits)}</b></span><span>50 % ≤ <b>${fmt(st.valueQ2,digits)}</b></span><span>75 % ≤ <b>${fmt(st.valueQ3,digits)}</b>${esc(u)}</span></small>`:`<small class="obs-margin-quart">quartiles à partir de ${fmt(core.MIN_SAMPLE||5)} opérations</small>`;
    const half=st.valueQ1!==null?`<small class="obs-margin-half" title="${attr(tip)}">moitié centrale : de <b>${fmt(st.valueQ1,digits)}</b> à <b>${fmt(st.valueQ3,digits)}</b>${esc(u)}</small>`:'';
    const aria=`${label} : médiane ${fmt(st.valueQ2,digits)}${u}, de ${fmt(st.min,digits)} à ${fmt(st.max,digits)}${u}, ${nText}, pas de seuil réglementaire${low?', échantillon faible':''}`;
    return `<div class="obs-margin-row is-spread ${low?'is-low':''}"><div class="obs-margin-name"><b>${esc(label)}</b><small>${nText}${low?` · <span class="obs-margin-lowtag">⚠ échantillon faible (${fmt(n)})</span>`:''}</small></div>
      <div class="obs-margin-track" role="img" aria-label="${attr(aria)}">${iqr}<span class="obs-margin-dot" style="left:${med.toFixed(1)}%" aria-hidden="true"><b>${fmt(st.valueQ2,digits)}</b></span><i class="obs-margin-scaleend" aria-hidden="true"><em>${fmt(st.max,digits)}</em></i></div>
      <div class="obs-margin-read"><strong>pas de seuil</strong><small>répartition, sans marge : plus haut = plus de carbone stocké</small>${quart}${half}<small class="obs-margin-below">${fmt(st.belowMedian)} opération${st.belowMedian>1?'s':''} sous la médiane (${fmt(st.valueQ2,digits)}${esc(u)})</small><small class="obs-margin-mean">de ${fmt(st.min,digits)} à ${fmt(st.max,digits)}${esc(u)} · échelle de 0 à la valeur la plus haute</small></div></div>`;
  }
  // V6.60 — encart identifié (id : energy, carbon) : les jauges décochées dans ⓘ sont masquées.
  function marginBarCard(allRows,{kicker,title,id=''}){
    const hidden=new Set(id?(state.marginHidden[id]||[]):[]), keyOf=([st,opt])=>st.valueKey||opt.label;
    const rows=allRows.filter(r=>!hidden.has(keyOf(r)));
    const list=JSON.stringify(allRows.map(r=>[keyOf(r),r[1].label]));
    return `<article class="obs-card obs-margin-card"${id?` data-margin-card="${attr(id)}" data-margin-all="${attr(list)}"`:''}><div class="obs-card-head"><div><span>${esc(kicker)}</span><h2>${esc(title)}</h2></div><small>Le seuil est une butée : plus le point est loin du trait noir, plus la marge est grande</small></div>
      <div class="obs-margin-scale" aria-hidden="true"><span></span><div><em>0</em><em>50 % du seuil</em><em>SEUIL</em></div><span></span></div>
      <div class="obs-margin-list">${rows.map(([st,opt])=>marginBarRow(st,opt)).join('')||'<p class="obs-margin-allhidden">Toutes les jauges sont masquées : cliquez sur ⓘ pour en réafficher.</p>'}</div>
      <div class="obs-margin-legend"><span><i class="dot"></i>médiane (valeur affichée au-dessus)</span><span title="Moitié centrale : les 50 % d’opérations situées au milieu une fois classées de la plus basse à la plus haute, entre le repère 25 % (le quart le plus bas est à gauche) et le repère 75 % (le quart le plus haut est à droite). Survolez une bande pour ses valeurs min et max. Affichée à partir de 5 opérations."><i class="iqr"></i>moitié centrale, entre les repères 25 % et 75 % (dès 5 opérations) ⓘ</span><span><i class="arrow">⟷</i>marge restante jusqu’au seuil</span><span><i class="ring"></i>moins de 5 opérations</span></div>
      <p class="obs-margin-foot">Médiane des ratios valeur ÷ seuil, opération par opération, sur les seules opérations ayant la valeur ET son seuil. Les valeurs au-dessus de leur seuil sont écartées et signalées en Qualité & données.</p></article>`;
  }
  function beforeAfterMedianBlock(st,{unit='',digits=2,rangeNote=''}){
    const u=unit?` ${unit}`:'';
    const out=st.outOfRange.length?`<div class="obs-margin-over" role="note"><b>⚠ ${fmt(st.outOfRange.length)} valeur${st.outOfRange.length>1?'s':''} hors plage ${esc(rangeNote)} écartée${st.outOfRange.length>1?'s':''}</b><span>${marginCodes(st.outOfRange)}</span></div>`:'';
    if(!st.n)return `<div class="obs-ba-median is-empty"><div class="obs-ba-values"><span class="obs-margin-na">Non calculable</span></div><small>Aucune opération n’a la valeur avant ET après travaux.</small>${out}</div>`;
    const pctChange=st.change===null?null:100*st.change;
    return `<div class="obs-ba-median" role="img" aria-label="${attr(`Médiane avant ${fmt(st.before,digits)}${u}, médiane après ${fmt(st.after,digits)}${u}${pctChange===null?'':`, écart ${pctChange<=0?'−':'+'}${fmt(Math.abs(pctChange),0)} %`}, ${st.n} opérations`)}"><div class="obs-ba-values"><div><span>Médiane avant</span><b>${fmt(st.before,digits)}</b></div><i aria-hidden="true">→</i><div><span>Médiane après</span><b>${fmt(st.after,digits)}</b></div>${pctChange===null?'':`<strong class="${pctChange<=0?'is-down':'is-up'}">${pctChange<=0?'−':'+'}${fmt(Math.abs(pctChange),0)} %</strong>`}</div><small>${esc(unit)} · ${fmt(st.n)} opération${st.n>1?'s':''} avec les deux valeurs${st.lowSample?` · <span class="obs-margin-lowtag">⚠ échantillon faible (${fmt(st.n)})</span>`:''}</small>${out}</div>`;
  }
  // V6.51 : DPE en escalier (avant à gauche, après à droite, 1 carré = 1 opération) + histogramme du gain.
  const DPE_OFFICIAL={A:'#319834',B:'#33cc31',C:'#cbfc34',D:'#fbfe06',E:'#fccc2f',F:'#fc9935',G:'#fc0205'};
  function dpeStaircaseCard(type){
    const beforeKey=type==='energy'?'dpeEnergyBefore':'dpeGesBefore', afterKey=type==='energy'?'dpeEnergyAfter':'dpeGesAfter', gainKey=`dpeGain:${type}`, label=type==='energy'?'DPE énergie':'DPE GES';
    const ops=applyMatrixSelection(filteredTechnicalOperations({ignoreCrossKeys:[beforeKey,afterKey,gainKey]})), st=core.dpeStaircase(ops,beforeKey,afterKey);
    const letters='ABCDEFG'.split(''), maxCount=Math.max(1,...letters.flatMap(l=>[st.before[l],st.after[l]])), per=Math.max(1,Math.ceil(maxCount/12));
    const squares=(n,l)=>Array.from({length:Math.ceil(n/per)},()=>`<i style="background:${DPE_OFFICIAL[l]}"></i>`).join('');
    const side=(l,key,n,dir)=>`<button type="button" class="obs-stair-side ${dir} ${activeCross(key,l)?'is-active':''}" ${n?crossAttrs(key,l,`${label} ${dir==='before'?'avant':'après'} : ${l}`):'disabled'} aria-label="${attr(`${label} ${dir==='before'?'avant':'après'} travaux, classe ${l} : ${n} opération${n>1?'s':''}`)}">${dir==='before'?`<b>${n?fmt(n):''}</b><span>${squares(n,l)}</span>`:`<span>${squares(n,l)}</span><b>${n?fmt(n):''}</b>`}</button>`;
    const stair=(st.beforeCount||st.afterCount)?`<div class="obs-stair"><div class="obs-stair-head"><span>AVANT TRAVAUX</span><span></span><span>APRÈS TRAVAUX</span></div>${letters.map(l=>`<div class="obs-stair-row">${side(l,beforeKey,st.before[l],'before')}<span class="obs-stair-letter dpe-off-${l.toLowerCase()}">${l}</span>${side(l,afterKey,st.after[l],'after')}</div>`).join('')}<div class="obs-stair-better" aria-hidden="true"><i>▲</i><em></em><span>meilleur</span></div><p class="obs-stair-note">1 carré ${per>1?`≈ ${fmt(per)} opérations`:'= 1 opération'} · avant : ${fmt(st.beforeCount)} op.${st.medianBefore?` (médiane ${st.medianBefore})`:''} · après : ${fmt(st.afterCount)} op.${st.medianAfter?` (médiane ${st.medianAfter})`:''}</p></div>`:'<div class="obs-empty">Aucune classe DPE renseignée.</div>';
    const buckets=[['worse','dégradation (à corriger)'],['0','0'],['1','+1'],['2','+2'],['3','+3'],['4plus','+4 ou +']], peak=Math.max(1,...buckets.map(([k])=>st.buckets[k]));
    const hist=st.pairs?`<div class="obs-gain-hist" role="group" aria-label="${attr(`Gain de classes ${label} par opération`)}">${buckets.map(([k,name])=>{const n=st.buckets[k];return `<button type="button" class="obs-gain-bin ${k==='worse'?'is-worse':''} ${k==='0'?'is-zero':''} ${activeCross(gainKey,k)?'is-active':''}" ${n?crossAttrs(gainKey,k,`${label} : gain ${name}`):'disabled'} aria-label="${attr(`${name} : ${n} opération${n>1?'s':''}`)}"><span class="obs-gain-bar"><b>${fmt(n)}</b><i style="height:${n?Math.max(3,82*n/peak).toFixed(1):0}%"></i></span><span class="obs-gain-label">${k==='worse'?'⚠ ':''}${esc(name)}</span></button>`;}).join('')}</div><p class="obs-stair-note">${fmt(st.pairs)} opération${st.pairs>1?'s':''} avec la classe avant ET après · ex. E → C = +2</p>`:'<div class="obs-empty">Aucune opération n’a la classe avant ET après travaux.</div>';
    const degraded=st.degraded.length?`<div class="obs-dpe-guard is-alert" role="note"><b>⚠ ${fmt(st.degraded.length)} dégradation${st.degraded.length>1?'s':''} : étiquette à corriger</b><span>Une étiquette ne peut pas se dégrader avec des travaux. Cas listés ici et en Qualité & données ; la donnée n’est pas modifiée par l’Observatoire.</span><span>${uniq(st.degraded.map(d=>d.code)).slice(0,12).map(c=>{const d=st.degraded.find(x=>x.code===c);return `<button type="button" class="obs-margin-code" data-op-code="${attr(c)}">${esc(c)} · ${d.before} → ${d.after}</button>`;}).join('')}</span></div>`:(st.pairs?'<p class="obs-dpe-guard">✓ Aucune dégradation d’étiquette entre avant et après travaux.</p>':'');
    return `<article class="obs-card obs-stair-card"><div class="obs-card-head"><div><span>${esc(label.toUpperCase())}</span><h2>Classes avant / après travaux</h2></div><small>Couleurs officielles · clique sur une classe ou un gain pour filtrer</small></div><div class="obs-stair-grid"><section>${stair}</section><section><div class="obs-subsection-title">Gain de classes par opération</div>${hist}${degraded}</section></div></article>`;
  }

  function metricAverageBars(ops,defs){
    const rows=defs.map(([key,label])=>{const a=averageRaw(ops,key);return {key,label,avg:a.avg,count:a.count};}).filter(x=>x.count&&x.avg!==null);
    if(!rows.length) return '<div class="obs-empty">Aucune donnée de décomposition CEP renseignée.</div>';
    const max=Math.max(1,...rows.map(x=>x.avg));
    return `<div class="obs-bars obs-metric-bars">${rows.map(x=>`<div class="obs-bar-row obs-metric-row"><span title="${attr(x.label)}">${esc(x.label)}</span><span class="obs-bar-track"><i class="obs-bar-fill" style="width:${Math.max(2,100*x.avg/max).toFixed(1)}%"></i></span><strong>${fmt(x.avg,1)}</strong><small>${fmt(x.count)} op.</small></div>`).join('')}</div>`;
  }

  function energyCepViewToggle(cardKey){const view=state.energyCepViews?.[cardKey]||'pie';return `<div class="obs-view-toggle" role="group" aria-label="Mode d’affichage CEP"><button type="button" class="${view==='bar'?'is-active':''}" data-energy-cep-view="${attr(cardKey)}" data-view="bar" title="Barres">▥</button><button type="button" class="${view==='pie'?'is-active':''}" data-energy-cep-view="${attr(cardKey)}" data-view="pie" title="Camembert">◕</button></div>`;}
  function metricAverageItems(ops,defs){return defs.map(([key,label])=>{const a=averageRaw(ops,key);return {key,name:label,value:a.avg,count:a.count};}).filter(x=>x.count&&x.value!==null&&x.value>=0);}
  function metricAverageVisual(ops,defs,cardKey){const rows=metricAverageItems(ops,defs);if(!rows.length)return '<div class="obs-empty">Aucune donnée de décomposition CEP renseignée.</div>';const view=state.energyCepViews?.[cardKey]||'pie',colorFn=cardKey==='vector'?vectorColor:null;if(view==='pie')return pieDistribution(rows,{maxItems:10,colorFn});const max=Math.max(1,...rows.map(x=>x.value));return `<div class="obs-bars obs-metric-bars">${rows.map(x=>`<div class="obs-bar-row obs-metric-row"><span title="${attr(x.name)}">${esc(x.name)}</span><span class="obs-bar-track"><i class="obs-bar-fill" style="width:${Math.max(2,100*x.value/max).toFixed(1)}%;${colorFn?`background:${colorFn(x.name)}`:''}"></i></span><strong>${fmt(x.value,1)}</strong><small>${fmt(x.count)} op.</small></div>`).join('')}</div>`;}

  // V6.56 : un raccordement RCU ne se dégrade pas vers un autre vecteur — cas listés (clic → fiche), jamais corrigés.
  function rcuGuard(ops){
    const list=(ops||[]).flatMap(o=>core.rcuDegradations(o));
    if(!list.length)return '';
    return `<div class="obs-dpe-guard is-alert obs-rcu-guard" role="note"><b>⚠ ${fmt(list.length)} passage${list.length>1?'s':''} RCU → autre vecteur : à contrôler</b><span>Un bâtiment raccordé à un réseau de chaleur avant travaux ne passe pas à un autre vecteur. Cas listés ici et en Qualité & données ; la donnée n’est pas modifiée par l’Observatoire.</span><span>${list.slice(0,16).map(d=>`<button type="button" class="obs-margin-code" data-op-code="${attr(d.code)}">${esc(d.code)} · ${esc(d.label)} : RCU → ${esc(shorten(d.after,28))}</button>`).join('')}${list.length>16?`<em>+${fmt(list.length-16)}</em>`:''}</span></div>`;
  }
  function renderEnergy(){
    const ops=filteredTechnicalOperations(), M=(v,m,o)=>core.thresholdMargin(ops,v,m,o);
    const cepStats=M('cep','cepMax'), cepnrStats=M('cepnr','cepnrMax'), bbioStats=M('bbio','bbioMax');
    const dhStats=M('dh','dhMax',{defaultMax:core.DH_DEFAULT_MAX}), ticStats=M('tic','ticRef');
    const ubat=core.beforeAfterMedian(ops,'ubatBefore','ubatAfter',{range:core.UBAT_RANGE}), cepBA=core.beforeAfterMedian(ops,'cepBefore','cepAfter',{afterFallback:'cep'});
    const n=cepStats.n, compared=n+cepStats.over.length;
    return `${pageHead('energy',`<div class="obs-selection-note">${fmt(ops.length)} opération${ops.length>1?'s':''} technique${ops.length>1?'s':''}</div>`)}${analyticsToolbar()}${kpiGrid([
      {label:'Cep projet médian',value:cepStats.medianValue===null?'—':fmt(cepStats.medianValue,1),note:n?`${fmt(n)} / ${fmt(ops.length)} opérations comparables · moyenne ${fmt(cepStats.meanValue,1)}, tirée par les extrêmes`:`Non calculable : ${cepStats.reason}`,sample:n,metric:'cep'},
      {label:'Cep max médian',value:cepStats.medianMax===null?'—':fmt(cepStats.medianMax,1),note:'seuil médian des opérations comparables',metric:'cepMax'},
      {label:'Marge au Cep max',value:cepStats.margin===null?'—':`${Math.round(100*cepStats.margin)} %`,note:'1 − médiane des ratios Cep ÷ Cep max'},
      {label:'Sous le Cep max',value:compared?`${fmt(cepStats.underRate,1)} %`:'—',note:`${fmt(n)} / ${fmt(compared)} opérations avec Cep et Cep max${cepStats.over.length?` · ⚠ ${fmt(cepStats.over.length)} hors seuil`:''}`}
    ])}
    ${marginBarCard([[cepStats,{label:'Cep',unit:'kWhEP/m².an'}],[cepnrStats,{label:'Cep,nr',unit:'kWhEP/m².an'}],[bbioStats,{label:'Bbio',unit:'points'}],[ticStats,{label:'TIC',unit:'°C'}],[dhStats,{label:'Confort d’été (DH)',unit:'°C·h',digits:0}]],{kicker:'MARGE AU SEUIL',title:'De combien les opérations restent-elles sous leur seuil ?',id:'energy'})}
    <div class="obs-section-title"><div><span>01</span><h2>Transitions énergétiques</h2></div><p>Les vecteurs sont regroupés en catégories comparables : Gaz, Électricité, PAC, CET, RCU, Bois / biomasse, etc.</p></div>
    <div class="obs-grid-2">
      <article class="obs-card obs-flow-card"><div class="obs-card-head"><div><span>CHAUFFAGE</span><h2>Vecteurs avant → après travaux</h2></div><small>Clique d’abord sur un vecteur à gauche</small></div>${transitionFlow(filteredOperations({ignoreCrossKey:'transition:heatingBefore:heatingAfter'}),'heatingBefore','heatingAfter','Chauffage','heating')}</article>
      <article class="obs-card obs-flow-card"><div class="obs-card-head"><div><span>ECS</span><h2>Vecteurs avant → après travaux</h2></div><small>Clique d’abord sur un vecteur à gauche</small></div>${transitionFlow(filteredOperations({ignoreCrossKey:'transition:ecsBefore:ecsAfter'}),'ecsBefore','ecsAfter','ECS','ecs')}</article>
    </div>
    ${rcuGuard(ops)}
    <div class="obs-section-title"><div><span>02</span><h2>Avant → après travaux</h2></div><p>Médianes sur les opérations ayant la valeur avant ET après ; une valeur plus basse traduit un bâtiment plus performant.</p></div>
    <div class="obs-grid-2 obs-grid-even">
      <article class="obs-card"><div class="obs-card-head"><div><span>UBAT</span><h2>Transmission thermique avant / projet</h2></div><small>W/m²·K · plage plausible ${fmt(core.UBAT_RANGE[0],1)}–${fmt(core.UBAT_RANGE[1])}</small></div>${beforeAfterMedianBlock(ubat,{unit:'W/m²·K',digits:2,rangeNote:`${fmt(core.UBAT_RANGE[0],1)}–${fmt(core.UBAT_RANGE[1])} W/m².K`})}</article>
      <article class="obs-card"><div class="obs-card-head"><div><span>CEP</span><h2>Cep initial → Cep après travaux</h2></div><small>kWhEP/m².an</small></div>${beforeAfterMedianBlock(cepBA,{unit:'kWhEP/m².an',digits:1})}</article>
    </div>
    <div class="obs-section-title"><div><span>03</span><h2>D’où vient le Cep ?</h2></div><p>Décomposition moyenne des usages et vecteurs lorsqu’ils sont renseignés dans la source.</p></div>
    <div class="obs-grid-2">
      <article class="obs-card"><div class="obs-card-head"><div><span>PAR USAGE</span><h2>Contribution moyenne au Cep</h2></div><div class="obs-card-head-tools"><small>kWhEP/m².an</small>${energyCepViewToggle('usage')}</div></div>${metricAverageVisual(ops,[['cepCooling','Refroidissement'],['cepLighting','Éclairage'],['cepAuxVent','Auxiliaires ventilation'],['cepAuxDist','Auxiliaires distribution'],['cepMobility','Déplacement occupants']],'usage')}</article>
      <article class="obs-card"><div class="obs-card-head"><div><span>PAR VECTEUR</span><h2>Contribution moyenne au Cep</h2></div><div class="obs-card-head-tools"><small>kWhEP/m².an</small>${energyCepViewToggle('vector')}</div></div>${metricAverageVisual(ops,[['cepElectricity','Électricité'],['cepGas','Gaz'],['cepDistrict','Réseau de chaleur'],['cepWood','Bois / biomasse']],'vector')}</article>
    </div>`;
  }

  function transitionFlow(ops,beforeKey,afterKey,label,focusKey){
    const dpeMode=['dpeEnergyBefore','dpeGesBefore'].includes(beforeKey);
    const flowOps=dpeMode?(ops||[]).filter(o=>dpeLetter(o,beforeKey)&&dpeLetter(o,afterKey)):(ops||[]);
    const before=countBy(flowOps,o=>transitionValue(o,beforeKey)).slice(0,12), after=countBy(flowOps,o=>transitionValue(o,afterKey)).slice(0,12);
    if(!before.length||!after.length) return '<div class="obs-empty">Données de transition insuffisantes.</div>';
    const matrix=new Map();
    flowOps.forEach(o=>{const a=transitionValue(o,beforeKey),b=transitionValue(o,afterKey);matrix.set(`${a}\u0000${b}`,(matrix.get(`${a}\u0000${b}`)||0)+1);});
    const transitionKey=`transition:${beforeKey}:${afterKey}`;
    const activeTransition=state.crossFilters.find(f=>f.key===transitionKey);
    const activeParts=activeTransition?String(activeTransition.value).split('\u0001'):[];
    let focus=state.flowFocus[focusKey]||activeParts[0]||'';
    if(focus&&!before.some(x=>norm(x.name)===norm(focus))) focus='';
    const rows=Math.max(before.length,after.length), H=Math.max(330,rows*58), ys=(i,n)=>((i+.5)*H/n);
    const focusRow=before.findIndex(x=>norm(x.name)===norm(focus));
    const flows=focus?after.map((b,j)=>({name:b.name,count:matrix.get(`${focus}\u0000${b.name}`)||0,j})).filter(x=>x.count>0):[];
    const maxFlow=Math.max(1,...flows.map(x=>x.count));
    const curves=focusRow>=0?flows.map(x=>{const y1=ys(focusRow,before.length),y2=ys(x.j,after.length),w=2+12*Math.sqrt(x.count/maxFlow),value=`${focus}\u0001${x.name}`,active=activeTransition&&String(activeTransition.value)===value,degraded=!dpeMode&&core.isRcu(focus)&&!core.isRcu(x.name)&&x.name!=='Non précisé';return `<g class="obs-flow-link ${active?'is-active':''} ${degraded?'is-degraded':''}" style="${dpeMode?'':vectorColorStyle(focus)}" ${crossAttrs(transitionKey,value,`${label} : ${focus} → ${x.name}`)}><path d="M5 ${y1.toFixed(1)} C135 ${y1.toFixed(1)},265 ${y2.toFixed(1)},395 ${y2.toFixed(1)}" style="--flow-width:${w.toFixed(1)}"></path><text x="200" y="${((y1+y2)/2-5).toFixed(1)}" text-anchor="middle">${fmt(x.count)}</text></g>`;}).join(''):'';
    const rightCounts=new Map(after.map(x=>[x.name,focus?(matrix.get(`${focus}\u0000${x.name}`)||0):x.value]));
    const nodeTitle=name=>{
      const letter=String(name||'').toUpperCase();
      if(dpeMode&&/^[A-G]$/.test(letter)) return `<span class="obs-flow-dpe-name"><i class="obs-dpe-letter dpe-${letter.toLowerCase()}">${letter}</i><em>Classe ${letter}</em></span>`;
      return `<span class="obs-flow-vector-name"><i style="background:${vectorColor(name)}"></i>${esc(name)}</span>`;
    };
    return `<div class="obs-flow-caption"><span>AVANT TRAVAUX</span><b>${focus?`Trajectoires depuis « ${esc(focus)} »`:(dpeMode?'Choisis une classe à gauche':'Choisis un vecteur à gauche')}</b><span>APRÈS TRAVAUX</span></div><div class="obs-flow ${dpeMode?'obs-flow-dpe':''}" style="--flow-h:${H}px">
      <div class="obs-flow-column before">${before.map(x=>`<button type="button" class="obs-flow-node ${dpeMode?'':'obs-vector-node'} ${norm(x.name)===norm(focus)?'is-selected':''}" style="${dpeMode?'':vectorColorStyle(x.name)}" data-flow-focus="${focusKey}" data-flow-before="${attr(encodeURIComponent(x.name))}">${nodeTitle(x.name)}<b>${fmt(x.value)}</b><small>opération${x.value>1?'s':''} avant travaux</small></button>`).join('')}</div>
      <div class="obs-flow-canvas">${focus?`<svg viewBox="0 0 400 ${H}" preserveAspectRatio="none">${curves}</svg>`:`<div class="obs-flow-hint"><b>←</b><span>${dpeMode?'Clique sur une classe avant travaux pour révéler les transitions.':'Clique sur un vecteur avant travaux pour révéler les transitions.'}</span><b>→</b></div>`}</div>
      <div class="obs-flow-column after">${after.map(x=>{const c=rightCounts.get(x.name)||0,value=`${focus}\u0001${x.name}`,active=focus&&activeTransition&&String(activeTransition.value)===value;return `<button type="button" class="obs-flow-node ${dpeMode?'':'obs-vector-node'} ${focus?'is-reachable':''} ${c?'has-value':''} ${active?'is-selected':''}" style="${dpeMode?'':vectorColorStyle(x.name)}" ${focus&&c?crossAttrs(transitionKey,value,`${label} : ${focus} → ${x.name}`):''}>${nodeTitle(x.name)}<b>${fmt(c)}</b><small>${focus?`transition${c>1?'s':''} depuis ${esc(shorten(focus,18))}`:`opération${c>1?'s':''} après travaux`}</small></button>`}).join('')}</div>
    </div>`;
  }

  // V6.13 : signalement des petits échantillons (moyenne affichée mais à lire avec prudence).
  const MIN_SAMPLE=5;
  function lowSample(n){n=Number(n)||0;return n>0&&n<MIN_SAMPLE?` · <b class="obs-low-sample" title="Moins de ${MIN_SAMPLE} valeurs : moyenne peu représentative">⚠ échantillon faible (n = ${fmt(n)})</b>`:'';}
  function averageRaw(ops,key){const vals=ops.map(o=>rawNumber(o,key)).filter(v=>v!==null);return {avg:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,count:vals.length,population:ops.length,coverage:ops.length?100*vals.length/ops.length:0};}
  // V6.51 : classe médiane (et non plus moyenne arrondie) ; gain = médiane des gains des opérations ayant avant ET après.
  function averageDpe(ops,key){const vals=ops.map(o=>dpeLetter(o,key)).filter(Boolean).map(l=>'ABCDEFG'.indexOf(l)+1).sort((a,b)=>a-b);if(!vals.length)return {avg:null,count:0,label:'—'};const med=vals[Math.floor((vals.length-1)/2)];return {avg:med,count:vals.length,label:'ABCDEFG'[med-1]};}
  function medianDpeGain(ops,b,a){const g=ops.map(o=>core.dpeGain(o,b,a)).filter(Boolean).map(x=>x.gain);return g.length?core.quantile(g.sort((x,y)=>x-y),.5):null;}

  function dpeVisualSummary(db,da,gb,ga,ops=[]){
    const gainEnergy=medianDpeGain(ops,'dpeEnergyBefore','dpeEnergyAfter'), gainGes=medianDpeGain(ops,'dpeGesBefore','dpeGesAfter');
    const badge=(letter,kind)=>`<b class="obs-dpe-chevron dpe-${String(letter||'').toLowerCase()} ${kind}">${esc(letter||'—')}</b>`;
    return `<article class="obs-card obs-dpe-hero"><div class="obs-card-head"><div><span>AVANT / APRÈS</span><h2>DPE énergie & GES</h2></div><small>Classes médianes de la sélection filtrée · gain médian par opération</small></div><div class="obs-dpe-hero-grid"><section><i class="obs-dpe-hero-icon">ϟ</i><div><span>Classe énergie</span><div class="obs-dpe-route"><small>Avant</small>${badge(db.label,'before')}<em>→</em>${badge(da.label,'after')}<small>Après</small></div><strong>${gainEnergy===null?'Gain non calculable':`Gain médian ${gainEnergy>0?'+':''}${fmt(gainEnergy,1)} classe${Math.abs(gainEnergy)>1?'s':''}`}</strong></div></section><section><i class="obs-dpe-hero-icon purple">◒</i><div><span>Classe GES</span><div class="obs-dpe-route"><small>Avant</small>${badge(gb.label,'before')}<em>→</em>${badge(ga.label,'after')}<small>Après</small></div><strong>${gainGes===null?'Gain non calculable':`Gain médian ${gainGes>0?'+':''}${fmt(gainGes,1)} classe${Math.abs(gainGes)>1?'s':''}`}</strong></div></section></div></article>`;
  }

  function renderCarbon(){
    const ops=filteredTechnicalOperations(), transitionOps=applyMatrixSelection(ops), ice=core.stats(ops,'icEnergy'), icc=core.stats(ops,'icConstruction'), db=averageDpe(transitionOps,'dpeEnergyBefore'), da=averageDpe(transitionOps,'dpeEnergyAfter'), gb=averageDpe(transitionOps,'dpeGesBefore'), ga=averageDpe(transitionOps,'dpeGesAfter');
    const iceStats=core.thresholdMargin(ops,'icEnergy','icEnergyMax'), iccStats=core.thresholdMargin(ops,'icConstruction','icConstructionMax'), stockStats=core.valueSpread(ops,'stockC');
    const underKpi=(st,l)=>{const c=st.n+st.over.length;return {label:`${l} sous seuil`,value:c?`${fmt(st.underRate,1)} %`:'—',note:`${fmt(st.n)} / ${fmt(c)} comparables${st.margin!==null?` · marge médiane ${Math.round(100*st.margin)} %`:''}`};};
    return `${pageHead('carbon',`<div class="obs-selection-note">${fmt(ops.length)} opération${ops.length>1?'s':''} technique${ops.length>1?'s':''}</div>`)}${analyticsToolbar()}${kpiGrid([
      {label:'IC Énergie projet médian',value:ice.median===null?'—':fmt(ice.median,1),note:ice.n?`${fmt(ice.n)} opérations renseignées · moyenne ${fmt(ice.mean,1)}, tirée par les extrêmes`:'aucune valeur renseignée',sample:ice.n},
      {...underKpi(iceStats,'IC Énergie'),crossKey:'threshold:icEnergy',crossValue:'under',crossLabel:'IC Énergie sous seuil'},
      {label:'IC Construction projet médian',value:icc.median===null?'—':fmt(icc.median,1),note:icc.n?`${fmt(icc.n)} opérations renseignées · moyenne ${fmt(icc.mean,1)}, tirée par les extrêmes`:'aucune valeur renseignée',sample:icc.n},
      {...underKpi(iccStats,'IC Construction'),crossKey:'threshold:icConstruction',crossValue:'under',crossLabel:'IC Construction sous seuil'}
    ])}
    ${dpeVisualSummary(db,da,gb,ga,transitionOps)}${(matrixSelectionValues('mention').length||matrixSelectionValues('performance').length)?`<div class="obs-dpe-matrix-scope"><b>Périmètre Label & performance</b><span>${esc(matrixSelectionSummary(transitionOps))}</span><small>${fmt(transitionOps.length)} opération${transitionOps.length>1?'s':''} technique${transitionOps.length>1?'s':''} retenue${transitionOps.length>1?'s':''} pour les transitions DPE/GES.</small></div>`:''}
    <div class="obs-section-title"><div><span>01</span><h2>Marge des émissions carbone sous les maximums</h2></div><p>Le point est la médiane des ratios valeur ÷ seuil ; le trait noir est le seuil.</p></div>
    ${marginBarCard([[iceStats,{label:'IC Énergie',unit:'kgCO₂e/m²'}],[iccStats,{label:'IC Construction',unit:'kgCO₂e/m²'}],[stockStats,{label:'Stock C',unit:'kgC/m²'}]],{kicker:'MARGE AU SEUIL',title:'IC Énergie, IC Construction et Stock C',id:'carbon'})}
    <div class="obs-section-title"><div><span>02</span><h2>DPE avant / après travaux</h2></div><p>Une étiquette ne peut pas se dégrader avec des travaux : toute dégradation est affichée en rouge et signalée en Qualité & données.</p></div>
    ${dpeStaircaseCard('energy')}${dpeStaircaseCard('ges')}`;
  }

  function numericHistogram(ops,key,label,bins=6){
    const vals=ops.map(o=>rawNumber(o,key)).filter(v=>v!==null);
    if(!vals.length) return '<div class="obs-empty">Aucune valeur numérique disponible.</div>';
    let min=Math.min(...vals),max=Math.max(...vals);
    if(min===max){ const value=`${min}\u0001${max}`;return `<button class="obs-hist-single ${activeCross(`range:${key}`,value)?'is-active':''}" ${crossAttrs(`range:${key}`,value,`${label} : ${fmt(min,1)}`)}><b>${fmt(vals.length)}</b><span>${esc(label)} = ${fmt(min,1)}</span></button>`; }
    const step=(max-min)/bins, ranges=[];
    for(let i=0;i<bins;i++){const lo=min+i*step,hi=i===bins-1?max:min+(i+1)*step;const count=vals.filter(v=>v>=lo&&(i===bins-1?v<=hi:v<hi)).length;ranges.push({lo,hi,count});}
    const peak=Math.max(1,...ranges.map(r=>r.count));
    return `<div class="obs-histogram">${ranges.map((r,i)=>{const value=`${r.lo}\u0001${r.hi}`,active=activeCross(`range:${key}`,value);return `<button class="obs-hist-bin ${active?'is-active':''}" ${crossAttrs(`range:${key}`,value,`${label} : ${fmt(r.lo,1)} – ${fmt(r.hi,1)}`)}><span class="obs-hist-count">${fmt(r.count)}</span><i style="height:${Math.max(6,100*r.count/peak)}%"></i><small>${fmt(r.lo,0)}${i===ranges.length-1?`–${fmt(r.hi,0)}`:''}</small></button>`}).join('')}</div>`;
  }



  function renderOperations(){
    const ops=filteredOperations(), groupMode=state.operationsEntityView==='groups';
    const toggle=`<label class="obs-entity-switch"><span>Projets</span><input type="checkbox" data-operations-entity-toggle="1" ${groupMode?'checked':''}><i></i><span>Groupes MOA</span></label>`;
    if(groupMode)return `${pageHead('operations',`<div class="obs-selection-note">${fmt(uniq(ops.map(o=>o.moaGroup||'Non précisé')).length)} groupe${uniq(ops.map(o=>o.moaGroup||'Non précisé')).length>1?'s':''}</div>`)}${analyticsToolbar()}<article class="obs-card"><div class="obs-card-head"><div><span>PORTEFEUILLES</span><h2>Vue par groupe MOA</h2></div><div class="obs-card-head-tools">${toggle}</div></div>${moaGroupCards(ops)}</article>`;
    return `${pageHead('operations',`<div class="obs-selection-note">${fmt(ops.length)} projet${ops.length>1?'s':''}</div>`)}${analyticsToolbar()}<article class="obs-card"><div class="obs-card-head"><div><span>DRILL-DOWN</span><h2>Projets de la sélection</h2></div><div class="obs-card-head-tools">${toggle}${tableViewToggle('operations',state.operationsTableView,['list','tiles'])}<button class="obs-card-action" data-export-current="csv">Exporter CSV</button></div></div>${operationsTable(ops)}</article>`;
  }

  function moaGroupCards(ops){
    const map=new Map();(ops||[]).forEach(o=>{const name=o.moaGroup||'Non précisé',k=norm(name);if(!map.has(k))map.set(k,{name,ops:[],moas:new Set(),dwellings:0,buildings:0});const g=map.get(k);g.ops.push(o);if(o.moa)g.moas.add(o.moa);g.dwellings+=Number(o.dwellings)||0;g.buildings+=Number(o.buildings)||0;});
    const rows=[...map.values()].sort((a,b)=>b.ops.length-a.ops.length||a.name.localeCompare(b.name,'fr'));
    if(!rows.length)return '<div class="obs-empty">Aucun groupe MOA dans cette sélection.</div>';
    return `<div class="obs-moa-group-grid">${rows.map(g=>`<button type="button" class="obs-moa-group-card" data-moa-group-card="${attr(g.name)}"><span>GROUPE MOA</span><strong>${esc(g.name)}</strong><div><b>${fmt(g.moas.size)}<small>MOA</small></b><b>${fmt(g.ops.length)}<small>projets</small></b><b>${fmt(g.dwellings)}<small>logements</small></b></div><footer>Ouvrir la fiche groupe →</footer></button>`).join('')}</div>`;
  }

  function operationsTable(ops){
    if(!ops.length)return '<div class="obs-empty">Aucun projet ne correspond aux filtres actuels.</div>';
    const model=paged(ops,state.operationsPage,15);state.operationsPage=model.page;
    if(state.operationsTableView==='tiles'){
      return `<div class="obs-operation-tiles">${model.items.map(o=>`<button type="button" class="obs-operation-tile" data-op-code="${attr(o.code)}"><span class="obs-operation-tile-code">Projet · ${esc(o.code)}</span><strong>${esc(o.name)}</strong><small>${esc(o.moa)}</small><div><span>⌖ ${esc([o.city,departmentName(o.department)].filter(Boolean).join(' · '))}</span><span>◆ ${esc(o.referential)}</span></div><footer><span class="obs-pill ${o.status==='cancelled'?'red':(o.status==='incomplete'?'warn':'')}">${esc(o.rawStatus||STATUS_LABELS[o.status]||o.status)}</span><b>${fmt(o.dwellings)} lgts</b></footer></button>`).join('')}</div>${paginationHtml('operations',model)}`;
    }
    return `<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Code</th><th>Projet</th><th>MOA</th><th>Localisation</th><th>Référentiel</th><th>Avancement</th><th>Logements</th></tr></thead><tbody>${model.items.map(o=>`<tr data-op-code="${attr(o.code)}"><td><strong>${esc(o.code)}</strong></td><td>${esc(o.name)}</td><td>${esc(o.moa)}</td><td>${esc([o.city,departmentName(o.department)].filter(Boolean).join(' · '))}</td><td>${esc(o.referential)}</td><td><span class="obs-pill ${o.status==='cancelled'?'red':(o.status==='incomplete'?'warn':'')}">${esc(o.rawStatus||STATUS_LABELS[o.status]||o.status)}</span></td><td>${fmt(o.dwellings)}</td></tr>`).join('')}</tbody></table>${paginationHtml('operations',model)}</div>`;
  }

  // V6.53 : Croiser les données — axes par défaut intelligents, effectifs, échelle robuste, couleurs, vue tableau.
  const CROSS_METRICS=['surface','dwellings','buildings','cep','cepMax','cepnr','cepnrMax','bbio','bbioMax','tic','ticRef','dh','dhMax','cepBefore','cepAfter','ubatBefore','ubatAfter','roofR','wallR','floorR','icEnergy','icEnergyMax','icConstruction','icConstructionMax'];
  const CROSS_PALETTE=['#06402b','#2c6e9b','#d49a32','#8e5ea2','#4b9881','#c94c4c','#6f9cb9','#b4a24a'];
  const crossLabel=k=>core.dictByKey[k]?.label||k, crossUnit=k=>core.dictByKey[k]?.unit||'';
  function crossMetricOptions(selected,counts){
    return CROSS_METRICS.filter(k=>core.dictByKey[k]).sort((a,b)=>(counts[b]||0)-(counts[a]||0)).map(k=>{const n=counts[k]||0;return `<option value="${attr(k)}" ${selected===k?'selected':''} ${n||selected===k?'':'disabled'}>${esc(crossLabel(k))} ${n?`(${fmt(n)})`:'— aucune donnée'}</option>`;}).join('');
  }
  function crossColorModel(pts){
    const mode=state.crossColor, carbonAxis=[state.crossX,state.crossY].includes('icConstruction');
    if(mode==='carbon'&&carbonAxis){const bands=[['current-2028','Niveau courant → seuil 2028','#C94C4C'],['2028-2031','2028 → 2031','#2C6E9B'],['2031','Niveau 2031 atteint / dépassé','#168456']];return {get:p=>{const b=core.carbonBand(p.op);return {key:b.key,color:b.color};},legend:bands.map(([k,l,c])=>({key:k,label:l,color:c,count:pts.filter(p=>core.carbonBand(p.op).key===k).length}))};}
    const value=mode==='status'?(p=>p.op.status||'unknown'):mode==='mention'?(p=>cachedOperationTags(p.op,'mention')[0]||'Sans mention'):(p=>p.op.referential||'Non précisé');
    const label=mode==='status'?(v=>STATUS_LABELS[v]||v):(v=>v);
    const counts=new Map();pts.forEach(p=>{const v=value(p);counts.set(v,(counts.get(v)||0)+1);});
    const ranked=[...counts].sort((a,b)=>b[1]-a[1]), top=ranked.slice(0,mode==='status'?12:7), colors=new Map(top.map(([v],i)=>[v,mode==='status'?(STATUS_COLORS[v]||'#9AA8A2'):CROSS_PALETTE[i]]));
    const crossKey=mode==='status'?'status':mode==='mention'?'mention':'referential';
    const legend=top.map(([v,n])=>({key:v,label:label(v),color:colors.get(v),count:n,...(['Sans mention','Non précisé'].includes(v)?{}:{crossKey,crossValue:v})}));
    const rest=ranked.slice(top.length).reduce((t,[,n])=>t+n,0);if(rest)legend.push({key:'__other',label:'Autres',color:'#9AA8A2',count:rest});
    return {get:p=>({key:value(p),color:colors.get(value(p))||'#9AA8A2'}),legend};
  }
  function crossScatterSvg(vis,{threshold,carbon,t2028,t2031,colors,anon}){
    const X=state.crossX,Y=state.crossY,W=940,H=520,pad={l:76,r:30,t:24,b:64};
    const logOk=state.crossLog&&vis.every(p=>p.x>0&&p.y>0), tf=v=>logOk?Math.log10(v):v, inv=v=>logOk?10**v:v;
    let xs=vis.map(p=>tf(p.x)),ys=vis.map(p=>tf(p.y));let minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    if(threshold&&!logOk){minX=minY=Math.min(minX,minY,0);maxX=maxY=Math.max(maxX,maxY);}
    if(carbon){[t2028,t2031].forEach(t=>{if(Y==='icConstruction'){minY=Math.min(minY,tf(t));maxY=Math.max(maxY,tf(t));}if(X==='icConstruction'){minX=Math.min(minX,tf(t));maxX=Math.max(maxX,tf(t));}});}
    if(minX===maxX){minX-=1;maxX+=1}if(minY===maxY){minY-=1;maxY+=1}const dx=(maxX-minX)*.05,dy=(maxY-minY)*.06,zx=!logOk&&minX>=0,zy=!logOk&&minY>=0;minX-=dx;maxX+=dx;minY-=dy;maxY+=dy;if(zx)minX=Math.max(minX,0);if(zy)minY=Math.max(minY,0);
    const sx=v=>pad.l+(tf(v)-minX)/(maxX-minX)*(W-pad.l-pad.r),sy=v=>H-pad.b-(tf(v)-minY)/(maxY-minY)*(H-pad.t-pad.b);
    let grid='';for(let i=0;i<=5;i++){const gx=pad.l+i*(W-pad.l-pad.r)/5,gy=pad.t+i*(H-pad.t-pad.b)/5;grid+=`<line x1="${gx}" y1="${pad.t}" x2="${gx}" y2="${H-pad.b}"/><text x="${gx}" y="${H-38}" text-anchor="middle">${fmt(inv(minX+i*(maxX-minX)/5),1)}</text><line x1="${pad.l}" y1="${gy}" x2="${W-pad.r}" y2="${gy}"/><text x="${pad.l-10}" y="${gy+4}" text-anchor="end">${fmt(inv(maxY-i*(maxY-minY)/5),1)}</text>`;}
    let ref='';
    if(threshold){const lo=inv(Math.max(minX,minY)),hi=inv(Math.min(maxX,maxY));ref=`<line class="obs-scatter-ref" x1="${sx(lo).toFixed(1)}" y1="${sy(lo).toFixed(1)}" x2="${sx(hi).toFixed(1)}" y2="${sy(hi).toFixed(1)}"/><text class="obs-scatter-ref-label" x="${(sx(hi)-6).toFixed(1)}" y="${(sy(hi)+14).toFixed(1)}" text-anchor="end">y = x · sous la ligne = sous le seuil</text>`;}
    else if(vis.length){const mx=core.quantile(vis.map(p=>p.x).sort((a,b)=>a-b),.5),my=core.quantile(vis.map(p=>p.y).sort((a,b)=>a-b),.5);ref=`<line class="obs-scatter-median" x1="${sx(mx).toFixed(1)}" y1="${pad.t}" x2="${sx(mx).toFixed(1)}" y2="${H-pad.b}"/><line class="obs-scatter-median" x1="${pad.l}" y1="${sy(my).toFixed(1)}" x2="${W-pad.r}" y2="${sy(my).toFixed(1)}"/><text class="obs-scatter-ref-label" x="${(sx(mx)+5).toFixed(1)}" y="${pad.t+12}">médiane ${fmt(mx,1)}</text><text class="obs-scatter-ref-label" x="${W-pad.r-4}" y="${(sy(my)-5).toFixed(1)}" text-anchor="end">médiane ${fmt(my,1)}</text>`;}
    if(carbon)[[t2028,'2028'],[t2031,'2031']].forEach(([t,l])=>{if(Y==='icConstruction')ref+=`<line class="obs-scatter-milestone" x1="${pad.l}" y1="${sy(t).toFixed(1)}" x2="${W-pad.r}" y2="${sy(t).toFixed(1)}"/><text class="obs-scatter-ref-label" x="${pad.l+6}" y="${(sy(t)-5).toFixed(1)}">Jalon ${l} · ${fmt(t,0)}</text>`;if(X==='icConstruction')ref+=`<line class="obs-scatter-milestone" x1="${sx(t).toFixed(1)}" y1="${pad.t}" x2="${sx(t).toFixed(1)}" y2="${H-pad.b}"/><text class="obs-scatter-ref-label" x="${(sx(t)+5).toFixed(1)}" y="${H-pad.b-6}">Jalon ${l}</text>`;});
    const tip=p=>[`${core.displayCode(p.op)}`,anon?'':p.op.name,`${crossLabel(X)} ${fmt(p.x,2)}`,`${crossLabel(Y)} ${fmt(p.y,2)}`,p.ratio===null?'':`ratio Y ÷ X ${fmt(p.ratio,2)}`].filter(Boolean).join(' · ');
    return `<svg class="obs-scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="${attr(`Nuage de points : ${crossLabel(X)} en abscisse, ${crossLabel(Y)} en ordonnée, ${vis.length} opérations${logOk?', échelle logarithmique':''}`)}"><g class="obs-scatter-grid">${grid}</g>${ref}<text class="obs-scatter-axis" x="${W/2}" y="${H-10}" text-anchor="middle">${esc(crossLabel(X))}${crossUnit(X)?` · ${esc(crossUnit(X))}`:''}${logOk?' · échelle log':''}</text><text class="obs-scatter-axis" transform="translate(18 ${H/2}) rotate(-90)" text-anchor="middle">${esc(crossLabel(Y))}${crossUnit(Y)?` · ${esc(crossUnit(Y))}`:''}</text><g>${vis.map(p=>`<circle class="obs-scatter-point" data-scatter-op="${attr(p.op.code)}"  cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="6.5" fill="${colors.get(p).color}"><title>${esc(tip(p))}</title></circle>`).join('')}</g></svg>`;
  }
  function crossTableRows(pts){return [...pts].sort((a,b)=>(b.ratio??-Infinity)-(a.ratio??-Infinity)||b.y-a.y);}
  function crossTable(pts,anon){
    const model=paged(crossTableRows(pts),state.crossTablePage,15);state.crossTablePage=model.page;
    return `<div class="obs-table-wrap"><table class="obs-table obs-cross-table"><thead><tr><th>Code</th>${anon?'':'<th>Projet</th>'}<th>${esc(crossLabel(state.crossX))}</th><th>${esc(crossLabel(state.crossY))}</th><th>Ratio Y ÷ X</th><th>Avancement</th></tr></thead><tbody>${model.items.map(p=>`<tr data-scatter-op="${attr(p.op.code)}" tabindex="0"><td><strong>${esc(core.displayCode(p.op))}</strong></td>${anon?'':`<td>${esc(p.op.name||'')}</td>`}<td>${fmt(p.x,2)}</td><td>${fmt(p.y,2)}</td><td>${p.ratio===null?'—':fmt(p.ratio,2)}</td><td>${esc(STATUS_LABELS[p.op.status]||p.op.rawStatus||'—')}</td></tr>`).join('')}</tbody></table>${paginationHtml('cross',model)}</div>`;
  }
  function crossCsv(pts,anon){
    const cell=v=>`"${String(v??'').replace(/"/g,'""')}"`, num=v=>v===null||v===undefined?'':String(Math.round(v*1000)/1000).replace('.',',');
    const header=['Code',...(anon?[]:['Projet']),crossLabel(state.crossX),crossLabel(state.crossY),'Ratio Y ÷ X','Avancement'];
    return [header,...crossTableRows(pts).map(p=>[core.displayCode(p.op),...(anon?[]:[p.op.name||'']),num(p.x),num(p.y),num(p.ratio),STATUS_LABELS[p.op.status]||p.op.rawStatus||''])].map(r=>r.map(cell).join(';')).join('\n');
  }
  let crossLastPoints=[];
  function renderCrossData(){
    const ops=filteredTechnicalOperations(), anon=!!privacy()?.enabled?.();
    const counts=core.crossMetricCounts(ops,CROSS_METRICS), best=core.bestCrossPair(ops);
    if(!state.crossUserSet&&best){state.crossX=best.x;state.crossY=best.y;}
    const X=state.crossX,Y=state.crossY,pts=core.crossPoints(ops,X,Y),n=pts.length,threshold=core.isThresholdPair(X,Y),carbon=[X,Y].includes('icConstruction');
    if(!carbon&&state.crossColor==='carbon')state.crossColor='referential';
    const firstIc=ops.find(o=>rawNumber(o,'icConstruction')!==null)||{}, th=core.carbonThresholds(firstIc), t2028=th?.y2028??589.63, t2031=th?.y2031??498.16;
    const ox=core.robustOutliers(pts.map(p=>p.x)), oy=core.robustOutliers(pts.map(p=>p.y)), out=pts.filter(p=>ox.isOut(p.x)||oy.isOut(p.y)), vis=state.crossShowOut?pts:pts.filter(p=>!out.includes(p));
    crossLastPoints=pts;
    const colors=crossColorModel(vis), colorMap={get:p=>colors.get(p)};
    const toolbar=`<div class="obs-cross-toolbar"><div class="obs-view-toggle obs-cross-view" role="group" aria-label="Affichage"><button type="button" class="${state.crossView!=='table'?'is-active':''}" data-cross-view="scatter">Nuage</button><button type="button" class="${state.crossView==='table'?'is-active':''}" data-cross-view="table">Tableau</button></div>
      ${state.crossView==='table'?`<button type="button" class="obs-card-action" data-cross-export ${n?'':'disabled'}>Exporter CSV</button>`:`<label>Couleur<select data-cross-color>${[['referential','par référentiel'],['status','par avancement'],['mention','par mention'],...(carbon?[['carbon','par jalon carbone']]:[])].map(([v,l])=>`<option value="${v}" ${state.crossColor===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="obs-cross-check"><input type="checkbox" data-cross-log ${state.crossLog?'checked':''} ${pts.length&&pts.every(p=>p.x>0&&p.y>0)?'':'disabled'}> Échelle log</label>`}</div>`;
    const sample=n===0?`<div class="obs-empty obs-cross-help"><b>Aucune opération ne possède à la fois « ${esc(crossLabel(X))} » et « ${esc(crossLabel(Y))} ».</b>${best&&best.n?`<button type="button" class="obs-card-action" data-cross-pair="${attr(best.x)}|${attr(best.y)}">Afficher ${esc(crossLabel(best.x))} × ${esc(crossLabel(best.y))} (${fmt(best.n)} opérations)</button>`:'<span>Aucune paire d’indicateurs n’est renseignée dans la sélection.</span>'}</div>`:'';
    const outNote=out.length?`<div class="obs-cross-out"><button type="button" class="obs-link-btn" data-cross-outliers>⚠ ${fmt(out.length)} valeur${out.length>1?'s':''} hors cadre ${state.crossShowOut?'(affichée'+(out.length>1?'s':'')+' : recadrer)':'(au-delà du 99e percentile) : afficher'}</button><span>${uniq(out.map(p=>core.displayCode(p.op))).slice(0,10).map(c=>`<button type="button" class="obs-margin-code" data-op-code="${attr(c)}">${esc(c)}</button>`).join('')}</span></div>`:'';
    const legend=n&&state.crossView!=='table'?`<div class="obs-cross-legend">${colors.legend.map(l=>l.crossKey?`<button type="button" class="${activeCross(l.crossKey,l.crossValue)?'is-active':''}" ${crossAttrs(l.crossKey,l.crossValue,`${state.crossColor==='status'?'Avancement':state.crossColor==='mention'?'Mention':'Référentiel'} : ${l.label}`)}><i style="background:${l.color}"></i>${esc(l.label)} <small>${fmt(l.count)}</small></button>`:`<span><i style="background:${l.color}"></i>${esc(l.label)} <small>${fmt(l.count)}</small></span>`).join('')}</div>`:'';
    const body=!n?sample:state.crossView==='table'?crossTable(pts,anon):`${legend}<div class="obs-scatter-wrap">${crossScatterSvg(vis,{threshold,carbon,t2028,t2031,colors:colorMap,anon})}</div>`;
    return `${pageHead('crossdata',`<div class="obs-selection-note">${fmt(ops.length)} opération${ops.length>1?'s':''} technique${ops.length>1?'s':''}</div>`)}${analyticsToolbar()}<article class="obs-card obs-cross-card"><div class="obs-card-head"><div><span>NUAGE DE POINTS</span><h2>Croisement de deux indicateurs</h2></div><div class="obs-cross-selectors"><label>Axe X<select data-cross-metric="x" aria-label="Indicateur de l’axe X">${crossMetricOptions(X,counts)}</select></label><label>Axe Y<select data-cross-metric="y" aria-label="Indicateur de l’axe Y">${crossMetricOptions(Y,counts)}</select></label></div></div>
      ${toolbar}<p class="obs-cross-count"><b>${fmt(n)}</b> opération${n>1?'s':''} avec les deux indicateurs${n>0&&n<5?` · <b class="obs-low-sample">⚠ échantillon faible</b>`:''}${!state.crossUserSet&&best?' · paire choisie automatiquement (la plus renseignée)':''}${threshold?' · les points sous la ligne y = x sont sous leur seuil':''}</p>${outNote}${body}
      <div class="obs-scatter-help">${carbon?`Jalons carbone : 2028 ${fmt(t2028,2)} · 2031 ${fmt(t2031,2)} kgCO₂e/m² (seuils détectés automatiquement). `:''}Survol d’un point : code, X, Y et ratio. Clic : fiche de l’opération technique.</div></article>`;
  }
  function renderDictionary(){
    return `${pageHead('dictionary')}<article class="obs-card"><div class="obs-card-head"><div><span>RÉFÉRENTIEL DES DONNÉES</span><h2>Définitions, calculs et règles de lecture</h2></div><small>${fmt((core?.dictionary||[]).length)} variables documentées</small></div><div class="obs-dictionary-help"><b>Comment lire ce dictionnaire ?</b><span>Chaque ligne précise ce que mesure la donnée, son unité, sa source et la règle appliquée par l’Observatoire Prestaterre. Les données calculées ou normalisées sont explicitement distinguées des données sources.</span></div>${dictionaryTable()}</article>`;
  }


  function qualityIssueTable(ops){
    if(!core?.qualitySummary)return '<div class="obs-empty">Moteur qualité indisponible.</div>';
    const q=core.qualitySummary(ops), rows=[];q.reports.forEach(({op,report})=>report.issues.filter(i=>i.severity!=='info').forEach(i=>rows.push({op,issue:i})));
    const model=paged(rows,state.qualityIssuePage,15);state.qualityIssuePage=model.page;
    if(!rows.length)return '<div class="obs-empty obs-quality-ok">✓ Aucun contrôle bloquant ou avertissement détecté sur la sélection.</div>';
    return `<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Niveau</th><th>Projet</th><th>Contrôle</th><th>Action</th></tr></thead><tbody>${model.items.map(x=>`<tr><td><span class="obs-quality-severity ${x.issue.severity}">${x.issue.severity==='error'?'Erreur':'Alerte'}</span></td><td><strong>${esc(x.op.code)}</strong><br><small>${esc(x.op.name)}</small></td><td>${esc(x.issue.label)}</td><td><button type="button" class="obs-link-btn" data-op-code="${attr(x.op.code)}">Ouvrir la fiche</button></td></tr>`).join('')}</tbody></table>${paginationHtml('quality-issues',model)}</div>`;
  }
  function coverageRows(projects,technicalOps){
    const projectKeys=['moa','department','referential','dwellings','buildings'];
    const technicalKeys=['bbio','cep','dh','roofR','wallR','floorR','icEnergy','icConstruction','dpeEnergyBefore','dpeEnergyAfter'];
    return [...projectKeys.map(key=>({key,populationType:'Projet',...core.coverage(projects,key)})),...technicalKeys.map(key=>({key,populationType:'Opération technique',...core.coverage(technicalOps,key)}))].map(c=>({...c,label:core.dictByKey[c.key]?.label||c.key})).sort((a,b)=>a.rate-b.rate);
  }
  function dictionaryReading(d){
    const k=d?.key||'';
    if(['bbio','cep','dh','icEnergy','icConstruction'].includes(k))return 'Comparer au seuil/max associé. Une valeur inférieure au seuil est plus performante ou conforme au critère considéré.';
    if(['bbioMax','cepMax','dhMax','icEnergyMax','icConstructionMax','icConstruction2028','icConstruction2031'].includes(k))return 'Valeur de référence/seuil : elle sert de borne de comparaison, pas de performance projet.';
    if(['roofR','wallR','floorR'].includes(k))return 'Plus R est élevé, plus la résistance thermique de la paroi est importante.';
    if(['ubatBefore','ubatAfter'].includes(k))return 'Plus Ubat est faible, plus l’enveloppe est performante thermiquement.';
    if(k.startsWith('dpe'))return 'Classe A = meilleure performance ; classe G = moins bonne. Lire avant/après pour mesurer l’évolution.';
    if(k==='dwellings'||k==='buildings')return 'Effectif brut du projet ; les agrégats généraux de l’Observatoire Prestaterre dédupliquent les projets par Code interne.';
    if(k==='status')return 'Étape de la colonne BC (8 étapes, dont Proposition commerciale en cours pour les lignes sans code interne) ; les affaires perdues/abandonnées/annulées restent hors statistiques actives.';
    return d?.type==='calculated'?'Valeur calculée par l’Observatoire Prestaterre à partir des données sources et des règles documentées.':'Valeur issue de la source ; l’interpréter selon sa définition, son unité et le périmètre filtré.';
  }
  function dictionaryTable(){
    const q=norm(state.dictionarySearch), rows=(core?.dictionary||[]).filter(d=>!q||norm([d.label,d.key,d.definition,d.source,d.unit,d.method,dictionaryReading(d)].join(' ')).includes(q));
    const model=paged(rows,state.dictionaryPage,15);state.dictionaryPage=model.page;
    return `<div class="obs-table-searchbar"><input type="search" data-table-search="dictionary" value="${attr(state.dictionarySearch)}" placeholder="Rechercher une donnée, une unité, une source…"><span>${fmt(rows.length)} définition${rows.length>1?'s':''}</span></div><div class="obs-table-wrap"><table class="obs-table obs-dictionary"><thead><tr><th>Donnée</th><th>Définition</th><th>Source</th><th>Unité</th><th>Calcul / traitement</th><th>Comment lire</th></tr></thead><tbody>${model.items.map(d=>`<tr><td><strong>${esc(d.label)}</strong><br><small>${esc(d.key)}</small></td><td>${esc(d.definition)}</td><td>${esc(d.source)}</td><td>${esc(d.unit||'—')}</td><td>${esc(d.method)}</td><td>${esc(dictionaryReading(d))}</td></tr>`).join('')}</tbody></table>${paginationHtml('dictionary',model)}</div>`;
  }
  function renderQuality(){
    const ops=filteredOperations(), technicalOps=filteredTechnicalOperations(), q=core?.qualitySummary?core.qualitySummary(ops):{avgScore:0,errors:0,warnings:0,withIssues:0}, cov=core?coverageRows(ops,technicalOps):[],dup=core?.duplicateSummary?.(ops)||{duplicateCodes:0,duplicateNames:0},geo=core?.geoIssues?.(ops)||0;
    const thresholdIssues=q.reports?.reduce((n,r)=>n+r.report.issues.filter(i=>String(i.code||'').startsWith('threshold:')).length,0)||0;
    return `${pageHead('quality')}${analyticsToolbar()}${kpiGrid([{label:'Complétude / cohérence',value:`${fmt(q.avgScore,0)} %`,note:'indice transparent basé sur contrôles',metric:''},{label:'Projets avec anomalie',value:fmt(q.withIssues),note:`sur ${fmt(ops.length)} projets`,metric:''},{label:'Doublons potentiels',value:fmt(dup.duplicateCodes+dup.duplicateNames),note:`${fmt(dup.duplicateCodes)} codes · ${fmt(dup.duplicateNames)} noms`,metric:''},{label:'Incohérences géographiques',value:fmt(geo),note:'code postal / département',metric:''}])}<div class="obs-quality-checks"><div><span>Seuils dépassés / incohérents</span><b>${fmt(thresholdIssues)}</b><small>énergie, confort ou carbone</small></div><div><span>Erreurs bloquantes</span><b>${fmt(q.errors)}</b><small>données essentielles manquantes</small></div><div><span>Alertes</span><b>${fmt(q.warnings)}</b><small>valeurs atypiques ou cohérence</small></div></div><div class="obs-grid-2wide"><article class="obs-card"><div class="obs-card-head"><div><span>COUVERTURE STATISTIQUE</span><h2>Disponibilité des indicateurs</h2></div><small>${fmt(ops.length)} projets · ${fmt(technicalOps.length)} opérations techniques</small></div><div class="obs-coverage-list">${cov.map(c=>`<button type="button" class="obs-coverage-row" data-audit-label="${attr(c.label)}" data-audit-metric="${attr(c.key)}"><span><b>${esc(c.label)}</b><small>${esc(c.populationType)} · ${fmt(c.available)} renseignées · ${fmt(c.missing)} manquantes</small></span><i><em style="width:${Math.max(0,Math.min(100,c.rate)).toFixed(1)}%"></em></i><strong>${fmt(c.rate,1)} %</strong></button>`).join('')}</div></article><article class="obs-card"><div class="obs-card-head"><div><span>RÈGLES DE FIABILITÉ</span><h2>Contrôles automatiques</h2></div><small>15 lignes par page</small></div>${qualityIssueTable(ops)}</article></div><div class="obs-grid-2wide">${progressQualityCard(ops)}${unreadableValuesCard(ops)}</div>`;
  }
  // V6.13 : contrôle de la colonne d'avancement (liste fermée).
  function progressQualityCard(ops){
    const d=runtime().progress||null, pct1=v=>fmt(100*(Number(v)||0),1);
    const empty=ops.filter(o=>o.status==='unknown'&&o.progressState!=='invalid').length, invalidOps=ops.filter(o=>o.progressState==='invalid');
    const counts=PROGRESS_ORDER.map(k=>({k,v:ops.filter(o=>o.status===k).length}));
    const head=`<div class="obs-card-head"><div><span>AVANCEMENT</span><h2>Colonne « ${esc(RULES?.PROGRESS_SOURCE_HEADER||'Opération: Évaluation: Statut')} »</h2></div><small>valeurs admises : ${esc(PROGRESS_ORDER.map(k=>STATUS_LABELS[k]).join(' · '))}</small></div>`;
    if(!d) return `<article class="obs-card">${head}<div class="obs-empty">Aucun diagnostic disponible (source non connectée).</div></article>`;
    const status=d.found?`<p class="obs-progress-diag ${d.warning?'is-warn':'is-ok'}"><b>Colonne utilisée : « ${esc(d.header)} »${d.column?` · colonne ${esc(d.column)} de la Sheet`:''}</b>${d.ratio!==undefined?` · ${pct1(d.ratio)} % des valeurs reconnues`:''}${d.origin&&d.origin!=='nom attendu'?` · détectée par ${esc(d.origin)}`:''}${d.warning?`<br>${esc(d.message)}`:''}</p>`:`<p class="obs-progress-diag is-error"><b>${esc(d.message||'Colonne d’avancement non trouvée.')}</b><br>L’avancement est affiché « Non renseigné » tant que la colonne n’est pas corrigée dans la Google Sheet.</p>`;
    const rejected=(d.checked||[]).filter(c=>c.header!==d.header);
    const rejectedHtml=rejected.length?`<p class="obs-progress-diag is-warn">Colonne${rejected.length>1?'s':''} écartée${rejected.length>1?'s':''} : ${rejected.map(c=>`« ${esc(c.header)} » (${pct1(c.ratio)} % conformes${c.invalidValues?.length?`, ex. ${esc(c.invalidValues.slice(0,3).map(x=>x.value).join(', '))}`:''})`).join(' ; ')}</p>`:'';
    const invalidByValue=countBy(invalidOps,o=>o.rawStatus||'(vide)').slice(0,8);
    const invalidHtml=invalidOps.length?`<p class="obs-progress-diag is-warn"><b>${fmt(invalidOps.length)} projet${invalidOps.length>1?'s':''} avec une valeur hors liste</b> : ${invalidByValue.map(x=>`« ${esc(x.name)} » ×${fmt(x.value)}`).join(' · ')}</p>`:'';
    const y=runtime().years||null, yearLine=(diag,label,expected)=>diag?.header?`<b>${label}</b> : colonne « ${esc(diag.header)} »${diag.column?` (${esc(diag.column)})`:''}${diag.legacy?.header?`, sinon « ${esc(diag.legacy.header)} »${diag.legacy.column?` (${esc(diag.legacy.column)})`:''}`:''}`:`<b>${label}</b> : colonne « ${esc(expected)} » ${diag?.match==='ambigu'?'ambiguë (plusieurs colonnes possibles)':'introuvable'}`;
    const dup=(runtime().duplicateHeaders||[]);const dupHtml=dup.length?`<p class="obs-progress-diag is-warn"><b>${fmt(dup.length)} nom${dup.length>1?'s':''} de colonne en double dans la Sheet</b> : ${dup.slice(0,8).map(x=>`« ${esc(x.header)} » (colonnes ${esc(x.letters.join(', '))})`).join(' · ')}. Pour l’avancement, la colonne ${esc(d.column||'BC')} est lue par sa position.</p>`:'';
    const yearsHtml=y?`<p class="obs-progress-diag ${y.certification?.header&&y.created?.header?'':'is-warn'}">${yearLine(y.certification,'Année de certification',RULES?.CERTIFICATION_DATE_HEADER||'Date de décision de certification')}<br>${yearLine(y.created,'Année de création',RULES?.CREATION_DATE_HEADER||'Date de création')}</p>`:'';
    const rec=d.reconciliation, rc=d.rowCounts||null, fbCol=d.fallback?.column||'AV', fbHead=d.fallback?.header||'État du dossier';
    const recHtml=rec&&rc?`<div class="obs-progress-recon"><h3>Contrôle ligne à ligne de l’avancement</h3><p class="obs-progress-diag">Pour comparer avec la Google Sheet : filtre la colonne ${esc(d.column||'BC')} (puis « ${esc(fbHead)} », colonne ${esc(fbCol)}, pour les lignes dont BC est vide) et compte les lignes par valeur. Les deux colonnes sont complémentaires : BC pour les opérations avec code interne, « ${esc(fbHead)} » pour les lignes historiques.</p><div class="obs-table-wrap"><table class="obs-table obs-progress-recon-table"><thead><tr><th>Avancement lu</th><th>Lignes en ${esc(d.column||'BC')}</th><th>Lignes en ${esc(fbCol)} (${esc(fbHead)})</th><th>Lignes sans avancement</th><th>Projets</th><th>dont annulés / abandonnés</th><th>Dans le tunnel</th></tr></thead><tbody>${(()=>{const all=sourceOperations(),cells=k=>{const p=all.filter(o=>o.status===k),x=p.filter(o=>o.analysisExcluded).length;return `<td>${fmt(p.length)}</td><td>${fmt(x)}</td><td><b>${fmt(p.length-x)}</b></td>`;};const rows=PROGRESS_ORDER.map(k=>`<tr class="${k==='proposal'?'is-proposal':''}"><td>${esc(STATUS_LABELS[k])}</td><td>${k==='proposal'?'—':fmt(rc.primary[k]||0)}</td><td>${k==='proposal'?'—':fmt(rc.fallback[k]||0)}</td><td>${k==='proposal'?fmt(rc.proposal):'—'}</td>${cells(k)}</tr>`);rows.push(`<tr class="is-unknown"><td>Non renseigné</td><td>${fmt(rc.invalidTotals?.primary||0)}</td><td>${fmt(rc.invalidTotals?.fallback||0)}</td><td>${fmt(rc.emptyCoded)}</td>${cells('unknown')}</tr>`);return rows.join('');})()}</tbody></table></div><p class="obs-progress-diag">« Lignes en ${esc(d.column||'BC')} » doit correspondre exactement au filtre de la colonne ${esc(d.column||'BC')} dans la Sheet. « Proposition commerciale en cours » = ligne sans code interne <b>et</b> sans avancement ni en ${esc(d.column||'BC')} ni en ${esc(fbCol)}. « Non renseigné » = ligne avec code interne mais sans avancement exploitable. Le tunnel compte des <b>projets</b> (un code interne = un projet) et retire les affaires annulées ou abandonnées (colonne Statut).</p>
      ${(rc.invalidValues.primary.length||rc.invalidValues.fallback.length)?`<p class="obs-progress-diag is-warn"><b>Valeurs non reconnues</b> : ${[...rc.invalidValues.primary.map(v=>`${esc(d.column||'BC')} « ${esc(v.value)} » ×${fmt(v.count)}`),...rc.invalidValues.fallback.map(v=>`${esc(fbCol)} « ${esc(v.value)} » ×${fmt(v.count)}`)].join(' · ')}</p>`:''}
      <ol class="obs-progress-steps"><li><b>${fmt(rec.sourceRows)}</b> lignes lues dans la Sheet, dont <b>${fmt(rec.rowsWithoutCode)}</b> sans code interne (${fmt(rc.noCodeFromFallback)} ont leur avancement dans « ${esc(fbHead)} », ${fmt(rc.proposal)} n’en ont aucun)</li><li><b>${fmt(rec.projects)}</b> projets après regroupement par code interne (sans code : par numéro de contrat)${rec.multiRowProjects?` (${fmt(rec.multiRowProjects)} projets ont plusieurs lignes : leur avancement global est l’étape la moins avancée de leurs lignes ; la fiche détaillée de chaque opération garde le statut exact de sa ligne)`:''}</li><li><b>${fmt(rec.excludedProjects)}</b> projets perdus / abandonnés / annulés (colonne Statut), hors tunnel</li><li><b>${fmt(rec.projects-rec.excludedProjects)}</b> projets dans le tunnel d’avancement (avant filtres)</li></ol>
      ${rec.conflictCount?`<p class="obs-progress-diag is-warn"><b>${fmt(rec.conflictCount)} projet${rec.conflictCount>1?'s':''} avec des statuts différents selon les lignes</b> : ${rec.conflicts.slice(0,12).map(c=>`${esc(c.code)} (${c.keys.map(k=>esc(STATUS_LABELS[k]||k)).join(' / ')} → retenu : ${esc(STATUS_LABELS[c.retained]||c.retained)})`).join(' · ')}${rec.conflictCount>12?' …':''}</p>`:''}
      <p class="obs-progress-diag"><button type="button" class="obs-card-action" data-copy-progress-report>Copier le diagnostic de l’avancement</button> <small data-copy-progress-report-status></small></p></div>`:'';

    return `<article class="obs-card obs-progress-card">${head}${status}${rejectedHtml}${invalidHtml}${dupHtml}${recHtml}${yearsHtml}<div class="obs-progress-counts">${counts.map(c=>`<span><i style="background:${STATUS_COLORS[c.k]}"></i>${esc(STATUS_LABELS[c.k])}<b>${fmt(c.v)}</b></span>`).join('')}<span><i style="background:${STATUS_COLORS.unknown}"></i>Non renseigné<b>${fmt(empty)}</b></span></div></article>`;
  }
  // V6.13.6 : texte de diagnostic compact (sans URL ni donnée client) à copier-coller pour le support.
  function progressReportText(){
    const rt=runtime(),d=rt.progress||{},rec=d.reconciliation||{},rc=d.rowCounts||{},fb=d.fallback||{},sm=rt.sourceMeta||{};
    const all=engine.getOperations?engine.getOperations():[], a=engine.aggregateTunnel(all);
    const line=(label,obj)=>`${label} : ${PROGRESS_ORDER.map(k=>`${STATUS_LABELS[k]} ${obj?.[k]||0}`).join(' | ')}`;
    const lst=v=>(v||[]).map(x=>`« ${x.value} » ×${x.count}`).join(', ')||'aucune';
    return [
      'DIAGNOSTIC AVANCEMENT — Observatoire '+(document.querySelector('.obs-version b')?.textContent||''),
      `Navigateur : ${navigator.userAgent}`,
      `Source : ${rt.mode||'?'} ; en-têtes ligne ${sm.headerRow||'?'} ; 1re ligne de données ${sm.firstDataRow||'?'} ; chargé le ${rt.lastLoadedAt||'?'}`,
      `Lignes annoncées par la Sheet : ${sm.totalRows??'?'} (colonnes : ${sm.lastColumn??'?'}) ; lignes lues non vides : ${rec.sourceRows??'?'} ; projets : ${rec.projects??'?'} ; lignes sans code interne : ${rec.rowsWithoutCode??'?'}`,
      `En-têtes en double dans la Sheet : ${(rt.duplicateHeaders||[]).map(x=>`« ${x.header} » (colonnes ${x.letters.join(', ')})`).join(' ; ')||'aucun'}`,
      `Colonne principale : ${d.header?`« ${d.header} » colonne ${d.column||'?'} (${d.ratio!==undefined?Math.round(d.ratio*100):'?'} % reconnu)`:'INTROUVABLE'}${d.warning?' — ALERTE : '+d.message:''}`,
      `Colonne de repli : ${fb.header?`« ${fb.header} » colonne ${fb.column||'?'}`:'INTROUVABLE'}`,
      line('Lu en colonne principale (lignes)',rc.primary),
      line('Lu en colonne de repli (lignes)',rc.fallback),
      `Sans code ni avancement (→ proposition commerciale) : ${rc.proposal??'?'} ; avec code sans avancement : ${rc.emptyCoded??'?'}`,
      `Valeurs non reconnues colonne principale : ${lst(rc.invalidValues?.primary)}`,
      `Valeurs non reconnues colonne de repli : ${lst(rc.invalidValues?.fallback)}`,
      line('Tunnel (projets actifs)',a.counts)+` | Non renseigné ${a.unknown||0} | Annulés/abandonnés/perdus ${a.cancelled||0}`,
      `Projets à plusieurs lignes : ${rec.multiRowProjects??'?'} ; avec statuts différents : ${rec.conflictCount??'?'}`
    ].join('\n');
  }

  // V6.13 : valeurs numériques présentes mais illisibles (jamais converties en chiffre).
  function unreadableValuesCard(ops){
    const list=[];
    if(core?.unreadableValues&&core?.numericKeys)ops.forEach(o=>core.numericKeys.forEach(k=>core.unreadableValues(o,k).forEach(u=>list.push({...u,code:o.code,label:core.dictByKey?.[k]?.label||core.dateKeys?.[k]||k}))));
    const byField=countBy(list,u=>u.label).slice(0,10);
    const head=`<div class="obs-card-head"><div><span>LECTURE DES NOMBRES</span><h2>Valeurs non interprétées</h2></div><small>${fmt(list.length)} cellule${list.length>1?'s':''} exclue${list.length>1?'s':''} des moyennes</small></div>`;
    if(!list.length) return `<article class="obs-card">${head}<div class="obs-empty">Toutes les valeurs numériques renseignées sont lisibles.</div></article>`;
    const rows=list.slice(0,40).map(u=>`<tr><td><strong>${esc(u.code)}</strong>${u.row>1?`<br><small>ligne ${fmt(u.row)}</small>`:''}</td><td>${esc(u.label)}</td><td><code>${esc(u.raw)}</code></td><td>${esc(u.reason)}</td></tr>`).join('');
    return `<article class="obs-card">${head}<p class="obs-progress-diag">${byField.map(x=>`${esc(x.name)} : <b>${fmt(x.value)}</b>`).join(' · ')}</p><div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Projet</th><th>Donnée</th><th>Valeur saisie</th><th>Raison</th></tr></thead><tbody>${rows}</tbody></table>${list.length>40?`<p class="obs-progress-diag">… et ${fmt(list.length-40)} autres. Corriger la Google Sheet puis actualiser.</p>`:''}</div></article>`;
  }


  function renderReports(){
    return `${pageHead('reports')}<div class="obs-report-cards"><article class="obs-report-card"><div class="icon">▣</div><h3>Générateur de rapports</h3><p>Ouvre la dernière version d’Obslide : slides 16:9, slides Exigences, cartographie, exports PPTX fidèle, PNG / SVG / PDF et Google Slides.</p><button data-open-generator="1">Ouvrir le générateur ↗</button></article><article class="obs-report-card"><div class="icon">⇩</div><h3>Exporter la sélection</h3><p>Exporter les opérations correspondant aux filtres globaux et analytiques actuels pour retraitement dans Excel.</p><button data-export-current="csv">Exporter CSV</button></article><article class="obs-report-card"><div class="icon">⌁</div><h3>Source projets / opérations</h3><p>Connecter ou actualiser le Google Sheet / Apps Script commun à l’Observatoire et au générateur.</p><button data-open-source="1">Gérer la source</button></article><article class="obs-report-card"><div class="icon">▤</div><h3>Source exigences</h3><p>La rubrique Exigences dispose de sa propre source Google Sheet et lit exclusivement l’onglet RAPPORT.</p><button data-page-link="requirements">Ouvrir Exigences →</button></article></div>`;
  }

  function renderPage(options={}){
    closeMapPopover();
    if(SHARE && !shareReady()){
      pageEl.innerHTML=SHARE.gateHtml();
      const fw=document.querySelector('.obs-filterbar-wrap'); if(fw)fw.hidden=true;
      const ts=searchEl?.closest('.obs-search'); if(ts)ts.hidden=true;
      if(demoBanner) demoBanner.hidden=true;
      return;
    }
    const scrollSnapshot=captureUiScroll();
    const renderers={overview:renderOverview,territories:renderTerritories,stakeholders:renderStakeholders,certification:renderCertification,performance:renderPerformance,requirements:()=>window.NEWOSB_REQUIREMENTS?.render?.()||'<div class="obs-empty">Module Exigences indisponible.</div>',solutions:renderSolutions,energy:renderEnergy,carbon:renderCarbon,crossdata:renderCrossData,presentation:renderPresentation,operations:renderOperations,quality:renderQuality,dictionary:renderDictionary,reports:renderReports};
    state.renderToken++;
    const token=state.renderToken;
    pageEl.innerHTML=(renderers[state.page]||renderOverview)();
    pageEl.querySelectorAll('button:not([type])').forEach(btn=>btn.type='button');
    decoratePresentationButtons();
    decorateAuditButtons();
    const requirementsMode=state.page==='requirements';
    const isolatedMode=requirementsMode||state.page==='presentation';
    const filterWrap=document.querySelector('.obs-filterbar-wrap'); if(filterWrap){filterWrap.hidden=state.page==='presentation';filterWrap.classList.toggle('is-requirements',requirementsMode);}
    placeRequirementFilters(requirementsMode);
    const topSearch=searchEl?.closest('.obs-search'); if(topSearch)topSearch.hidden=isolatedMode;
    if(demoBanner) demoBanner.hidden=isolatedMode ? true : runtime().connected;
    if(!isolatedMode){ countEl.textContent=fmt(filteredOperations().length); renderFilterDependencies(); }
    updateFilterPanelBadge(requirementsMode);
    if(state.page==='presentation'){ fitPresentationItems(pageEl); fitPresentationPreview(); }
    applyLayout();
    restoreUiScroll(scrollSnapshot);
    if(state.page==='territories') hydrateTerritoryMap(token);
    if(state.page==='overview') hydrateOverviewMap(token);
    if(requirementsMode) window.NEWOSB_REQUIREMENTS?.afterRender?.();
  }

  // V6.21 : panneau de filtres vertical à droite, repliable. Sur l'onglet Exigences, il accueille les
  // filtres de cet onglet (les événements sont transmis au module Exigences).
  const FILTER_PANEL_KEY='newosb_filters_panel_collapsed';
  const mainEl=document.querySelector('.obs-main');
  let reqFilterHost=null;
  function applyFilterPanel(collapsed){
    if(!mainEl)return;
    mainEl.classList.toggle('filters-collapsed',collapsed);
    const btn=document.querySelector('[data-filter-panel-toggle]');
    if(btn){btn.setAttribute('aria-expanded',collapsed?'false':'true');btn.title=collapsed?'Afficher les filtres':'Replier les filtres';const ic=btn.querySelector('.obs-filter-toggle-icon');if(ic)ic.textContent=collapsed?'‹':'›';}
  }
  function trackGlobalFilterToggle(){
    filtersEl?.addEventListener('toggle',e=>{const d=e.target;if(!d?.matches?.('.obs-check-filter'))return;const key=d.querySelector('[data-global-filter-search]')?.dataset.globalFilterSearch||'';if(d.open)state.openGlobalFilter=key;else if(state.openGlobalFilter===key)state.openGlobalFilter='';},true);
  }
  function setupFilterPanel(){
    trackGlobalFilterToggle();
    const wrap=document.querySelector('.obs-filterbar-wrap');
    if(!wrap||wrap.dataset.panel==='1')return;
    wrap.dataset.panel='1';
    wrap.insertAdjacentHTML('afterbegin','<div class="obs-filter-panel-head"><button type="button" class="obs-filter-toggle" data-filter-panel-toggle aria-expanded="true" aria-controls="obsFilters"><span class="obs-filter-toggle-icon" aria-hidden="true">›</span><b>Filtres</b><i data-filter-active-count hidden></i></button></div>');
    reqFilterHost=document.createElement('div');reqFilterHost.className='obs-req-filter-host';reqFilterHost.hidden=true;wrap.appendChild(reqFilterHost);
    const fwd={click:'handleClick',change:'handleChange',input:'handleInput',keyup:'handleKeyup'};
    Object.keys(fwd).forEach(t=>reqFilterHost.addEventListener(t,e=>{window.NEWOSB_REQUIREMENTS?.[fwd[t]]?.(e);}));
    // Un menu ouvert d'un clic reste ouvert si les filtres sont redessinés (chargement en arrière-plan, etc.).
    reqFilterHost.addEventListener('toggle',e=>{const d=e.target;if(!d?.matches?.('.req-check-filter'))return;const key=d.querySelector('[data-req-filter-search]')?.dataset.reqFilterSearch||'';window.NEWOSB_REQUIREMENTS?.setOpenFilter?.(d.open?key:'',d.open);},true);
    reqFilterHost.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-req-filter-search]'))e.stopPropagation();});
    wrap.addEventListener('click',e=>{if(!e.target.closest('[data-filter-panel-toggle]'))return;const collapsed=!mainEl.classList.contains('filters-collapsed');applyFilterPanel(collapsed);try{localStorage.setItem(FILTER_PANEL_KEY,collapsed?'1':'0');}catch{}});
    let stored=null;try{stored=localStorage.getItem(FILTER_PANEL_KEY);}catch{}
    applyFilterPanel(stored===null?window.innerWidth<1180:stored==='1');
  }
  function placeRequirementFilters(active){
    if(!reqFilterHost)return;
    reqFilterHost.innerHTML='';
    reqFilterHost.hidden=!active;
    if(!active)return;
    pageEl.querySelectorAll('.req-filterbar,.req-share-lock,.req-active').forEach(el=>reqFilterHost.appendChild(el));
  }
  function updateFilterPanelBadge(requirementsMode){
    const badge=document.querySelector('[data-filter-active-count]');if(!badge)return;
    const n=requirementsMode?(reqFilterHost?reqFilterHost.querySelectorAll('.req-check-filter.has-selection').length:0):Object.keys(state.filters).filter(k=>globalFilterValues(k).length).length+state.crossFilters.length;
    badge.hidden=!n;badge.textContent=String(n);badge.title=`${n} filtre${n>1?'s':''} actif${n>1?'s':''}`;
  }

  function filterOptions(){
    const ops=baseOperations(), selectedRegions=globalFilterValues('region');
    const depOps=selectedRegions.length?ops.filter(o=>selectedRegions.some(r=>norm(operationRegion(o))===norm(r))):ops;
    return {
      year:uniq(ops.map(o=>o.year)).filter(v=>String(v).trim()!=='').sort((a,b)=>Number(a)-Number(b)), createdYear:uniq(ops.map(o=>o.createdYear)).filter(v=>String(v).trim()!=='').sort((a,b)=>Number(a)-Number(b)), referential:uniq(ops.map(o=>o.referential)), programType:uniq(ops.map(o=>o.programType||PROGRAM_TYPE_MISSING)).sort((a,b)=>programTypeOrder(a)-programTypeOrder(b)), moaGroup:uniq(ops.map(o=>o.moaGroup||'Non précisé')),
      status:[...PROGRESS_ORDER,'unknown'].filter(k=>ops.some(o=>o.status===k)), moa:uniq(ops.map(o=>o.moa)), region:uniq(ops.map(o=>operationRegion(o))), department:uniq(depOps.map(o=>o.department)).sort((a,b)=>String(a).localeCompare(String(b),'fr',{numeric:true})),
      profile:uniq(ops.map(o=>o.profile||'Non précisé')), socialZone:uniq(ops.map(o=>o.socialZone||'Non précisé'))
    };
  }
  function syncMoaSelectionFromGroups(){
    const selectedGroups=globalFilterValues('moaGroup');
    const previousAuto=new Set((state.autoMoaFromGroup||[]).map(norm));
    const manual=globalFilterValues('moa').filter(m=>!previousAuto.has(norm(m)));
    const auto=selectedGroups.length?uniq(baseOperations().filter(o=>selectedGroups.some(g=>norm(g)===norm(o.moaGroup||'Non précisé'))).map(o=>o.moa).filter(Boolean)):[];
    state.autoMoaFromGroup=auto;
    state.filters.moa=uniq([...manual,...auto]);
  }

  function reconcileTerritoryGlobalFilters(changedKey){
    if(changedKey!=='region')return;
    const validDeps=filterOptions().department||[];
    state.filters.department=globalFilterValues('department').filter(d=>validDeps.some(v=>String(v)===String(d)));
    const regions=globalFilterValues('region');
    if(regions.length===1){focusTerritoryRegion(regions[0]);state.mapOperationGrouping='department';state.territorySummaryPage=1;state.territoryPage=1;}else{resetTerritoryMapFocus();state.mapOperationGrouping='region';}
  }

  function globalFilterSummary(key){
    const vals=globalFilterValues(key);
    if(!vals.length)return 'Tous';
    if(vals.length===1)return String(vals[0]);
    return `${vals.length} sélectionnés`;
  }
  const GLOBAL_FILTER_DEFS=[['year','Année certification',v=>v],['createdYear','Année de création',v=>v],['referential','Référentiel',v=>v],['programType','Type de programme',v=>v],['moaGroup','Groupe MOA',v=>v],['status','Avancement',v=>STATUS_LABELS[v]||v],['moa','Maître d’ouvrage',v=>v],['region','Région',v=>v],['department','Département',v=>`${v} · ${departmentName(v)}`],['profile','Profil',v=>v],['socialZone','Zonage',v=>v]];
  // V6.22 : sur un lien partagé, seuls les filtres autorisés par l'auteur du lien restent modifiables.
  function shareAllowedFilters(){return SHARE?(SHARE.info?.allowedFilters?.global||[]).map(String):null;}
  function shareFilterBlocked(key){const allowed=shareAllowedFilters();return !!allowed&&!allowed.includes(String(key));}
  function renderFilters(){
    if(SHARE&&!shareReady()){ filtersEl.innerHTML=''; return; }
    const scrollSnapshot=captureUiScroll();
    const allowed=shareAllowedFilters();
    const defs=allowed?GLOBAL_FILTER_DEFS.filter(([key])=>allowed.includes(key)):GLOBAL_FILTER_DEFS;
    const options=defs.length?filterOptions():{};
    const lock=SHARE?SHARE.lockedFiltersHtml(baseOperations().length):'';
    filtersEl.innerHTML=lock+defs.map(([key,label,labeller])=>{
      const values=options[key]||[],selected=globalFilterValues(key),query=norm(state.filterSearch?.[key]||'');
      const placeholder=`Rechercher dans ${String(label).toLowerCase()}…`;
      const search=`<label class="obs-check-search"><span>⌕</span><input type="search" data-global-filter-search="${key}" value="${attr(state.filterSearch?.[key]||'')}" placeholder="${attr(placeholder)}" autocomplete="off"></label>`;
      return `<details class="obs-check-filter ${selected.length?'has-selection':''}" ${state.openGlobalFilter===key?'open':''}><summary><span>${esc(label)}</span><b>${esc(selected.length===1?labeller(selected[0]):globalFilterSummary(key))}</b></summary><div class="obs-check-menu" data-scroll-key="global-filter-${key}">${search}<div class="obs-check-actions"><button type="button" data-global-filter-all="${key}">Tout cocher</button><button type="button" data-global-filter-clear="${key}">Effacer</button></div>${values.length?values.map(v=>{const text=labeller(v),hidden=query&&!norm(text).includes(query);return `<label data-filter-option="${key}" class="${hidden?'is-search-hidden':''}" ${hidden?'hidden':''}><input type="checkbox" data-global-filter-check="${key}" value="${attr(v)}" ${globalFilterHas(key,v)?'checked':''}><span>${esc(text)}</span></label>`;}).join(''):'<small>Aucune valeur disponible</small>'}</div></details>`;
    }).join('');
    restoreUiScroll(scrollSnapshot);
  }

  function updateDataModalWording(){
    const modal=document.getElementById('dataConnectModal'); if(!modal)return;
    const kicker=modal.querySelector('.data-kicker'); if(kicker)kicker.textContent='OBSERVATOIRE PRESTATERRE · MULTI-SOURCES';
    const intro=modal.querySelector('.data-modal-head p'); if(intro)intro.textContent='L’Observatoire Prestaterre et le générateur de rapports utilisent la même base de projets et opérations techniques. Les dashboards V04 ajoutent une source dédiée Exigences (onglet RAPPORT) en plus de la base d’opérations, tout en conservant la cartographie, les flux énergétiques et le traitement enveloppe / Cep.';
    const help=modal.querySelector('.data-connected-help'); if(help)help.innerHTML='<b>Les filtres globaux et analytiques se combinent.</b><br>Un clic dans un graphique applique un filtre analytique persistant, visible sous forme de pastille dans chaque dashboard.';
    const title=modal.querySelector('.data-filter-title b'); if(title)title.textContent='Filtres globaux de l’Observatoire';
    const modalCount=document.getElementById('dataFilteredCount'); if(modalCount)modalCount.textContent=`${runtime().connected?runtime().count:0} opération${runtime().count>1?'s':''}`;
    if(runtime().connected){const feedback=document.getElementById('dataFeedback');if(feedback){const rt=runtime(),pd=rt.progress,y=rt.years;const parts=[];if(pd){if(pd.found){const nFb=Object.values(pd.rowCounts?.fallback||{}).reduce((a,b)=>a+b,0);parts.push(`Avancement : « ${pd.header} »${pd.column?` (colonne ${pd.column})`:''}${pd.fallback?.header&&nFb?`, puis « ${pd.fallback.header} »${pd.fallback.column?` (colonne ${pd.fallback.column})`:''} quand BC est vide (${fmt(nFb)} lignes)`:''}`);}else parts.push(`⚠ ${pd.message}`);}if(y&&rt.mode!=='demo'){[[y.certification,'Date de décision de certification'],[y.created,'Date de création']].forEach(([d,l])=>{if(!d?.header)parts.push(`⚠ colonne « ${l} » ${d?.match==='ambigu'?'ambiguë':'introuvable'}`);});}feedback.textContent=`${rt.count} projets chargés. L’Observatoire Prestaterre et le générateur utilisent cette source.${parts.length?' '+parts.join(' · ')+'.':''}`;feedback.classList.toggle('is-error',!!(pd&&!pd.found&&rt.mode!=='demo'));}}
  }

  function updateSourceStatus(){
    const rt=runtime();
    sourceDot.classList.toggle('is-on',rt.connected);
    sourceLabel.textContent=rt.connected?`${fmt(rt.count)} projets`:'Données';
    demoBanner.hidden=rt.connected||!!SHARE;
    updateDataModalWording();
  }

  function changePage(page){
    if(!pageMeta[page])page='overview';
    if(SHARE && !SHARE.allowedPage(page)) page=SHARE.landingPage();
    state.page=page;
    document.querySelectorAll('#obsNav [data-page]').forEach(b=>b.classList.toggle('is-active',b.dataset.page===page));
    renderPage();
  }

  function findCodeForDepartmentName(name){
    const dep=engine.departments.find(d=>norm(d.name)===norm(name)); return dep?.code||'';
  }
  function quickFilter(field,value){
    const key=field==='departmentName'?'department':field;
    const finalValue=field==='departmentName'?findCodeForDepartmentName(value):String(value);
    if(!Object.prototype.hasOwnProperty.call(state.filters,key)||!finalValue)return;
    const values=globalFilterValues(key).filter(v=>norm(v)!==norm(finalValue));
    if(!globalFilterHas(key,finalValue))values.push(finalValue);
    state.filters[key]=values;
    renderFilters(); renderPage();
  }

  function crossKeyValueFix(key,value,label){
    if(key==='departmentNameProxy'){
      const code=findCodeForDepartmentName(value);
      return {key:'department',value:code,label:label||`Département : ${value}`};
    }
    if(key==='statusLabelProxy'){
      const status=Object.keys(STATUS_LABELS).find(k=>norm(STATUS_LABELS[k])===norm(value));
      return {key:'status',value:status||value,label:label||`Avancement : ${value}`};
    }
    return {key,value,label};
  }

  let projectWindowEl=null;
  function projectTechnicalOperations(project){
    return (sourceTechnicalOperations()||[]).filter(o=>{
      const parent=String(o.projectCode||'');
      return parent===String(project?.code||'')||(privacy()?.enabled?.()&&privacy().operationCode(parent)===String(project?.code||''));
    });
  }
  function projectTechnicalLabel(op,index){
    const raw=op?.raw||{},candidate=Object.entries(raw).find(([k,v])=>/^(batiment|bâtiment|operation technique|opération technique)$/i.test(String(k).trim())&&String(v??'').trim());
    return candidate?String(candidate[1]).trim():`Bâtiment / opération ${index+1}`;
  }
  function splitProjectTags(value){return String(value||'').split(',').map(x=>x.trim()).filter(Boolean);}
  function projectTags(project,tech){
    const out=[],seen=new Set(),add=v=>{String(v||'').split(/\n|<br\s*\/?\s*>/i).forEach(part=>{const x=part.trim();if(!x)return;const k=norm(x);if(!seen.has(k)){seen.add(k);out.push(x);}});};
    const addCustom=o=>{splitProjectTags(o?.tags).forEach(add);const h=o?.fields?.tags;if(h)(o.rawRows||[o.raw||{}]).forEach(r=>splitProjectTags(r?.[h]).forEach(add));};
    addCustom(project);addCustom(tech);add(project?.nature);add(project?.profile);add(project?.referential);add(project?.moaType);
    cachedOperationTags(project,'mention').forEach(add);cachedOperationTags(project,'performance').forEach(add);
    if(tech){add(tech.structure);add(tech.wallInsulation);add(tech.roofInsulation);add(tech.heatingAfter);add(tech.ventilation);}
    const cy=tech?.constructionYear||project?.constructionYear;if(cy)add(`Construction ${cy}`);
    return out.slice(0,18);
  }
  function projectHasTag(project,tag){const techs=projectTechnicalOperations(project);return [project,...techs].some(o=>projectTags(project,o).some(t=>norm(t)===norm(tag)));}
  function projectAutoDescription(project,tech){
    const text=v=>String(v??'').replace(/<br\s*\/?\s*>/gi,' ').trim();
    const nature=norm(project.nature),parts=[];
    let sentence=/renov/.test(nature)?'Projet de r\u00e9novation':(/neuf/.test(nature)?'Projet de construction neuve':'Projet suivi par Prestaterre');
    if(project.dwellings)sentence+=` de ${fmt(project.dwellings)} logements`;
    if(project.buildings)sentence+=` r\u00e9partis sur ${fmt(project.buildings)} b\u00e2timent${Number(project.buildings)>1?'s':''}`;
    const loc=[project.city,departmentName(project.department)].filter(Boolean).join(' \u00b7 ');
    if(loc)sentence+=`, situ\u00e9 \u00e0 ${loc}`;parts.push(sentence+'.');
    const cy=tech?.constructionYear;if(cy)parts.push(`Construction du b\u00e2timent s\u00e9lectionn\u00e9 : ${text(cy)}.`);
    const ref=tech?.referential||project.referential;if(ref)parts.push(`R\u00e9f\u00e9rentiel : ${text(ref)}.`);
    return parts.join(' ');
  }
  function energyChargeEstimate(op){
    const prices={electricity:.25,gas:.12,district:.14,wood:.10}, factors={electricity:2.3,gas:1,district:1,wood:1};
    const rows=[['electricity','cepElectricity'],['gas','cepGas'],['district','cepDistrict'],['wood','cepWood']].map(([kind,key])=>({kind,key,ep:rawNumber(op,key)})).filter(x=>x.ep!==null&&x.ep>0);
    let cost=0,basis='';
    if(rows.length){rows.forEach(x=>{cost+=(x.ep/factors[x.kind])*prices[x.kind];});basis='décomposition CEP par vecteur renseignée';}
    else{
      const cep=rawNumber(op,'cep')??rawNumber(op,'cepAfter');if(cep===null)return {cost:null,basis:'CEP non renseigné'};
      const vector=norm(`${op.heatingAfter||''} ${op.ecsAfter||''}`);let kind=/rcu|reseau de chaleur/.test(vector)?'district':(/bois|biomasse/.test(vector)?'wood':(/gaz/.test(vector)?'gas':'electricity'));
      cost=(cep/factors[kind])*prices[kind];basis=`CEP global affecté au vecteur dominant ${kind==='district'?'réseau de chaleur':kind==='wood'?'bois / biomasse':kind==='gas'?'gaz':'électricité / PAC'}`;
    }
    return {cost,basis,assumptions:'Hypothèses V6.8 : électricité 0,25 €/kWhEF avec conversion EP→EF 2,30 ; gaz 0,12 €/kWh ; réseau de chaleur 0,14 €/kWh ; bois/biomasse 0,10 €/kWh. Estimation énergétique conventionnelle uniquement : hors abonnement, maintenance, usages non couverts par le CEP, météo réelle et comportement des occupants.'};
  }
  function projectMetric(label,value,unit=''){return `<div class="obs-project-metric"><span>${esc(label)}</span><b>${String(value??'').trim()===''?'—':esc(value)}</b><small>${esc(unit)}</small></div>`;}
  function projectThermalCard(title,icon,structure,insulation,rValue,thickness){
    const rawR=String(rValue??'').trim(),rv=projectUxNumericValue(rawR),th=String(thickness??'').trim(),bar=Number.isFinite(rv)?Math.max(3,Math.min(100,rv/10*100)):0;
    return `<article class="obs-project-envelope-card"><header><i>${icon}</i><div><span>${esc(title)}</span><b>${esc(structure||'Structure non renseignée')}</b></div></header><div class="obs-project-envelope-material"><small>Isolation</small><strong>${esc(insulation||'Non renseignée')}</strong></div><div class="obs-project-thermal-line"><div><span>R thermique</span><b>${rawR?esc(rawR):'—'}<small>${rawR&&!/m²|m2|k\/w/i.test(rawR)?' m²·K/W':''}</small></b></div><div><span>Épaisseur</span><b>${th?esc(th):'—'}<small>${th&&!/mm|cm|m\b/i.test(th)?' mm':''}</small></b></div></div><div class="obs-project-rbar"><i style="width:${bar.toFixed(1)}%"></i></div></article>`;
  }
  function projectVectorCep(op,vector){
    const v=normalizeEnergyVectorFamily(vector);const key=v==='Gaz'?'cepGas':v==='Électricité'||v==='PAC'?'cepElectricity':v==='RCU'?'cepDistrict':v==='Bois / biomasse'?'cepWood':'';return key?rawNumber(op,key):null;
  }
  function projectSystemCard(title,icon,vector,description,cepValue,cepLabel){
    const v=vector||'Non renseigné',cep=cepValue===null||cepValue===undefined?null:Number(cepValue);
    return `<article class="obs-project-system-card" style="${vectorColorStyle(v)}"><header><i>${icon}</i><div><span>${esc(title)}</span><b>${esc(v)}</b></div></header><p>${esc(description||'Description non renseignée')}</p><div class="obs-project-system-foot"><span>${esc(cepLabel||'CEP associé')}</span><strong>${Number.isFinite(cep)?`${fmt(cep,1)} <small>kWhEP/m².an</small>`:'—'}</strong></div></article>`;
  }
  function projectBuildingHtml(project,op){
    if(!op)return '<div class="obs-empty">Aucune opération technique rattachée.</div>';
    const heatVector=op.heatingAfter||op.heatingBefore||'',ecsVector=op.ecsAfter||op.ecsBefore||'',heatCep=projectVectorCep(op,heatVector),ecsCep=projectVectorCep(op,ecsVector),ventCep=rawNumber(op,'cepAuxVent'),coolCep=rawNumber(op,'cepCooling');
    const vectorRows=[['Électricité','cepElectricity'],['Gaz','cepGas'],['Réseau de chaleur','cepDistrict'],['Bois / biomasse','cepWood']].map(([name,key])=>({name,value:rawNumber(op,key)})).filter(x=>x.value!==null&&x.value>0);
    const usageRows=[['Refroidissement','cepCooling'],['Éclairage','cepLighting'],['Aux. ventilation','cepAuxVent'],['Aux. distribution','cepAuxDist'],['Déplacement','cepMobility']].map(([name,key])=>({name,value:rawNumber(op,key)})).filter(x=>x.value!==null&&x.value>0);
    return `<div class="obs-project-building"><section class="obs-project-building-hero"><div><span>BÂTIMENT & ÉQUIPEMENTS</span><h3>Analyse du système constructif & enveloppe</h3><p>Typologie structurelle, menuiseries et lecture thermique des parois pour l'opération / bâtiment sélectionné.</p></div><div class="obs-project-building-kpis">${projectMetric('Structure',normalizeStructureFamily(op.structure||op.wallStructure)||op.structure||'—')}${projectMetric('Ubat projet',rawValue(op,'ubatAfter'),'W/m²·K')}${projectMetric('R façade',rawValue(op,'wallR'),'m²·K/W')}${projectMetric('R toiture',rawValue(op,'roofR'),'m²·K/W')}</div></section><section class="obs-project-section-block"><div class="obs-project-section-head"><div><span>01 · ENVELOPPE</span><h3>Parois et performances thermiques</h3></div><small>Valeurs du bâtiment sélectionné</small></div><div class="obs-project-envelope-grid">${projectThermalCard('Toiture / plancher haut','⌂',op.roofStructure,op.roofInsulation,rawValue(op,'roofR'),rawValue(op,'roofThickness'))}${projectThermalCard('Façades / parois verticales','▦',op.wallStructure,op.wallInsulation,rawValue(op,'wallR'),rawValue(op,'wallThickness'))}${projectThermalCard('Plancher bas','▱',op.floorStructure,op.floorInsulation,rawValue(op,'floorR'),rawValue(op,'floorThickness'))}</div></section><section class="obs-project-section-block"><div class="obs-project-section-head"><div><span>02 · MENUISERIES</span><h3>Composition des baies</h3></div></div><div class="obs-project-window-grid"><article><i>▤</i><span>Matériau</span><b>${esc(op.windowMaterial||'—')}</b></article><article><i>◫</i><span>Vitrage</span><b>${esc(op.windowGlazing||'—')}</b></article><article><i>▥</i><span>Occultations</span><b>${esc(op.windowShading||'—')}</b></article></div></section><section class="obs-project-section-block"><div class="obs-project-section-head"><div><span>03 · CVC & ECS</span><h3>Équipements techniques & consommations CEP associées</h3></div><small>Le CEP par vecteur est un total bâtiment : il n'est pas attribué à un usage lorsqu'il n'est pas distingué dans la source.</small></div><div class="obs-project-system-grid">${projectSystemCard('Chauffage','♨',heatVector,op.heatingModeAfter||op.heatingAfter,heatCep,'CEP du vecteur bâtiment')}${projectSystemCard('Eau chaude sanitaire','♨',ecsVector,op.ecs||op.ecsAfter,ecsCep,'CEP du vecteur bâtiment')}${projectSystemCard('Ventilation','↻','Électricité',op.ventilation,ventCep,'CEP auxiliaires ventilation')}${projectSystemCard('Rafraîchissement','❄',op.cooling&&norm(op.cooling)!=='aucun'?'Électricité':'Aucun',op.cooling||'Aucun',coolCep,'CEP refroidissement')}</div><div class="obs-grid-2 obs-project-building-charts"><article class="obs-card"><div class="obs-card-head"><div><span>CEP PAR VECTEUR</span><h3>Répartition énergétique déclarée</h3></div></div>${vectorRows.length?pieDistribution(vectorRows,{maxItems:8,colorFn:vectorColor}):'<div class="obs-empty">Pas de CEP par vecteur renseigné.</div>'}</article><article class="obs-card"><div class="obs-card-head"><div><span>CEP PAR USAGE</span><h3>Usages disponibles dans OPERATIONS</h3></div></div>${usageRows.length?pieDistribution(usageRows,{maxItems:8}):'<div class="obs-empty">Pas de décomposition CEP par usage disponible.</div>'}</article></div></section></div>`;
  }

  function projectEnergyHtml(project,op){
    if(!op)return '<div class="obs-empty">Aucune opération technique rattachée.</div>';
    const charges=energyChargeEstimate(op),usage=[['Refroidissement','cepCooling'],['Éclairage','cepLighting'],['Aux. ventilation','cepAuxVent'],['Aux. distribution','cepAuxDist'],['Déplacement','cepMobility']].map(([name,key])=>({name,value:rawNumber(op,key)})).filter(x=>x.value!==null&&x.value>0),vectors=[['Électricité','cepElectricity'],['Gaz','cepGas'],['Réseau de chaleur','cepDistrict'],['Bois / biomasse','cepWood']].map(([name,key])=>({name,value:rawNumber(op,key)})).filter(x=>x.value!==null&&x.value>0);
    return `<div class="obs-project-energy"><div class="obs-project-route-grid"><article><span>CHAUFFAGE</span><b class="obs-project-vector-pill" style="${vectorColorStyle(op.heatingBefore||'')}">${esc(op.heatingBefore||'—')}</b><i>→</i><b class="obs-project-vector-pill" style="${vectorColorStyle(op.heatingAfter||'')}">${esc(op.heatingAfter||'—')}</b><small>${esc(op.heatingModeAfter||'')}</small></article><article><span>ECS</span><b class="obs-project-vector-pill" style="${vectorColorStyle(op.ecsBefore||'')}">${esc(op.ecsBefore||'—')}</b><i>→</i><b class="obs-project-vector-pill" style="${vectorColorStyle(op.ecsAfter||op.ecs||'')}">${esc(op.ecsAfter||op.ecs||'—')}</b><small>${esc(op.ecs||'')}</small></article></div><div class="obs-project-metric-grid">${projectMetric('CEP projet',rawValue(op,'cep'),'kWhEP/m².an')}${projectMetric('CEP max',rawValue(op,'cepMax'),'kWhEP/m².an')}${projectMetric('Bbio projet',rawValue(op,'bbio'),'points')}${projectMetric('Bbio max',rawValue(op,'bbioMax'),'points')}${projectMetric('DH projet',rawValue(op,'dh'),'°C·h')}${projectMetric('DH max',rawValue(op,'dhMax'),'°C·h')}${projectMetric('TIC projet',rawValue(op,'tic'),'°C')}${projectMetric('TIC ref',rawValue(op,'ticRef'),'°C')}${projectMetric('Ubat initial',rawValue(op,'ubatBefore'),'W/m²·K')}${projectMetric('Ubat projet',rawValue(op,'ubatAfter'),'W/m²·K')}</div><section class="obs-project-charge"><div><span>ESTIMATION DES CHARGES ÉNERGÉTIQUES</span><strong>${charges.cost===null?'—':`${fmt(charges.cost,1)} €/m².an`}</strong><p>${esc(charges.basis)}</p></div><small>${esc(charges.assumptions||'Le CEP est une consommation conventionnelle et ne constitue pas une facture prévisionnelle.')}</small></section><div class="obs-grid-2 obs-project-cep-split"><article class="obs-card"><div class="obs-card-head"><div><span>CEP PAR USAGE</span><h3>Répartition déclarée</h3></div></div>${usage.length?pieDistribution(usage,{maxItems:8}):'<div class="obs-empty">Pas de décomposition par usage.</div>'}</article><article class="obs-card"><div class="obs-card-head"><div><span>CEP PAR VECTEUR</span><h3>Répartition déclarée</h3></div></div>${vectors.length?pieDistribution(vectors,{maxItems:8,colorFn:vectorColor}):'<div class="obs-empty">Pas de décomposition par vecteur.</div>'}</article></div></div>`;
  }
  function projectDpeBadge(letter){const l=String(letter||'').toUpperCase().match(/[A-G]/)?.[0]||'';return l?`<b class="obs-dpe-chevron dpe-${l.toLowerCase()}">${l}</b>`:'<b class="obs-dpe-chevron">—</b>';}
  function projectValueGauge(label,value,max,unit=''){
    const v=(value===null||value===undefined||value==='')?NaN:Number(value),m=(max===null||max===undefined||max==='')?NaN:Number(max),ok=Number.isFinite(v)&&Number.isFinite(m)&&m>0,ratio=ok?Math.max(0,Math.min(1.25,v/m)):0;
    return `<article class="obs-project-value-gauge"><header><span>${esc(label)}</span><b>${Number.isFinite(v)?fmt(v,1):'—'} <small>${esc(unit)}</small></b></header>${ok?`<div class="obs-project-value-track"><i style="width:${Math.min(100,ratio*100).toFixed(1)}%"></i><b style="left:${Math.min(100,100).toFixed(1)}%"></b></div><footer><span>0</span><strong>Seuil ${fmt(m,1)}</strong></footer>`:'<div class="obs-project-gauge-empty">Seuil ou valeur non renseigné</div>'}</article>`;
  }
  function projectCarbonHtml(project,op){
    if(!op)return '<div class="obs-empty">Aucune opération technique rattachée.</div>';const deB=projectUxLetter(op,'dpeEnergyBefore'),deA=projectUxLetter(op,'dpeEnergyAfter'),dgB=projectUxLetter(op,'dpeGesBefore'),dgA=projectUxLetter(op,'dpeGesAfter');
    return `<div class="obs-project-carbon"><div class="obs-project-carbon-gauges">${projectValueGauge('IC Énergie',rawNumber(op,'icEnergy'),rawNumber(op,'icEnergyMax'),'kgCO₂e/m²')}${projectValueGauge('IC Construction',rawNumber(op,'icConstruction'),rawNumber(op,'icConstructionMax'),'kgCO₂e/m²')}</div><div class="obs-project-threshold-grid">${projectMetric('Seuil construction 2028',rawValue(op,'icConstruction2028'),'kgCO₂e/m²')}${projectMetric('Seuil construction 2031',rawValue(op,'icConstruction2031'),'kgCO₂e/m²')}</div><div class="obs-project-dpe-grid"><article><span>DPE ÉNERGIE</span><div><small>Avant</small>${projectDpeBadge(deB)}<i>→</i>${projectDpeBadge(deA)}<small>Après</small></div></article><article><span>DPE GES</span><div><small>Avant</small>${projectDpeBadge(dgB)}<i>→</i>${projectDpeBadge(dgA)}<small>Après</small></div></article></div></div>`;
  }
  function projectEconomicsHtml(){return `<div class="obs-project-economics"><div class="obs-project-econ-intro"><span>DONNÉES ÉCONOMIQUES</span><h3>Structure prête pour les futures données DPGF et financement</h3><p>Cet onglet reste vide tant que les données économiques ne sont pas reliées à OPERATIONS.</p></div><div class="obs-grid-2"><article class="obs-card"><div class="obs-card-head"><div><span>DPGF</span><h3>Répartition par macro-lot</h3></div></div><div class="obs-econ-empty-chart"><i></i><b>Aucune donnée</b><span>Montants HT par macro-lot</span></div></article><article class="obs-card"><div class="obs-card-head"><div><span>DPGF</span><h3>Répartition par lot</h3></div></div><div class="obs-econ-empty-chart bars"><i></i><b>Aucune donnée</b><span>Montants HT par lot</span></div></article></div><article class="obs-card"><div class="obs-card-head"><div><span>DÉTAIL DES COÛTS</span><h3>Tableau DPGF</h3></div></div><div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Macro-lot</th><th>Lot</th><th>Montant HT</th><th>Part</th></tr></thead><tbody><tr><td colspan="4">Aucune donnée économique disponible.</td></tr></tbody></table></div></article><article class="obs-card"><div class="obs-card-head"><div><span>FINANCEMENT</span><h3>Aides mobilisées</h3></div></div><div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Dispositif</th><th>Financeur</th><th>Montant</th><th>Statut</th><th>Commentaire</th></tr></thead><tbody><tr><td colspan="5">Aucune aide renseignée pour le moment.</td></tr></tbody></table></div></article></div>`;}
  // V6.12 - editorial project sheet. All figures come from the selected source row.
  const PROJECT_UX_TABS = [['general','Vue d\u2019ensemble','home'],['building','B\u00e2timent & \u00e9quipements','layers'],['energy','\u00c9nergie & transition','energy'],['carbon','Carbone & DPE','leaf'],['economics','Donn\u00e9es \u00e9conomiques','wallet']];
  const PROJECT_UX_COVERAGE = [['structure','Structure'],['roofInsulation','Isolation toiture'],['wallInsulation','Isolation fa\u00e7ade'],['floorInsulation','Isolation plancher'],['roofR','R toiture'],['wallR','R fa\u00e7ade'],['floorR','R plancher'],['windowMaterial','Mat\u00e9riau des menuiseries'],['windowGlazing','Vitrage'],['heatingAfter','Chauffage apr\u00e8s'],['ecsAfter','ECS apr\u00e8s'],['ventilation','Ventilation'],['cooling','Rafra\u00eechissement'],['cep','CEP projet']];
  let projectUxReturnFocus=null,projectUxBackgroundScroll=null,projectUxPreviousInert=false;
  let projectUxShowSource=false,projectUxExportBusy=false;

  function projectUxIcon(name){
    const paths={
      home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      building:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1m-5 6v-3h4v3"/>',
      layers:'<path d="m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
      energy:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
      leaf:'<path d="M20 3C9 1 2 6 4 14c2 8 17 8 16-11Z M3 22l12-13"/>',
      chart:'<path d="M4 3v18h18M8 17v-5m5 5V8m5 9V5"/>',
      pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v3"/>',
      check:'<path d="m6 12 4 4 8-8"/><circle cx="12" cy="12" r="10"/>',
      clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
      heat:'<path d="M5 20V6m5 14V6m4 14V6m5 14V6M3 9h18M3 17h18M9 3V1m6 2V1"/>',
      water:'<path d="M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13Z"/>',
      fan:'<circle cx="12" cy="12" r="2"/><path d="M11 10C0 7 8-3 12 3c1 2 1 4 0 7m2 1c3-11 13-3 7 1-2 1-4 1-7 0m-1 2c11 3 3 13-1 7-1-2-1-4 0-7m-2-1c-3 11-13 3-7-1 2-1 4-1 7 0"/>',
      snow:'<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m13 9-4 1 1 4M4 14l4 1-1 4m13-9-4-1 1-4"/>',
      window:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16M10 8v1m4-1v1"/>',
      source:'<path d="M14 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9zm0 0v7h7M7 13h10M7 17h7"/>',
      download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
      arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
      back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
      wallet:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 8V4l15-2v3m3 6h-6v6h6"/><circle cx="17" cy="14" r=".5"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
      tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7" cy="7" r="1"/>',
      close:'<path d="m6 6 12 12M6 18 18 6"/>'
    };
    return `<svg class="p10-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.info}</svg>`;
  }
  function projectUxText(v){return String(v??'').replace(/\\?<br\s*\/?\s*>|&lt;br\s*\/?\s*&gt;/gi,' \u00b7 ').replace(/\s+/g,' ').trim();}
  function projectUxValue(op,key){
    const h=op?.fields?.[key];
    // Do not borrow a technical value from another building when this row is blank.
    if(h&&op?.raw&&Object.prototype.hasOwnProperty.call(op.raw,h))return op.raw[h]??'';
    return rawValue(op,key);
  }
  function projectUxNumericValue(value){
    if(value===null||value===undefined||String(value).trim()==='')return null;
    if(typeof value==='number')return Number.isFinite(value)?value:null;
    const s=String(value).trim().replace(/[\u00a0\u202f]/g,' ').replace(/(?<=\d) (?=\d{3}(?:\D|$))/g,'');
    const m=s.match(/^([+-]?\d+(?:[.,]\d+)?)\s*(?:kWh(?:EP|EF)?(?:\/[\w\u00b2\u00b7.\/-]+)?|m\u00b2[\u00b7.]?K\/W|W\/m\u00b2[\u00b7.]?K|kgCO\u2082e?\/m\u00b2|points?|\u00b0C(?:[\u00b7.]?h)?)?$/i);
    if(!m)return null;const n=Number(m[1].replace(',','.'));return Number.isFinite(n)?n:null;
  }
  const PROJECT_UX_MEASURES={roofR:'resistance',wallR:'resistance',floorR:'resistance',roofThickness:'thickness',wallThickness:'thickness',floorThickness:'thickness'};
  function projectUxNumber(op,key){const v=projectUxValue(op,key),kind=PROJECT_UX_MEASURES[key];if(kind&&RULES&&typeof v!=='number'){const r=RULES.parseMeasure(v,kind);return r.status==='ok'?r.value:null;}return projectUxNumericValue(v);}
  function projectUxLetter(op,key){
    const s=projectUxText(projectUxValue(op,key)).toUpperCase();
    const m=s.match(/^(?:CLASSE\s+)?([A-G])(?:\s*\([^)]*\))?$/);return m?m[1]:'';
  }
  function projectUxScopedOperation(op){
    if(!op)return null;const out={...op};
    const keys=['structure','roofStructure','roofInsulation','wallStructure','wallInsulation','floorStructure','floorInsulation','windowMaterial','windowGlazing','windowShading','heatingBefore','heatingAfter','heatingModeAfter','ecsBefore','ecsAfter','ecs','ventilation','cooling','constructionYear','cep','cepAfter','cepBefore','cepMax','bbio','bbioMax','dh','dhMax','tic','ticRef','ubatBefore','ubatAfter','roofR','wallR','floorR'];
    keys.forEach(k=>{if(op.fields?.[k]&&op.raw&&Object.prototype.hasOwnProperty.call(op.raw,op.fields[k])&&String(op.raw[op.fields[k]]??'').trim()==='')out[k]='';});
    return out;
  }
  function projectUxCoverage(op){
    const items=PROJECT_UX_COVERAGE.map(([key,label])=>({key,label,present:projectUxText(projectUxValue(op,key))!==''}));
    const count=items.filter(x=>x.present).length;return {items,count,total:items.length,percent:Math.round(100*count/items.length)};
  }
  function projectUxCep(op){return projectUxNumber(op,'cepAfter')??projectUxNumber(op,'cep');}
  function projectUxGain(op){const before=projectUxNumber(op,'cepBefore'),after=projectUxCep(op);return before!==null&&before>0&&after!==null&&after>=0?100*(before-after)/before:null;}
  function projectUxStatus(op){const code=chronologyStatus(op||{});return {code,label:CHRONOLOGY_STATUS_LABELS[code]||projectUxText(op?.rawStatus)||'Non renseign\u00e9',color:CHRONOLOGY_STATUS_COLORS[code]||'#70817b'};}
  function projectUxRawHeader(op,header){const r=op?.raw||{},hit=Object.keys(r).find(k=>norm(k)===norm(header));return hit?projectUxText(r[hit]):'';}
  function projectUxHeading(title,icon,tab=''){
    return `<div class="p10-card-head"><h3>${projectUxIcon(icon)}${esc(title)}</h3>${tab?`<button type="button" class="p10-text-link" data-project-tab="${attr(tab)}">D\u00e9tail ${projectUxIcon('arrow')}</button>`:''}</div>`;
  }
  function projectUxDatum(label,value){return `<div class="p10-datum"><dt>${esc(label)}</dt><dd>${esc(projectUxText(value)||'Non renseign\u00e9')}</dd></div>`;}
  function projectUxKpi(label,value,subtitle,icon,tone=''){
    return `<article class="p10-kpi ${tone}"><i>${projectUxIcon(icon)}</i><div><span>${esc(label)}</span><strong>${esc(value??'\u2014')}</strong><small>${esc(subtitle)}</small></div></article>`;
  }
  function projectUxHeroHtml(project,op){
    const cov=projectUxCoverage(op),status=projectUxStatus(op||project),name=projectUxText(project.name||project.code);
    const loc=[project.city,departmentName(project.department)].filter(Boolean).join(' \u00b7 ');
    const description=projectAutoDescription(project,op),demo=!runtime().connected||runtime().mode==='demo';
    return `<section class="p10-hero"><figure class="p10-illustration"><img src="assets/building_final.png" alt="Illustration g\u00e9n\u00e9rique d\u2019un b\u00e2timent, non contractuelle"/><figcaption>Illustration \u00b7 pas une photo du projet</figcaption></figure><div class="p10-hero-story"><div class="p10-eyebrow">FICHE PROJET / OP\u00c9RATION${demo?' \u00b7 D\u00c9MONSTRATION':''}</div><h2 id="obsProjectUxTitle">${esc(name)}</h2><p class="p10-location">${projectUxIcon('pin')}${esc(loc||'Localisation non renseign\u00e9e')}</p><div class="p10-badges"><span>${projectUxIcon('home')}${esc(projectUxText(project.nature)||'Nature non renseign\u00e9e')}</span><span class="p10-status" style="--p10-status:${status.color}"><i></i>${esc(status.label)}</span></div><p class="p10-description">${esc(description)}</p></div><div class="p10-hero-aside"><div class="p10-coverage"><svg viewBox="0 0 110 110" role="img" aria-label="${cov.count} champs techniques renseign\u00e9s sur ${cov.total}"><circle cx="55" cy="55" r="46" class="p10-ring-base"/><circle cx="55" cy="55" r="46" class="p10-ring-value" pathLength="100" stroke-dasharray="${cov.percent} 100"/><text x="55" y="52" class="p10-ring-number">${cov.count}<tspan class="p10-ring-denom">/${cov.total}</tspan></text><text x="55" y="70" class="p10-ring-small">champs</text></svg><div><b>Donn\u00e9es renseign\u00e9es</b><small>B\u00e2timent s\u00e9lectionn\u00e9</small><details><summary>Comment est-ce calcul\u00e9 ?</summary><div>${cov.items.map(x=>`<p>${x.present?'\u2713':'\u2014'} ${esc(x.label)}</p>`).join('')}<p>Pr\u00e9sence de ${cov.total} champs descriptifs. Ce n\u2019est ni un score environnemental ni une \u00e9valuation de conformit\u00e9.</p></div></details></div></div><div class="p10-hero-actions"><button type="button" data-project-export="1" class="p10-button p10-primary">${projectUxIcon('download')}Exporter la fiche</button><button type="button" data-project-source="1" class="p10-button" aria-expanded="${projectUxShowSource}">${projectUxIcon('source')}Donn\u00e9es source</button></div></div></section>`;
  }
  function projectUxKpisHtml(project,op,techs){
    const cep=projectUxCep(op),gain=projectUxGain(op),before=projectUxLetter(op,'dpeEnergyBefore'),after=projectUxLetter(op,'dpeEnergyAfter'),ic=projectUxNumber(op,'icConstruction');
    const amount=(v)=>v===null||v===undefined||String(v).trim()===''?'\u2014':fmt(v);
    return `<section class="p10-kpis" aria-label="Chiffres cl\u00e9s du projet et du b\u00e2timent">${projectUxKpi('Logements',amount(project.dwellings),'Total du projet','home')}${projectUxKpi('B\u00e2timents',amount(project.buildings),`${techs.length} ligne${techs.length>1?'s':''} technique${techs.length>1?'s':''} analys\u00e9e${techs.length>1?'s':''}`,'building')}${projectUxKpi('CEP projet',cep===null?'\u2014':fmt(cep,1),'kWhEP/m\u00b2.an \u00b7 b\u00e2timent','energy')}${projectUxKpi('Gain CEP',gain===null?'\u2014':`${gain>0?'+':''}${fmt(gain,1)} %`,gain===null?'Avant / apr\u00e8s non disponibles':gain<0?'Hausse de consommation':'R\u00e9duction avant / apr\u00e8s','chart',gain!==null&&gain<0?'p10-warning':'')}${projectUxKpi('DPE \u00e9nergie',`${before||'\u2014'} \u2192 ${after||'\u2014'}`,'Classes du b\u00e2timent','chart')}${projectUxKpi('IC construction',ic===null?'\u2014':fmt(ic,1),'kgCO\u2082e/m\u00b2 \u00b7 b\u00e2timent','leaf')}</section>`;
  }
  function projectUxTimelineHtml(project,op){
    const status=projectUxStatus(op||project),order=PROGRESS_ORDER;
    const dates=[['D\u00e9cision AP','certificationApDate'],['D\u00e9cision CD','certificationCdDate']];
    return `<article class="p10-card p10-timeline-card">${projectUxHeading('Parcours de certification','check')}<div class="p10-timeline" aria-label="Statut d\u00e9clar\u00e9 : ${attr(status.label)}">${order.map((k,i)=>`<div class="${status.code===k?'is-current':''}" ${status.code===k?'aria-current="step"':''}><i>${status.code===k&&k==='compliant'?projectUxIcon('check'):i+1}</i><span>${esc(STATUS_LABELS[k])}</span></div>`).join('')}</div><p class="p10-stage"><i style="background:${status.color}"></i><b>${esc(status.label)}</b><small>Statut d\u00e9clar\u00e9, pas un pourcentage de travaux.</small></p><div class="p10-dates">${dates.map(([l,k])=>`<div>${projectUxIcon('clock')}<span>${l}<b>${esc(projectUxText(projectUxValue(op,k))||'Non renseign\u00e9e')}</b></span></div>`).join('')}</div></article>`;
  }
  function projectUxRChart(op){
    const data=[['Toiture','roofR'],['Fa\u00e7ade','wallR'],['Plancher bas','floorR']].map(([label,key])=>({label,value:projectUxNumber(op,key),raw:projectUxText(projectUxValue(op,key))}));
    const max=Math.max(1,...data.map(x=>x.value??0));
    return `<div class="p10-rchart" aria-label="R\u00e9sistances thermiques des isolants"><p>R des isolants <small>m\u00b2\u00b7K/W</small></p>${data.map(x=>`<div class="p10-rrow"><span>${x.label}</span><div class="p10-track"><i style="width:${x.value!==null&&x.value>=0?100*x.value/max:0}%"></i></div><b>${esc(x.raw||'\u2014')}</b></div>`).join('')}<small>Comparaison descriptive. Une valeur multiple reste textuelle.</small></div>`;
  }
  function projectUxEnvelopeHtml(op){
    return `<article class="p10-card">${projectUxHeading('Syst\u00e8me constructif & enveloppe','layers','building')}<div class="p10-structure"><i>${projectUxIcon('layers')}</i><div><span>Structure principale</span><b>${esc(projectUxText(op?.structure||op?.wallStructure)||'Non renseign\u00e9e')}</b></div></div>${projectUxRChart(op)}<dl class="p10-material-list">${projectUxDatum('Toiture',op?.roofInsulation)}${projectUxDatum('Fa\u00e7ade',op?.wallInsulation)}${projectUxDatum('Plancher bas',op?.floorInsulation)}</dl></article>`;
  }
  function projectUxCvcHtml(op){
    const data=[['Chauffage','heat',op?.heatingAfter,projectUxValue(op,'heatingModeAfter')||op?.heatingModeAfter],['Eau chaude sanitaire','water',op?.ecsAfter,projectUxValue(op,'ecs')||op?.ecs],['Ventilation','fan','',projectUxValue(op,'ventilation')||op?.ventilation],['Rafra\u00eechissement','snow','',projectUxValue(op,'cooling')||op?.cooling]];
    return `<article class="p10-card">${projectUxHeading('\u00c9quipements CVC','fan','building')}<div class="p10-cvc">${data.map(([l,i,v,d])=>`<section><i class="p10-system-icon" ${v?`style="${vectorColorStyle(v)}"`:''}>${projectUxIcon(i)}</i><h4>${esc(l)}</h4>${v?`<b class="p10-vector" style="${vectorColorStyle(v)}">${esc(v)}</b>`:''}<p>${esc(projectUxText(d)||'Non renseign\u00e9')}</p></section>`).join('')}</div><p class="p10-note">Descriptions du b\u00e2timent s\u00e9lectionn\u00e9 apr\u00e8s travaux.</p></article>`;
  }
  function projectUxCompareChart(op){
    const before=projectUxNumber(op,'cepBefore'),after=projectUxCep(op),max=Math.max(1,before??0,after??0),gain=projectUxGain(op);
    return `<section class="p10-energy-compare"><h4>Consommation d\u2019\u00e9nergie primaire</h4><p>kWhEP/m\u00b2.an \u00b7 valeurs d\u00e9clar\u00e9es</p><div class="p10-columns">${[[before,'Avant travaux'],[after,'Projet / apr\u00e8s']].map(([v,l],i)=>`<div class="p10-column"><strong>${v===null?'\u2014':fmt(v,1)}</strong><div class="p10-column-area"><i class="${i?'is-after':'is-before'}" style="height:${v===null?0:Math.max(0,100*v/max)}%"></i>${v===null?'<span>Non renseign\u00e9</span>':''}</div><span>${l}</span></div>`).join('')}</div>${gain!==null?`<div class="p10-gain ${gain<0?'p10-warning':''}">${gain>=0?'Baisse':'Hausse'} de <b>${fmt(Math.abs(gain),1)} %</b></div><p class="p10-note">Comparaison \u00e0 m\u00e9thode et surface de r\u00e9f\u00e9rence identiques \u00e0 v\u00e9rifier dans les sources.</p>`:'<div class="p10-note">Le gain n\u2019est calcul\u00e9 que si les deux valeurs sont disponibles.</div>'}</section>`;
  }
  function projectUxDpeHtml(op){
    return `<section class="p10-dpe-compare"><h4>\u00c9tiquettes avant / apr\u00e8s</h4>${[['\u00c9nergie','dpeEnergyBefore','dpeEnergyAfter'],['GES','dpeGesBefore','dpeGesAfter']].map(([l,b,a])=>{const bv=projectUxLetter(op,b),av=projectUxLetter(op,a);return `<div class="p10-dpe-pair"><span>${l}</span><div><small>Avant</small>${projectDpeBadge(bv)}</div>${projectUxIcon('arrow')}<div><small>Apr\u00e8s</small>${projectDpeBadge(av)}</div></div>`;}).join('')}<p class="p10-note">Classes lues dans les colonnes DPE, jamais d\u00e9duites du CEP.</p></section>`;
  }
  function projectUxWindowsHtml(op){return `<article class="p10-card p10-window-card">${projectUxHeading('Menuiseries ext\u00e9rieures','window','building')}<div class="p10-windows">${[['Mat\u00e9riau',op?.windowMaterial],['Vitrage',op?.windowGlazing],['Occultations',op?.windowShading]].map(([l,v])=>`<section>${projectUxIcon('window')}<span>${esc(l)}</span><b>${esc(projectUxText(v)||'Non renseign\u00e9')}</b></section>`).join('')}</div><small class="p10-note">Aucune r\u00e9partition en % sans quantit\u00e9s par type de baie.</small></article>`;}
  function projectUxSynthesisHtml(project,op){
    const cov=projectUxCoverage(op),gain=projectUxGain(op),status=projectUxStatus(op||project),cep=projectUxCep(op),ic=projectUxNumber(op,'icConstruction');
    const lines=[['check',status.label],['energy',cep===null?'CEP projet non renseign\u00e9.':`CEP projet : ${fmt(cep,1)} kWhEP/m\u00b2.an.`],['chart',gain===null?'Gain avant / apr\u00e8s non calculable.':`${gain>=0?'R\u00e9duction':'Hausse'} du CEP de ${fmt(Math.abs(gain),1)} %.`],['leaf',ic===null?'IC construction non renseign\u00e9.':`IC construction : ${fmt(ic,1)} kgCO\u2082e/m\u00b2.`],['source',`${cov.count} des ${cov.total} champs techniques de synth\u00e8se sont renseign\u00e9s.`]];
    return `<article class="p10-card p10-synthesis">${projectUxHeading('En synth\u00e8se','leaf')}<ul>${lines.map(([i,t])=>`<li>${projectUxIcon(i)}<span>${esc(t)}</span></li>`).join('')}</ul><p>Lecture automatique du b\u00e2timent s\u00e9lectionn\u00e9.</p></article><article class="p10-card p10-place-card">${projectUxHeading('Localisation','pin')}<div class="p10-place-icon">${projectUxIcon('pin')}</div><b>${esc(projectUxText(project.city)||'Commune non renseign\u00e9e')}</b><p>${esc([projectUxText(project.address),project.postalCode].filter(Boolean).join(' \u00b7 '))}</p><span>${esc(departmentName(project.department))}</span><small>${esc(operationRegion(project))}</small>${project.department?'<button type="button" class="p10-button" data-project-locate="1">Voir ce territoire '+projectUxIcon('arrow')+'</button>':''}</article>`;
  }
  function projectUxTagsHtml(project,op){
    const tags=projectTags(project,op).map(projectUxText),selected=state.projectTagFilter;let result='';
    if(selected){
      const children=sourceTechnicalOperations(),projects=baseOperations();const groups=new Map();children.forEach(t=>{let p=String(t.projectCode||'');if(privacy()?.enabled?.())p=privacy().operationCode(p);if(!groups.has(p))groups.set(p,[]);groups.get(p).push(t);});
      const matches=projects.filter(p=>[p,...(groups.get(String(p.code))||[])].some(t=>projectTags(p,t).some(tag=>norm(projectUxText(tag))===norm(selected))));
      result=`<div class="p10-tag-results"><header><b>${fmt(matches.length)} projet${matches.length>1?'s':''} avec le tag \u00ab ${esc(selected)} \u00bb</b><button type="button" class="p10-text-link" data-project-tag-clear="1">Effacer</button></header><div>${matches.map(p=>`<button type="button" data-project-open="${attr(p.code)}"><b>${esc(projectUxText(p.name||p.code))}</b><span>${esc(projectUxText(p.moa))}</span>${projectUxIcon('arrow')}</button>`).join('')||'<p>Aucun autre projet dans la population active.</p>'}</div></div>`;
    }
    return `<article class="p10-card p10-tags-card">${projectUxHeading('Tags & projets similaires','tag')}<div class="p10-tags">${tags.map(t=>`<button type="button" data-project-tag="${attr(t)}" aria-pressed="${norm(selected)===norm(t)}">${esc(t)}</button>`).join('')||'<span class="p10-note">Aucun tag renseign\u00e9.</span>'}</div>${result}</article>`;
  }
  function projectGeneralHtml(project,op){
    const cert=op||project;
    return `<div class="p10-dashboard"><div class="p10-dashboard-main"><div class="p10-pair"><article class="p10-card">${projectUxHeading('Identit\u00e9 du projet','source')}<dl class="p10-data-list">${projectUxDatum('Code projet',project.code)}${projectUxDatum('Type de programme',project.programType)}${projectUxDatum('Ma\u00eetre d\u2019ouvrage',project.moa)}${projectUxDatum('Groupe MOA',privacy()?.enabled?.()&&project.moaGroup?privacy().moa(project.moaGroup):project.moaGroup)}${projectUxDatum('Ann\u00e9e de construction',op?.constructionYear)}${projectUxDatum('Ann\u00e9e de certification',cert.year)}${projectUxDatum('R\u00e9f\u00e9rentiel',cert.referential)}</dl></article>${projectUxTimelineHtml(project,op)}</div><div class="p10-pair">${projectUxEnvelopeHtml(op)}${projectUxCvcHtml(op)}</div><article class="p10-card p10-performance-card">${projectUxHeading('Performances \u00e9nerg\u00e9tiques','chart','energy')}<div class="p10-performance-grid">${projectUxCompareChart(op)}${projectUxDpeHtml(op)}</div></article>${projectUxWindowsHtml(op)}${projectUxTagsHtml(project,op)}</div><aside class="p10-dashboard-aside">${projectUxSynthesisHtml(project,op)}<article class="p10-card p10-cert-card">${projectUxHeading('Certification','check')}<dl class="p10-data-list">${projectUxDatum('Mention / label',projectUxValue(cert,'mentions')||cert.mentions)}${projectUxDatum('Performance',projectUxValue(cert,'performance')||cert.performance)}${projectUxDatum('Profil',projectUxValue(cert,'profile')||cert.profile)}${projectUxDatum('Version du r\u00e9f\u00e9rentiel',projectUxText(cert?.version)||projectUxRawHeader(cert,'Version')||projectUxRawHeader(cert,'Version du r\u00e9f\u00e9rentiel applicable: Version'))}</dl></article></aside></div>${projectUxRequirementsHtml(project)}`;
  }
  // V6.14 : rappel des exigences sélectionnées (source Exigences / RAPPORT), par code opération uniquement.
  // Données lues via l'API figée NEWOSB_REQUIREMENTS.getOperationRequirements, indépendante des filtres de l'onglet Exigences.
  const PROJECT_REQ_TARGETS={'1':'Cible 1 · \u00c9co-conception & management du projet','2':'Cible 2 · Le b\u00e2timent dans son environnement','3':'Cible 3 · Sobri\u00e9t\u00e9 et efficacit\u00e9 du b\u00e2timent','4':'Cible 4 · Usages & qualit\u00e9 de vie'};
  function projectUxRequirementsHtml(project){
    if(SHARE && !(SHARE.info?.tabs||[]).includes('requirements')) return '';
    const api=window.NEWOSB_REQUIREMENTS;
    const title=projectUxHeading('Exigences s\u00e9lectionn\u00e9es pour cette op\u00e9ration','check');
    const wrap=(body,cls='')=>`<section class="p10-card p10-req-card ${cls}" aria-label="Exigences s\u00e9lectionn\u00e9es pour cette op\u00e9ration" data-project-requirements>${title}${body}<p class="p10-req-note">Une exigence pr\u00e9sente dans RAPPORT est une s\u00e9lection document\u00e9e ; elle ne vaut pas validation.</p></section>`;
    const info=(text,cls)=>wrap(`<p class="p10-req-state" role="status">${text}</p>`,cls);
    if(!api?.getOperationRequirements)return info('Module Exigences indisponible.','is-muted');
    const code=String(project?.code||'').trim();
    if(!code)return info('Ce projet n\u2019a pas de code op\u00e9ration : aucun rapprochement avec la source Exigences n\u2019est possible.','is-muted');
    const data=api.getOperationRequirements(code,{pseudonymized:Boolean(privacy()?.enabled?.())});
    if(data.state==='disconnected')return info('Source Exigences non connect\u00e9e pour cette session : les exigences de l\u2019op\u00e9ration ne peuvent pas \u00eatre affich\u00e9es. Elle se charge avec la source OPERATIONS (bouton <b>Donn\u00e9es</b>).','is-muted');
    if(data.state==='loading')return info('Chargement de la source Exigences\u2026','is-loading');
    if(data.state==='unauthorized')return info(`Source Exigences : acc\u00e8s non autoris\u00e9. ${esc(data.error||'')}`,'is-error');
    if(data.state==='error')return info(`Source Exigences indisponible : ${esc(data.error||'erreur inconnue')}. Aucune conclusion n\u2019est tir\u00e9e sur les exigences de cette op\u00e9ration.`,'is-error');
    if(!data.matched)return info('Aucune ligne RAPPORT n\u2019est rattach\u00e9e \u00e0 ce code op\u00e9ration. Cela ne prouve pas qu\u2019aucune exigence n\u2019a \u00e9t\u00e9 s\u00e9lectionn\u00e9e : la saisie peut \u00eatre absente ou rattach\u00e9e \u00e0 un autre code.','is-muted');
    const evs=data.evaluations;
    const partial=data.partial?.length?`<div class="p10-req-partial" role="note"><b>Correspondance partielle</b><ul>${data.partial.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:'';
    const multi=data.multiple?`<p class="p10-req-multi" role="note"><b>${fmt(evs.length)} \u00e9valuations ou versions</b> concernent cette op\u00e9ration. Elles restent s\u00e9par\u00e9es : aucune n\u2019est d\u00e9sign\u00e9e comme \u00ab actuelle \u00bb faute de donn\u00e9e le permettant, et leurs exigences ne sont pas fusionn\u00e9es.</p>`:'';
    const blocks=evs.map((ev,i)=>{
      const groups=new Map();ev.requirements.forEach(r=>{const k=r.target||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});
      const ordered=[...groups.entries()].sort((a,b)=>(a[0]||'9').localeCompare(b[0]||'9'));
      const list=ordered.map(([t,items])=>`<div class="p10-req-group"><h4>${esc(t?PROJECT_REQ_TARGETS[t]||('Cible '+t):'Cible non d\u00e9termin\u00e9e')}<small>${fmt(items.length)}</small></h4><ul>${items.map(r=>`<li><b>${esc(r.code||'\u2014')}</b><span>${esc(r.label)}</span>${r.validated?`<em title="Valeur de la colonne \u00ab Exigence valid\u00e9e \u00bb">Valid\u00e9e : ${esc(r.validated)}</em>`:''}${r.code?'':`<em class="is-warn">${esc(r.reason||'Sans code')}</em>`}</li>`).join('')}</ul></div>`).join('');
      const label=ev.synthetic?'\u00c9valuation non identifi\u00e9e':`\u00c9valuation ${esc(ev.evaluationCode)}`;
      const meta=[ev.referential||'R\u00e9f\u00e9rentiel non pr\u00e9cis\u00e9',ev.referentialVersion?`version ${ev.referentialVersion}`:'version non pr\u00e9cis\u00e9e',ev.status?`statut ${ev.status}`:''].filter(Boolean).map(esc).join(' \u00b7 ');
      return `<details class="p10-req-eval" ${i===0?'open':''}><summary><span>${label}</span><b>${fmt(ev.requirements.length)} exigence${ev.requirements.length>1?'s':''} distincte${ev.requirements.length>1?'s':''}</b><small>${meta}</small></summary>${ev.duplicatesRemoved?`<p class="p10-req-dup">${fmt(ev.rows)} lignes RAPPORT, ${fmt(ev.duplicatesRemoved)} doublon${ev.duplicatesRemoved>1?'s':''} retir\u00e9${ev.duplicatesRemoved>1?'s':''} dans cette \u00e9valuation.</p>`:''}${list}</details>`;
    }).join('');
    const total=evs.reduce((n,e)=>n+e.requirements.length,0);
    const head=`<div class="p10-req-summary"><div><span>Exigences distinctes</span><b>${fmt(evs.length===1?evs[0].requirements.length:total)}</b><small>${evs.length===1?'dans l\u2019\u00e9valuation':'cumul\u00e9es par \u00e9valuation (non fusionn\u00e9es)'}</small></div><div><span>\u00c9valuations / versions</span><b>${fmt(evs.length)}</b></div><div><span>Source</span><b>RAPPORT</b><small>${data.loadedAt?`actualis\u00e9e le ${esc(new Date(data.loadedAt).toLocaleString('fr-FR'))}`:''}</small></div></div>`;
    return wrap(`${head}${multi}${partial}${blocks}`);
  }
  function projectUxSourceHtml(op){
    const entries=Object.entries(op?.raw||{});
    return `<section class="p10-card p10-source-card" aria-label="Donn\u00e9es source du b\u00e2timent"><div class="p10-card-head"><h3>${projectUxIcon('source')}Donn\u00e9es source \u00b7 ligne s\u00e9lectionn\u00e9e</h3><button class="p10-text-link" data-project-source="1" type="button">Masquer</button></div><div class="p10-source-scroll"><table><thead><tr><th>Colonne OPERATIONS</th><th>Valeur d\u00e9clar\u00e9e</th></tr></thead><tbody>${entries.map(([k,v])=>`<tr><th scope="row">${esc(k)}</th><td>${esc(projectUxText(v))||'\u2014'}</td></tr>`).join('')||'<tr><td colspan="2">Aucune ligne source disponible.</td></tr>'}</tbody></table></div></section>`;
  }
  function projectUxSelected(){
    const project=state.activeProject,techs=projectTechnicalOperations(project),selected=techs.find(o=>String(o.code)===String(state.projectWindowTechnicalCode))||techs[0]||project;
    return {project,techs,selected:projectUxScopedOperation(selected)};
  }
  function projectUxPosition(){
    if(!projectWindowEl)return;const main=document.querySelector('.obs-main'),top=document.querySelector('.obs-topbar');
    const left=window.innerWidth>=1260&&main?Math.max(12,main.getBoundingClientRect().left+10):12;
    const y=window.innerWidth>=1260&&top?Math.max(12,top.getBoundingClientRect().bottom+10):12;
    projectWindowEl.style.setProperty('--p10-left',left+'px');projectWindowEl.style.setProperty('--p10-top',y+'px');
  }
  function projectUxRestoreFocus(kind,value){
    if(!kind||!projectWindowEl)return;
    const attrName={'tab':'data-project-tab','tag':'data-project-tag','source':'data-project-source','select':'data-project-building-select'}[kind];
    const nodes=projectWindowEl.querySelectorAll('['+attrName+']'),match=Array.from(nodes).find(el=>kind==='select'||kind==='source'||el.getAttribute(attrName)===value);
    match?.focus({preventScroll:true});
  }
  function projectUxRefresh(kind,value){
    const sc=projectWindowEl?.querySelector('[data-project-scroll]'),snapshot=sc?{top:sc.scrollTop,left:sc.scrollLeft}:null;
    renderProjectWindow();projectUxRestoreFocus(kind,value);
    if(snapshot){const restore=()=>{sc.scrollTop=snapshot.top;sc.scrollLeft=snapshot.left;};restore();requestAnimationFrame(restore);}
  }
  function ensureProjectWindow(){
    if(projectWindowEl)return projectWindowEl;
    projectWindowEl=document.createElement('div');projectWindowEl.className='obs-project-window obs-project-ux10';projectWindowEl.setAttribute('aria-hidden','true');
    projectWindowEl.innerHTML=`<div class="obs-project-window-backdrop" data-project-close="1"></div><section class="obs-project-window-panel" role="dialog" aria-modal="true" aria-labelledby="obsProjectUxTitle"><div class="p10-toolbar"><button type="button" class="p10-back" data-project-close="1">${projectUxIcon('back')}Retour \u00e0 l\u2019Observatoire</button><span>PROJETS & OP\u00c9RATIONS <b data-project-code></b></span><button type="button" class="p10-close" data-project-close="1" aria-label="Fermer la fiche projet">${projectUxIcon('close')}</button></div><div class="p10-scroll" data-project-scroll><div class="p10-intro" data-project-intro></div><div class="p10-selector" data-project-selector></div><nav class="p10-tabs" data-project-main-tabs role="tablist" aria-label="Rubriques de la fiche"></nav><div class="p10-source-slot" data-project-source-slot></div><main class="p10-body" data-project-body role="tabpanel" id="obsProjectUxPanel"></main><footer class="p10-footer">Observatoire Prestaterre \u00b7 V6.14 <span>Les valeurs absentes ne sont pas remplac\u00e9es par z\u00e9ro.</span></footer></div></section>`;
    document.body.appendChild(projectWindowEl);
    projectWindowEl.addEventListener('click',e=>{
      if(e.target.closest('[data-project-close]')){closeProjectWindow();return;}
      const tab=e.target.closest('[data-project-tab]');if(tab){state.projectWindowTab=tab.dataset.projectTab;projectUxRefresh('tab',state.projectWindowTab);return;}
      const tag=e.target.closest('[data-project-tag]');if(tag){state.projectTagFilter=tag.dataset.projectTag;projectUxRefresh('tag',state.projectTagFilter);return;}
      if(e.target.closest('[data-project-tag-clear]')){state.projectTagFilter='';projectUxRefresh();return;}
      const open=e.target.closest('[data-project-open]');if(open){openProjectWindow(open.dataset.projectOpen);return;}
      if(e.target.closest('[data-project-source]')){projectUxShowSource=!projectUxShowSource;projectUxRefresh('source');return;}
      if(e.target.closest('[data-project-export]')){projectUxExport();return;}
      if(e.target.closest('[data-project-locate]')){const dep=state.activeProject?.department;closeProjectWindow();if(dep)quickFilter('department',dep);changePage('territories');}
    });
    projectWindowEl.addEventListener('change',e=>{if(e.target.matches('[data-project-building-select]')){state.projectWindowTechnicalCode=e.target.value;projectUxRefresh('select');}});
    projectWindowEl.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeProjectWindow();return;}
      if(e.target.matches('[role="tab"]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault();const keys=PROJECT_UX_TABS.map(t=>t[0]),index=keys.indexOf(state.projectWindowTab);state.projectWindowTab=e.key==='Home'?keys[0]:e.key==='End'?keys[keys.length-1]:keys[(index+(e.key==='ArrowRight'?1:-1)+keys.length)%keys.length];projectUxRefresh('tab',state.projectWindowTab);return;
      }
      if(e.key==='Tab'){
        const nodes=Array.from(projectWindowEl.querySelectorAll('button:not([disabled]),select,input,summary,a[href],[tabindex="0"]')).filter(n=>n.getClientRects().length&&!n.closest('[hidden]'));
        const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    });
    window.addEventListener('resize',projectUxPosition);
    return projectWindowEl;
  }
  function renderProjectWindow(){
    if(!state.activeProject)return;const el=ensureProjectWindow(),{project,techs,selected}=projectUxSelected();
    if(selected?.code)state.projectWindowTechnicalCode=selected.code;
    el.querySelector('[data-project-code]').textContent=project.code||'';
    el.querySelector('[data-project-intro]').innerHTML=projectUxHeroHtml(project,selected)+projectUxKpisHtml(project,selected,techs);
    const index=techs.findIndex(t=>String(t.code)===String(selected?.code));
    el.querySelector('[data-project-selector]').innerHTML=`<div><span class="p10-eyebrow">P\u00c9RIM\u00c8TRE TECHNIQUE</span><label for="obsProjectBuildingSelect">${projectUxIcon('building')}B\u00e2timent / op\u00e9ration</label></div><select id="obsProjectBuildingSelect" data-project-building-select ${techs.length<=1?'disabled':''}>${(techs.length?techs:[selected]).map((o,i)=>`<option value="${attr(o?.code)}" ${String(o?.code)===String(selected?.code)?'selected':''}>${esc(projectTechnicalLabel(o,i))}</option>`).join('')}</select><p><b>${techs.length>1?`${index+1} / ${techs.length}`:'1 ligne technique'}</b>Les graphiques et les descriptifs suivent cette s\u00e9lection. Les logements et b\u00e2timents du bandeau sont les totaux du projet.</p>`;
    el.querySelector('[data-project-main-tabs]').innerHTML=PROJECT_UX_TABS.map(([k,l,i])=>`<button type="button" id="obsProjectTab-${k}" data-project-tab="${k}" class="${state.projectWindowTab===k?'is-active':''}" role="tab" aria-selected="${state.projectWindowTab===k}" aria-controls="obsProjectUxPanel" tabindex="${state.projectWindowTab===k?0:-1}">${projectUxIcon(i)}${esc(l)}</button>`).join('');
    el.querySelector('[data-project-source-slot]').innerHTML=projectUxShowSource?projectUxSourceHtml(selected):'';
    const body={general:()=>projectGeneralHtml(project,selected),building:()=>projectBuildingHtml(project,selected),energy:()=>projectEnergyHtml(project,selected),carbon:()=>projectCarbonHtml(project,selected),economics:()=>projectEconomicsHtml()}[state.projectWindowTab];
    const panel=el.querySelector('[data-project-body]');panel.setAttribute('aria-labelledby','obsProjectTab-'+state.projectWindowTab);panel.innerHTML=body?body():projectGeneralHtml(project,selected);projectUxPosition();
  }
  function openProjectWindow(code,technicalCode=''){
    const project=sourceOperations().find(o=>String(o.code)===String(code));if(!project)return;
    const alreadyOpen=projectWindowEl?.classList.contains('is-open');
    if(!alreadyOpen){projectUxReturnFocus=document.activeElement;projectUxBackgroundScroll=captureUiScroll();const shell=document.getElementById('appShell');projectUxPreviousInert=Boolean(shell?.inert);if(shell)shell.inert=true;}
    closeDrawer();state.activeProject=project;state.projectWindowTab='general';state.projectTagFilter='';projectUxShowSource=false;
    const techs=projectTechnicalOperations(project);state.projectWindowTechnicalCode=technicalCode||techs[0]?.code||'';
    const el=ensureProjectWindow();renderProjectWindow();el.classList.add('is-open');el.setAttribute('aria-hidden','false');document.body.classList.add('obs-project-window-open');el.querySelector('[data-project-scroll]').scrollTop=0;
    requestAnimationFrame(()=>el.querySelector('.p10-close')?.focus({preventScroll:true}));
  }
  function closeProjectWindow(){
    if(!projectWindowEl?.classList.contains('is-open'))return;
    projectWindowEl.classList.remove('is-open');projectWindowEl.setAttribute('aria-hidden','true');document.body.classList.remove('obs-project-window-open');
    const shell=document.getElementById('appShell');if(shell)shell.inert=projectUxPreviousInert;
    state.activeProject=null;state.projectTagFilter='';projectUxShowSource=false;projectWindowEl.querySelector('[data-project-body]').innerHTML='';projectWindowEl.querySelector('[data-project-intro]').innerHTML='';projectWindowEl.querySelector('[data-project-source-slot]').innerHTML='';projectWindowEl.querySelector('[data-project-code]').textContent='';projectWindowEl.querySelector('[data-project-selector]').innerHTML='';
    if(projectUxReturnFocus?.isConnected)projectUxReturnFocus.focus({preventScroll:true});restoreUiScroll(projectUxBackgroundScroll);
  }
  async function projectUxExport(){
    if(projectUxExportBusy||!state.activeProject)return;projectUxExportBusy=true;
    const {project,selected,techs}=projectUxSelected(),button=projectWindowEl.querySelector('[data-project-export]');if(button)button.disabled=true;
    try{
      const css=await Promise.all(['newosb.css?v=6.14.0','project-ux.css?v=6.14.0'].map(async path=>{const response=await fetch(path);if(!response.ok)throw new Error('Feuille de style indisponible');return response.text();}));
      const picture=await fetch('assets/building_final.png');if(!picture.ok)throw new Error('Illustration indisponible');const blob=await picture.blob();const image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
      const sections=[['Vue d\u2019ensemble',projectGeneralHtml(project,selected)],['B\u00e2timent & \u00e9quipements',projectBuildingHtml(project,selected)],['\u00c9nergie & transition',projectEnergyHtml(project,selected)],['Carbone & DPE',projectCarbonHtml(project,selected)],['Donn\u00e9es \u00e9conomiques',projectEconomicsHtml()]];
      const htmlBody=projectUxHeroHtml(project,selected)+projectUxKpisHtml(project,selected,techs)+`<p>Op\u00e9ration technique : ${esc(projectTechnicalLabel(selected,Math.max(0,techs.findIndex(t=>t.code===selected.code))))} \u00b7 ${esc(selected.code)} \u00b7 export du ${esc(new Date().toLocaleDateString('fr-FR'))}</p>`+sections.map(([l,h])=>`<section class="p10-export-section"><h2>${esc(l)}</h2>${h}</section>`).join('');
      const holder=document.createElement('div');holder.innerHTML=htmlBody;holder.querySelectorAll('button').forEach(b=>{if(b.matches('[data-project-tag]')){const span=document.createElement('span');span.textContent=b.textContent;b.replaceWith(span);}else b.remove();});holder.querySelectorAll('img').forEach(img=>img.src=image);
      const doc='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(project.name||project.code)+' - Observatoire Prestaterre</title><style>'+css.join('\n').replace(/<\/style/gi,'<\\/style')+'\nbody{margin:0;padding:24px;font-family:Arial,sans-serif;background:#f3f6f4}.obs-project-ux10{position:static!important;visibility:visible!important;pointer-events:auto!important;max-width:1600px;margin:auto}.p10-export-section{margin-top:28px;break-before:auto}.p10-hero-actions{display:none!important}.p10-export-section>.obs-project-building,.p10-export-section>.obs-project-energy,.p10-export-section>.obs-project-carbon{max-width:none}.p10-tags>span{border:1px solid #dfe8e4;border-radius:16px;padding:6px 10px;background:#f6faf8}@media print{body{padding:0}.p10-card{break-inside:avoid}.p10-export-section{break-before:page}}</style></head><body><main class="obs-project-ux10">'+holder.innerHTML+'</main></body></html>';
      const url=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='Fiche_'+String(project.code||'projet').replace(/[^a-z0-9_-]/gi,'_')+'_'+String(selected.technicalIndex||1)+'.html';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch(error){console.error('Export fiche',error);const notice=document.createElement('p');notice.className='p10-export-error';notice.setAttribute('role','alert');notice.textContent='Export indisponible. Les donn\u00e9es restent accessibles dans la fiche.';projectWindowEl.querySelector('.p10-hero-actions')?.appendChild(notice);}
    finally{projectUxExportBusy=false;if(button?.isConnected)button.disabled=false;}
  }

  function openTechnicalOperation(code){
    const op=sourceTechnicalOperations().find(o=>String(o.code)===String(code));if(!op)return;
    const parent=privacy()?.enabled?.()?privacy().operationCode(op.projectCode):op.projectCode;
    openProjectWindow(parent,op.code);
  }
  function openOperation(code){closeDrawer();openProjectWindow(code);}
  function closeDrawer(){drawer.classList.remove('is-open');drawer.setAttribute('aria-hidden','true');state.activeMoaGroup='';state.activeGroupMoa='';}
  function detail(label,value){return `<div class="obs-detail"><span>${esc(label)}</span><b>${esc(value||'—')}</b></div>`;}
  function openMoaGroupDrawer(group){
    state.activeMoaGroup=group;state.activeGroupMoa='';state.activeOperation=null;
    drawerTitle.textContent=group||'Groupe MOA';drawerMeta.textContent='Portefeuille Groupe MOA';renderDrawer();drawer.classList.add('is-open');drawer.setAttribute('aria-hidden','false');
  }
  function renderMoaGroupDrawer(){
    const group=state.activeMoaGroup,ops=filteredOperations().filter(o=>norm(o.moaGroup||'Non précisé')===norm(group)),moas=countBy(ops,o=>o.moa).map(x=>({...x,ops:ops.filter(o=>norm(o.moa)===norm(x.name))}));
    drawerTabs.innerHTML='';
    if(state.activeGroupMoa){const list=ops.filter(o=>norm(o.moa)===norm(state.activeGroupMoa));drawerBody.innerHTML=`<button type="button" class="obs-group-back" data-group-back="1">← Retour au groupe</button><div class="obs-group-title"><span>MAÎTRE D’OUVRAGE</span><h3>${esc(state.activeGroupMoa)}</h3><p>${fmt(list.length)} projets · ${fmt(sum(list,o=>o.dwellings))} logements</p></div>${operationsTable(list)}`;return;}
    drawerBody.innerHTML=`<div class="obs-group-kpis"><div><b>${fmt(moas.length)}</b><span>MOA</span></div><div><b>${fmt(ops.length)}</b><span>projets</span></div><div><b>${fmt(sum(ops,o=>o.dwellings))}</b><span>logements</span></div><div><b>${fmt(sum(ops,o=>o.buildings))}</b><span>bâtiments</span></div></div><div class="obs-group-moa-list"><h3>Maîtres d’ouvrage du groupe</h3>${moas.map(m=>`<button type="button" data-group-moa="${attr(m.name)}"><span><b>${esc(m.name)}</b><small>${fmt(m.value)} projets · ${fmt(m.dwellings)} logements</small></span><strong>→</strong></button>`).join('')}</div>`;
  }

  function renderDrawer(){
    if(state.activeMoaGroup){renderMoaGroupDrawer();return;}
    const op=state.activeOperation;if(!op)return;
    const isTechnical=Boolean(op.projectCode); const tabs=[['summary',isTechnical?'Opération technique':'Projet 360°'],['certification','Certification'],['technical','Technique'],['energy','Énergie'],['carbon','Carbone & DPE'],['quality','Qualité'],['compare','Comparables'],['trace','Traçabilité'],['source','Données source']];
    drawerTabs.innerHTML=tabs.map(([k,l])=>`<button type="button" data-drawer-tab="${k}" class="${state.drawerTab===k?'is-active':''}">${l}</button>`).join('');
    const content={
      summary:()=>`<div class="obs-detail-grid">${detail(isTechnical?'Projet parent':'Code projet',isTechnical?op.projectCode:op.code)}${isTechnical?detail('Opération technique',`Ligne ${op.technicalIndex||'—'}`):''}${detail('Maître d’ouvrage',op.moa)}${detail('Groupe MOA',op.moaGroup||'Non précisé')}${detail('Référentiel',op.referential)}${detail('Nature',op.nature)}${detail('Localisation',[op.address,op.postalCode,op.city,departmentName(op.department)].filter(Boolean).join(' · '))}${detail('Année certification',op.year)}${detail('Année construction',op.constructionYear)}${!isTechnical?detail('Logements',fmt(op.dwellings)):''}${!isTechnical?detail('Bâtiments',fmt(op.buildings)):''}${detail(!isTechnical&&(op.rawRows||[]).length>1?'Avancement global (étape la moins avancée)':'Avancement',op.rawStatus||STATUS_LABELS[op.status])}${detail('Affaire : Étape',operationAffairStage(op))}${!isTechnical?detail('Opérations techniques',fmt((op.rawRows||[op.raw]).length)):''}</div>${isTechnical?'':projectTechnicalChildrenHtml(op)}${operationTimelineHtml(op)}`,
      certification:()=>`<div class="obs-detail-grid">${detail('Statut',op.rawStatus||STATUS_LABELS[op.status])}${detail('Étape normalisée',STATUS_LABELS[op.status]||op.status)}${detail('Soldée',op.sold?'Oui':'Non')}${detail('Mentions',op.mentions)}${detail('Performance',op.performance)}${detail('Profil',op.profile)}</div>`,
      technical:()=>`<div class="obs-detail-grid">${detail('Structure principale',op.structure)}${detail('Structure toiture',op.roofStructure)}${detail('Isolation toiture',op.roofInsulation)}${detail('R toiture',rawValue(op,'roofR'))}${detail('Épaisseur toiture',rawValue(op,'roofThickness'))}${detail('Structure façade',op.wallStructure)}${detail('Isolation façade',op.wallInsulation)}${detail('R façade',rawValue(op,'wallR'))}${detail('Épaisseur façade',rawValue(op,'wallThickness'))}${detail('Structure plancher bas',op.floorStructure)}${detail('Isolation plancher',op.floorInsulation)}${detail('R plancher',rawValue(op,'floorR'))}${detail('Épaisseur plancher',rawValue(op,'floorThickness'))}${detail('Menuiseries',op.windowMaterial)}${detail('Vitrage',op.windowGlazing)}${detail('Occultations',op.windowShading)}${detail('Ventilation',op.ventilation)}${detail('Refroidissement',op.cooling)}</div>`,
      energy:()=>`<div class="obs-detail-grid">${detail('Chauffage avant',op.heatingBefore)}${detail('Chauffage après',op.heatingAfter)}${detail('Mode chauffage après',op.heatingModeAfter)}${detail('ECS avant',op.ecsBefore)}${detail('ECS après',op.ecsAfter)}${detail('Bbio',rawValue(op,'bbio'))}${detail('Bbio max',rawValue(op,'bbioMax'))}${detail('Cep',rawValue(op,'cep'))}${detail('Cep max',rawValue(op,'cepMax'))}${detail('Cep,nr',rawValue(op,'cepnr'))}${detail('Cep,nr max',rawValue(op,'cepnrMax'))}${detail('DH',rawValue(op,'dh'))}${detail('DH max',rawValue(op,'dhMax'))}${detail('Ubat avant',rawValue(op,'ubatBefore'))}${detail('Ubat après',rawValue(op,'ubatAfter'))}${detail('Cep avant travaux',rawValue(op,'cepBefore'))}${detail('Cep après travaux',rawValue(op,'cepAfter'))}</div>`,
      carbon:()=>`<div class="obs-detail-grid">${detail('IC Énergie',rawValue(op,'icEnergy'))}${detail('IC Énergie max',rawValue(op,'icEnergyMax'))}${detail('IC Construction',rawValue(op,'icConstruction'))}${detail('IC Construction max',rawValue(op,'icConstructionMax'))}${detail('Stock C (kgC/m²)',rawValue(op,'stockC'))}${detail('DPE énergie avant',rawValue(op,'dpeEnergyBefore'))}${detail('DPE énergie après',rawValue(op,'dpeEnergyAfter'))}${detail('DPE GES avant',rawValue(op,'dpeGesBefore'))}${detail('DPE GES après',rawValue(op,'dpeGesAfter'))}</div>`,
      quality:()=>operationQualityHtml(op),
      compare:()=>operationComparablesHtml(op),
      trace:()=>operationTraceHtml(op),
      source:()=>rawTable(op)
    }[state.drawerTab];
    drawerBody.innerHTML=content?content():'';
  }
  function projectTechnicalChildrenHtml(project){
    const children=(engine.getTechnicalOperations?.()||[]).filter(o=>String(o.projectCode||'')===String(project.code));
    if(children.length<=1)return '<div class="obs-project-children"><h3>Opérations techniques</h3><p>1 ligne technique rattachée à ce projet.</p></div>';
    return `<div class="obs-project-children"><h3>Opérations techniques · ${fmt(children.length)}</h3><div class="obs-project-child-list">${children.map((o,i)=>{const tech=[['Bbio','bbio'],['CEP','cep'],['DH','dh'],['TIC','tic'],['IC Construction','icConstruction']].map(([l,k])=>{const v=rawValue(o,k);return String(v??'').trim()?`${l} ${v}`:''}).filter(Boolean).slice(0,3).join(' · ');return `<button type="button" class="obs-project-child-btn" data-tech-op-code="${attr(o.code)}"><b>Opération ${i+1}</b><span>${esc(tech||'Données techniques disponibles dans la ligne source')}</span><strong>→</strong></button>`;}).join('')}</div></div>`;
  }

  function operationTimelineHtml(op){
    const raw=(op.rawRows&&op.rawRows[0])||op.raw||{};
    const wanted=[['création','Création'],['accepte','Acceptation'],['activation','Activation'],['decision ap','Décision AP'],['decision cd','Décision CD'],['visite','Visite'],['conforme','Conformité']];
    const events=[];
    Object.entries(raw).forEach(([k,v])=>{if(!String(v??'').trim())return;const nk=norm(k);const hit=wanted.find(([needle])=>nk.includes(needle));if(!hit)return;const d=new Date(String(v).replace(/(\d{2})\/(\d{2})\/(\d{4})/,'$3-$2-$1'));if(!Number.isNaN(d.getTime()))events.push({label:hit[1],source:k,date:d,value:v});});
    const dedup=[];events.sort((a,b)=>a.date-b.date).forEach(e=>{if(!dedup.some(x=>x.label===e.label&&x.date.getTime()===e.date.getTime()))dedup.push(e);});
    if(!dedup.length)return '<div class="obs-op-timeline"><h3>Chronologie</h3><div class="obs-empty">Aucune date métier exploitable dans les données source de cette opération.</div></div>';
    return `<div class="obs-op-timeline"><h3>Chronologie</h3><div class="obs-op-timeline-track">${dedup.slice(0,10).map(e=>`<article><i></i><b>${esc(e.label)}</b><span>${esc(e.date.toLocaleDateString('fr-FR'))}</span><small title="${attr(e.source)}">${esc(shorten(e.source,42))}</small></article>`).join('')}</div></div>`;
  }

  function operationQualityHtml(op){
    const q=core?.qualityForOperation?.(op)||{score:0,issues:[]};
    const fields=['moa','department','referential','dwellings','buildings','bbio','cep','dh','icConstruction','dpeEnergyBefore','dpeEnergyAfter'];
    const complete=fields.filter(k=>String(rawValue(op,k)||op?.[k]||'').trim()!=='').length, rate=100*complete/fields.length;
    return `<div class="obs-op-quality"><div class="obs-op-quality-score"><strong>${fmt(q.score,0)} %</strong><span>cohérence</span></div><div class="obs-op-quality-score"><strong>${fmt(rate,0)} %</strong><span>complétude clé</span></div></div><div class="obs-quality-issues">${q.issues.length?q.issues.map(i=>`<div class="obs-quality-issue ${i.severity}"><b>${i.severity==='error'?'Erreur':i.severity==='warn'?'Alerte':'Information'}</b><span>${esc(i.label)}</span></div>`).join(''):'<div class="obs-empty obs-quality-ok">✓ Aucun contrôle déclenché.</div>'}</div>`;
  }
  function operationComparablesHtml(op){
    const comps=core?.comparableSet?.(op,baseOperations())||[];const metrics=['bbio','cep','dh','icConstruction'];
    const rows=metrics.map(k=>{const target=rawNumber(op,k),st=core?.stats?.(comps,k),d=core?.dictByKey?.[k];return {k,target,st,d};}).filter(x=>x.target!==null&&x.st?.n);
    return `<div class="obs-comparable-head"><b>${fmt(comps.length)} opérations comparables</b><p>Même référentiel et nature privilégiés, puis proximité année, taille, famille MOA et territoire. Aucun classement : comparaison descriptive uniquement.</p></div>${rows.length?`<div class="obs-table-wrap"><table class="obs-table"><thead><tr><th>Indicateur</th><th>Projet</th><th>Médiane comparable</th><th>Q1 – Q3</th><th>n</th></tr></thead><tbody>${rows.map(x=>`<tr><td><strong>${esc(x.d?.label||x.k)}</strong><br><small>${esc(x.d?.unit||'')}</small></td><td>${fmt(x.target,1)}</td><td>${fmt(x.st.median,1)}</td><td>${fmt(x.st.q1,1)} – ${fmt(x.st.q3,1)}</td><td>${fmt(x.st.n)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="obs-empty">Pas assez de données comparables sur les indicateurs disponibles.</div>'}`;
  }
  function operationTraceHtml(op){
    const keys=['code','name','moa','moaGroup','department','referential','status','affairStage','dwellings','buildings','bbio','cep','dh','icEnergy','icConstruction','dpeEnergyBefore','dpeEnergyAfter'];
    return `<div class="obs-trace-list">${keys.map(k=>{const p=core?.provenance?.(op,k)||{};const v=rawValue(op,k)||op?.[k]||'';return `<article><div><b>${esc(p.label||k)}</b><small>${esc(p.type||'source')}</small></div><strong>${esc(v||'—')}</strong><p>${esc(p.header?`Colonne source : ${p.header}`:(p.source||'Observatoire Prestaterre'))}</p><p>${esc(p.method||'')}</p></article>`;}).join('')}</div>`;
  }

  function rawTable(op){
    const raw=(op.rawRows&&op.rawRows[0])||op.raw||{}, rows=Object.entries(raw).filter(([,v])=>String(v??'').trim()!=='');
    const model=paged(rows,state.rawPage,15); state.rawPage=model.page;
    const toggle=`<div class="obs-raw-view-head"><span>Données source · ${fmt(rows.length)} champs</span>${tableViewToggle('raw',state.rawView,['list','tiles'])}</div>`;
    if(state.rawView==='tiles'){
      return `${toggle}<div class="obs-raw-tiles">${model.items.map(([k,v])=>`<article><span>${esc(k)}</span><b>${esc(v)}</b></article>`).join('')}</div>${paginationHtml('raw',model)}`;
    }
    return `${toggle}<div class="obs-table-wrap"><table class="obs-raw"><tbody>${model.items.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>${paginationHtml('raw',model)}</div>`;
  }


  function csvCurrent(){
    const ops=filteredOperations(); const header=['Code projet','Nom projet','Maître d’ouvrage','Groupe MOA','Département','Ville','Référentiel','Avancement','Année certification','Année construction','Nature','Total logements','Total bâtiments'];
    const cell=v=>`"${String(v??'').replace(/"/g,'""')}"`;
    return [header,...ops.map(o=>[o.code,o.name,o.moa,o.moaGroup||'',o.department,o.city,o.referential,o.rawStatus,o.year,o.constructionYear||'',o.nature,o.dwellings,o.buildings])].map(row=>row.map(cell).join(';')).join('\n');
  }
  function exportCurrentCsv(){
    const blob=new Blob(['\ufeff'+csvCurrent()],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=`Observatoire_Prestaterre_selection_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }

  function walkCoordinates(geometry,callback){
    if(!geometry?.coordinates)return;
    const walk=value=>{if(Array.isArray(value)&&value.length>=2&&typeof value[0]==='number'&&typeof value[1]==='number'){callback(value[0],value[1]);return;}if(Array.isArray(value))value.forEach(walk);};
    walk(geometry.coordinates);
  }
  function projector(features,box){
    const points=[];features.forEach(f=>walkCoordinates(f.geometry,(lon,lat)=>points.push([lon,lat])));if(!points.length)return()=>[box.x,box.y];
    const avgLat=points.reduce((s,p)=>s+p[1],0)/points.length, cos=Math.cos(avgLat*Math.PI/180);let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    points.forEach(([lon,lat])=>{const x=lon*cos;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,lat);maxY=Math.max(maxY,lat);});
    const width=Math.max(.0001,maxX-minX),height=Math.max(.0001,maxY-minY),scale=Math.min(box.width/width,box.height/height),usedW=width*scale,usedH=height*scale,ox=box.x+(box.width-usedW)/2,oy=box.y+(box.height-usedH)/2;
    return(lon,lat)=>[ox+(lon*cos-minX)*scale,oy+usedH-(lat-minY)*scale];
  }
  // « tol » : distance minimale (unités SVG) entre deux points conservés — allège les contours détaillés.
  function geometryPath(geometry,project,tol=0){
    const ringPath=ring=>{let d='',lx=NaN,ly=NaN;ring.forEach((point,i)=>{const p=project(point[0],point[1]);if(i&&i<ring.length-1&&tol&&Math.abs(p[0]-lx)<tol&&Math.abs(p[1]-ly)<tol)return;lx=p[0];ly=p[1];d+=`${i?'L':'M'}${p[0].toFixed(2)},${p[1].toFixed(2)} `;});return d+'Z ';};
    let d='';if(geometry.type==='Polygon')geometry.coordinates.forEach(r=>d+=ringPath(r));else if(geometry.type==='MultiPolygon')geometry.coordinates.forEach(poly=>poly.forEach(r=>d+=ringPath(r)));return d;
  }
  function featureCode(feature){const p=feature?.properties||{};return String(p.code||p.CODE||p.CODE_DEPT||'').toUpperCase().trim();}
  function metroDepartment(code){if(code==='2A'||code==='2B')return true;return /^\d{2}$/.test(code)&&Number(code)>=1&&Number(code)<=95;}

  function mapZoneColor(zone){
    const z=norm(zone).replace(/\s+/g,'');
    if(z==='zone1'||z==='1'||z==='i'||z==='zonei') return '#06402B';
    if(z==='zone2'||z==='2'||z==='ii'||z==='zoneii') return '#79A98F';
    if(z==='zone3'||z==='3'||z==='iii'||z==='zoneiii') return '#D5E5C8';
    return '#E9EEEB';
  }
  function featureCenter(feature,project){
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    walkCoordinates(feature.geometry,(lon,lat)=>{const [x,y]=project(lon,lat);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);});
    return Number.isFinite(minX)?[(minX+maxX)/2,(minY+maxY)/2]:[0,0];
  }
  function groupCenter(features,project){
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    features.forEach(feature=>walkCoordinates(feature.geometry,(lon,lat)=>{const [x,y]=project(lon,lat);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}));
    return Number.isFinite(minX)?[(minX+maxX)/2,(minY+maxY)/2]:[0,0];
  }
  function regionBoundaryPath(features,project){
    const segments=new Map();
    const addRing=(ring,region)=>{
      for(let i=1;i<ring.length;i++){
        const a=ring[i-1],b=ring[i];
        const pa=`${a[0].toFixed(4)},${a[1].toFixed(4)}`,pb=`${b[0].toFixed(4)},${b[1].toFixed(4)}`,key=pa<pb?`${pa}|${pb}`:`${pb}|${pa}`;
        if(!segments.has(key))segments.set(key,{a,b,regions:new Set(),count:0});const seg=segments.get(key);seg.regions.add(region);seg.count++;
      }
    };
    features.forEach(f=>{const region=regionName(featureCode(f));const g=f.geometry;if(g?.type==='Polygon')g.coordinates.forEach(r=>addRing(r,region));else if(g?.type==='MultiPolygon')g.coordinates.forEach(poly=>poly.forEach(r=>addRing(r,region)));});
    let d='';segments.forEach(seg=>{if(seg.count===1||seg.regions.size>1){const [x1,y1]=project(seg.a[0],seg.a[1]),[x2,y2]=project(seg.b[0],seg.b[1]);d+=`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)} `;}});
    return d;
  }


  function regionFeatures(features,region){return (features||[]).filter(f=>norm(regionName(featureCode(f)))===norm(region));}

  function resetTerritoryMapFocus(){
    state.mapFocusRegion='';state.mapFocusDepartment='';state.mapFocusPending=false;
    state.mapView={x:0,y:0,w:700,h:500};
  }
  function focusTerritoryRegion(region){
    if(!region)return;state.mapFocusRegion=region;state.mapFocusPending=true;
  }
  const MAP_CANVAS = {width:700,height:500,maxZoom:8};
  function clampMapView(){
    const minW=MAP_CANVAS.width/MAP_CANVAS.maxZoom;
    const minH=MAP_CANVAS.height/MAP_CANVAS.maxZoom;
    const v=state.mapView || (state.mapView={x:0,y:0,w:MAP_CANVAS.width,h:MAP_CANVAS.height});
    v.w=Math.max(minW,Math.min(MAP_CANVAS.width,Number(v.w)||MAP_CANVAS.width));
    v.h=Math.max(minH,Math.min(MAP_CANVAS.height,v.w*MAP_CANVAS.height/MAP_CANVAS.width));
    v.x=Math.max(0,Math.min(MAP_CANVAS.width-v.w,Number(v.x)||0));
    v.y=Math.max(0,Math.min(MAP_CANVAS.height-v.h,Number(v.y)||0));
    return v;
  }
  function territoryMapViewBox(){
    const v=clampMapView();
    return `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`;
  }
  function territoryMapZoomPercent(){
    const v=clampMapView();
    return Math.round(MAP_CANVAS.width/v.w*100);
  }
  function territoryMapDetailLevel(){
    const z=territoryMapZoomPercent();
    if(z<145)return 1;       // régions
    if(z<240)return 2;       // départements
    if(z<390)return 3;       // intercommunalités
    if(z<600)return 4;       // villes
    return 5;                // opérations
  }
  function mapDetailText(level){return state.mapFocusDepartment?'Communes':state.mapFocusRegion?'Départements':territoryMapDetailLabel(level);}
  function territoryMapDetailLabel(level){
    return ({1:'Régions',2:'Départements',3:'Intercommunalités',4:'Zoom fin',5:'Opérations'})[level]||'Territoires';
  }
  function territoryMapCityLabelMetrics(zoom){
    const scale=Math.max(1,Number(zoom||100)/100);
    const progress=Math.max(0,Math.min(1,(Number(zoom||100)-120)/480));
    const cityScreen=5.6+1.7*progress;
    const majorScreen=6.4+1.8*progress;
    const metaScreen=4.6+1.2*progress;
    return {
      city:cityScreen/scale,
      cityActive:(cityScreen+.7)/scale,
      major:majorScreen/scale,
      meta:metaScreen/scale,
      stroke:Math.max(.7,2.1/scale)
    };
  }
  function applyTerritoryMapView(svg,host){
    if(!svg)return;
    svg.setAttribute('viewBox',territoryMapViewBox());
    const zoom=territoryMapZoomPercent(), level=territoryMapDetailLevel();
    const label=host?.querySelector('[data-map-zoom-label]');
    if(label)label.textContent=`${zoom}%`;
    if(host){
      host.dataset.detailLevel=String(level);
      const m=territoryMapCityLabelMetrics(zoom);
      host.style.setProperty('--obs-map-city-name-size',`${m.city.toFixed(2)}px`);
      host.style.setProperty('--obs-map-city-active-size',`${m.cityActive.toFixed(2)}px`);
      host.style.setProperty('--obs-map-major-city-size',`${m.major.toFixed(2)}px`);
      host.style.setProperty('--obs-map-city-meta-size',`${m.meta.toFixed(2)}px`);
      host.style.setProperty('--obs-map-city-stroke',`${m.stroke.toFixed(2)}px`);
      host.style.setProperty('--obs-map-city-meta-display',level>=5?'inline':'none');
      host.style.setProperty('--obs-map-major-meta-display',level>=3?'inline':'none');
      const historicalNamesVisible=level>=4;
      host.style.setProperty('--obs-map-city-name-display',historicalNamesVisible?'inline':'none');
      host.style.setProperty('--obs-map-major-name-display',historicalNamesVisible?'inline':'none');
      const d=host.querySelector('[data-map-detail-label]');if(d)d.textContent=`Détail : ${mapDetailText(level)}`;
    }
  }
  function zoomTerritoryMap(svg,host,factor,clientX,clientY){
    if(!svg||!Number.isFinite(factor)||factor<=0)return;
    const rect=svg.getBoundingClientRect(); if(!rect.width||!rect.height)return;
    const v=clampMapView();
    const rx=Math.max(0,Math.min(1,(Number.isFinite(clientX)?clientX:rect.left+rect.width/2)-rect.left)/rect.width);
    const ry=Math.max(0,Math.min(1,(Number.isFinite(clientY)?clientY:rect.top+rect.height/2)-rect.top)/rect.height);
    const focusX=v.x+rx*v.w, focusY=v.y+ry*v.h;
    const targetW=Math.max(MAP_CANVAS.width/MAP_CANVAS.maxZoom,Math.min(MAP_CANVAS.width,v.w/factor));
    const targetH=targetW*MAP_CANVAS.height/MAP_CANVAS.width;
    v.x=focusX-rx*targetW; v.y=focusY-ry*targetH; v.w=targetW; v.h=targetH;
    clampMapView(); applyTerritoryMapView(svg,host);
  }
  function setupTerritoryMapNavigation(host){
    const svg=host?.querySelector('.obs-france-map'); if(!svg)return;
    applyTerritoryMapView(svg,host);
    svg.addEventListener('wheel',e=>{
      e.preventDefault();
      zoomTerritoryMap(svg,host,e.deltaY<0?1.18:(1/1.18),e.clientX,e.clientY);
    },{passive:false});
    svg.addEventListener('contextmenu',e=>e.preventDefault());
    let dragging=false,lastX=0,lastY=0,pointerId=null;
    svg.addEventListener('pointerdown',e=>{
      if(e.button!==2)return;
      e.preventDefault(); dragging=true; pointerId=e.pointerId; lastX=e.clientX; lastY=e.clientY;
      svg.classList.add('is-panning');
      try{svg.setPointerCapture(e.pointerId);}catch{}
    });
    svg.addEventListener('pointermove',e=>{
      if(!dragging||e.pointerId!==pointerId)return;
      e.preventDefault();
      const rect=svg.getBoundingClientRect(); if(!rect.width||!rect.height)return;
      const dx=e.clientX-lastX,dy=e.clientY-lastY; lastX=e.clientX; lastY=e.clientY;
      const v=clampMapView(); v.x-=dx*v.w/rect.width; v.y-=dy*v.h/rect.height;
      clampMapView(); applyTerritoryMapView(svg,host);
    });
    const stop=e=>{
      if(!dragging||e.pointerId!==pointerId)return;
      dragging=false; pointerId=null; svg.classList.remove('is-panning');
      try{svg.releasePointerCapture(e.pointerId);}catch{}
    };
    svg.addEventListener('pointerup',stop); svg.addEventListener('pointercancel',stop);
    host.querySelectorAll('[data-map-zoom]').forEach(btn=>btn.addEventListener('click',e=>{
      e.preventDefault(); e.stopPropagation();
      const action=btn.dataset.mapZoom;
      if(action==='in')zoomTerritoryMap(svg,host,1.35);
      else if(action==='out')zoomTerritoryMap(svg,host,1/1.35);
    }));
  }

  const MAP_GEO_CACHE_KEY='newosb-map-communes-v1';
  const mapGeoCache=(()=>{try{return new Map(Object.entries(JSON.parse(localStorage.getItem(MAP_GEO_CACHE_KEY)||'{}')));}catch{return new Map();}})();
  const mapEpciCache=new Map();
  function saveMapGeoCache(){try{const obj=Object.fromEntries([...mapGeoCache.entries()].slice(-500));localStorage.setItem(MAP_GEO_CACHE_KEY,JSON.stringify(obj));}catch{}}
  async function fetchGeoJson(url){const r=await fetch(url,{cache:'force-cache'});if(!r.ok)throw new Error(`Géo API ${r.status}`);return r.json();}
  async function resolveEpciName(code){
    if(!code)return''; if(mapEpciCache.has(code))return mapEpciCache.get(code);
    try{const d=await fetchGeoJson(`https://geo.api.gouv.fr/epcis/${encodeURIComponent(code)}?fields=nom,code`);const name=String(d?.nom||'').trim();mapEpciCache.set(code,name);return name;}catch{mapEpciCache.set(code,'');return'';}
  }
  function mapLocationKey(op){return [op.insee||'',op.postalCode||'',op.city||'',op.department||''].join('|');}
  async function resolveOperationMapGeo(op){
    const lon=Number(op.longitude),lat=Number(op.latitude);
    if(Number.isFinite(lon)&&Number.isFinite(lat)&&lon>-10&&lon<15&&lat>40&&lat<55)return {lon,lat,city:op.city||'',epci:op.intercommunality||'',insee:op.insee||''};
    const key=mapLocationKey(op); if(mapGeoCache.has(key))return mapGeoCache.get(key);
    let url='';
    if(op.insee)url=`https://geo.api.gouv.fr/communes/${encodeURIComponent(op.insee)}?fields=nom,code,centre,codeDepartement,codeEpci,epci&format=json&geometry=centre`;
    else if(op.postalCode)url=`https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(op.postalCode)}&fields=nom,code,centre,codeDepartement,codeEpci,epci&format=json&geometry=centre`;
    else if(op.city)url=`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(op.city)}${op.department?`&codeDepartement=${encodeURIComponent(op.department)}`:''}&boost=population&fields=nom,code,centre,codeDepartement,codeEpci,epci&format=json&geometry=centre`;
    if(!url){mapGeoCache.set(key,null);return null;}
    try{
      const d=await fetchGeoJson(url), list=Array.isArray(d)?d:[d];
      let c=list.find(x=>op.city&&norm(x?.nom)===norm(op.city))||list.find(x=>String(x?.codeDepartement||'')===String(op.department||''))||list[0];
      const coords=c?.centre?.coordinates; if(!Array.isArray(coords)||coords.length<2)throw new Error('centre absent');
      let epci=String(op.intercommunality||c?.epci?.nom||'').trim(); if(!epci&&c?.codeEpci)epci=await resolveEpciName(c.codeEpci);
      const meta={lon:Number(coords[0]),lat:Number(coords[1]),city:String(c?.nom||op.city||'').trim(),epci,insee:String(c?.code||op.insee||'').trim()};
      mapGeoCache.set(key,meta); saveMapGeoCache();
      if(!op.intercommunality&&epci)op.intercommunality=epci;
      return meta;
    }catch(err){console.warn('NEWOSB géolocalisation commune:',op.city||op.postalCode||op.insee,err);mapGeoCache.set(key,null);saveMapGeoCache();return null;}
  }
  async function hydrateTerritoryDetailOverlay(host,project,ops,token){
    const svg=host?.querySelector('.obs-france-map'), layer=host?.querySelector('#obsMapDetailLayer'); if(!svg||!layer)return;
    const unique=new Map();
    (ops||[]).forEach(op=>{const key=mapLocationKey(op)||op.code;if(!unique.has(key))unique.set(key,{op,members:[]});unique.get(key).members.push(op);});
    const sample=[...unique.values()].slice(0,120);
    const geos=await Promise.all(sample.map(async item=>({op:item.op,members:item.members,geo:await resolveOperationMapGeo(item.op)})));
    if(token!==state.renderToken||!document.getElementById('obsTerritoryMap'))return;
    const cities=new Map(), epcis=new Map(), points=[];
    geos.forEach(({op,members,geo})=>{if(!geo||!Number.isFinite(geo.lon)||!Number.isFinite(geo.lat))return;const [x,y]=project(geo.lon,geo.lat), weight=Math.max(1,members.length);const city=geo.city||op.city||'Commune non précisée',ck=`${norm(city)}|${op.department||''}`;if(!cities.has(ck))cities.set(ck,{name:city,department:op.department||'',x:0,y:0,n:0,zones:new Map(),epci:geo.epci||op.intercommunality||''});const c=cities.get(ck);c.x+=x*weight;c.y+=y*weight;c.n+=weight;members.forEach(m=>{const z=m.socialZone||'Non précisé';c.zones.set(z,(c.zones.get(z)||0)+1);if(!m.intercommunality&&(geo.epci||op.intercommunality))m.intercommunality=geo.epci||op.intercommunality;points.push({op:m,x,y});});if(!c.epci&&(geo.epci||op.intercommunality))c.epci=geo.epci||op.intercommunality;const eName=geo.epci||op.intercommunality||'';if(eName){const ek=norm(eName);if(!epcis.has(ek))epcis.set(ek,{name:eName,x:0,y:0,n:0});const e=epcis.get(ek);e.x+=x*weight;e.y+=y*weight;e.n+=weight;}});
    const epciSvg=state.mapLayers.intercommunalities?[...epcis.values()].map(e=>{const x=e.x/e.n,y=e.y/e.n;return `<g class="obs-map-epci-label ${activeCross('intercommunality',e.name)?'is-active':''}" ${crossAttrs('intercommunality',e.name,`Intercommunalité : ${e.name}`)}><rect x="${(x-48).toFixed(1)}" y="${(y-10).toFixed(1)}" width="96" height="20" rx="10"></rect><text x="${x.toFixed(1)}" y="${(y+2).toFixed(1)}" text-anchor="middle">${esc(shorten(e.name,24))}</text><title>${esc(e.name)} · ${fmt(e.n)} opération${e.n>1?'s':''} localisée${e.n>1?'s':''}</title></g>`;}).join(''):'';
    const citySvg=''; // V05.30: repères de villes volontairement supprimés pour alléger la cartographie.
    const opSvg='';
    layer.innerHTML=`${epciSvg}${citySvg}${opSvg}`;
    applyTerritoryMapView(svg,host);
  }

  function legacyMapMarkerScale(){const z=Math.max(.6,territoryMapZoomPercent()/100);return Math.max(.52,Math.min(1.28,1/z));}
  // Pastilles d'opérations (région ou département) : un clic ouvre la liste des opérations regroupées.
  function groupedMapMarkerSvg(features,project,counts,mode='department',className='obs-map-marker',opsByDep=new Map(),registry=null){
    const max=Math.max(1,...counts.values()),scale=legacyMapMarkerScale();
    if(mode==='region'){
      const groups=new Map();
      features.forEach(f=>{const code=featureCode(f),r=regionName(code);if(!groups.has(r))groups.set(r,{features:[],count:0,ops:[]});const g=groups.get(r);g.features.push(f);g.count+=counts.get(code)||0;g.ops.push(...(opsByDep.get(code)||[]));});
      return [...groups.entries()].map(([r,g])=>{if(!g.count)return'';registry?.set(`region|${r}`,{title:r,sub:'Région',ops:g.ops,zoom:{key:'region',value:r}});const c=groupCenter(g.features,project),digits=String(g.count).length,h=(16+Math.min(7,Math.sqrt(g.count)))*scale,w=(22+digits*6+Math.min(20,Math.sqrt(g.count)*2.2))*scale,y=c[1]+(17*scale);return `<g class="${className} obs-map-group-region obs-map-count-pill" ${pastilleAttrs('region',r,r,g.count)}><rect x="${(c[0]-w/2).toFixed(1)}" y="${(y-h/2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h/2).toFixed(1)}"></rect><text x="${c[0].toFixed(1)}" y="${(y+2.7*scale).toFixed(1)}" text-anchor="middle" style="font-size:${(7.5*scale).toFixed(2)}px">${fmt(g.count)}</text><title>${esc(r)} · ${fmt(g.count)} opération${g.count>1?'s':''} · cliquer pour la liste</title></g>`;}).join('');
    }
    return features.map(f=>{const code=featureCode(f),count=counts.get(code)||0;if(!count)return'';registry?.set(`department|${code}`,{title:`${departmentName(code)} (${code})`,sub:regionName(code),ops:opsByDep.get(code)||[],zoom:{key:'department',value:code}});const c=featureCenter(f,project),rad=(5+8*Math.sqrt(count/max))*scale;return `<g class="${className}" ${pastilleAttrs('department',code,departmentName(code),count)}><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${rad.toFixed(1)}"></circle><text x="${c[0].toFixed(1)}" y="${(c[1]+3*scale).toFixed(1)}" text-anchor="middle" style="font-size:${(7.5*scale).toFixed(2)}px">${fmt(count)}</text><title>${esc(departmentName(code))} · ${fmt(count)} opération${count>1?'s':''} · cliquer pour la liste</title></g>`;}).join('');
  }



  async function hydrateTerritoryMap(token){ return hydrateTerritoryMapLegacy(token); }

  // V6.23 : contours détaillés (pleine résolution) chargés seulement quand on zoome sur une région ou un
  // département ; communes du département (géo API) pour le zoom départemental. Gardés en mémoire uniquement.
  const DETAILED_DEPARTMENT_URLS=['https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements.geojson','https://cdn.jsdelivr.net/gh/gregoiredavid/france-geojson@master/departements.geojson'];
  let detailedDepartmentsPromise=null;
  function loadDetailedDepartments(){
    if(!detailedDepartmentsPromise)detailedDepartmentsPromise=(async()=>{for(const url of DETAILED_DEPARTMENT_URLS){try{const g=await fetchGeoJson(url),m=new Map();(g?.features||[]).forEach(f=>{const c=featureCode(f);if(c)m.set(c,f);});if(m.size)return m;}catch(err){console.warn('NEWOSB contours détaillés:',url,err);}}detailedDepartmentsPromise=null;return null;})();
    return detailedDepartmentsPromise;
  }
  const departmentCommunesCache=new Map();
  function loadDepartmentCommunes(code){
    if(!departmentCommunesCache.has(code))departmentCommunesCache.set(code,fetchGeoJson(`https://geo.api.gouv.fr/departements/${encodeURIComponent(code)}/communes?format=geojson&geometry=contour&fields=nom,code`).then(g=>Array.isArray(g?.features)?g.features:[]).catch(err=>{console.warn('NEWOSB communes:',code,err);departmentCommunesCache.delete(code);return [];}));
    return departmentCommunesCache.get(code);
  }
  // Fenêtre contextuelle d'une pastille : liste des opérations regroupées, chaque ligne ouvre la fiche.
  var mapPopEl=null; // var : renderPage peut fermer la fenêtre avant l'initialisation de ce bloc
  function closeMapPopover(){if(mapPopEl){mapPopEl.remove();mapPopEl=null;}}
  function mapPopRows(ops,q){
    const nq=norm(q||''),rows=ops.filter(o=>!nq||[o.code,o.name,o.moa,o.city,o.referential].some(v=>norm(v).includes(nq)));
    return rows.length?rows.map(o=>`<li><button type="button" data-map-pop-op="${attr(o.code)}"><b>${esc(o.name||o.code)}</b><span>${esc([o.code,o.city,o.referential].filter(Boolean).join(' · '))}</span><small><i class="obs-pill ${o.status==='cancelled'?'red':(o.status==='incomplete'?'warn':'')}">${esc(o.rawStatus||STATUS_LABELS[o.status]||o.status||'')}</i>${o.dwellings?`${fmt(o.dwellings)} lgts`:''}</small></button></li>`).join(''):'<li class="obs-map-pop-empty">Aucune opération ne correspond.</li>';
  }
  function openMapPastille(el){
    const host=el.closest('#obsTerritoryMap'),kind=el.dataset.mapPastille,value=decodeURIComponent(el.dataset.mapPastilleValue||''),entry=host?._pastilles?.get(`${kind}|${value}`);
    if(!entry)return;
    closeMapPopover();
    const ops=[...entry.ops].sort((a,b)=>String(a.name||a.code).localeCompare(String(b.name||b.code),'fr',{numeric:true}));
    const pop=document.createElement('div');pop.className='obs-map-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label',`Opérations : ${entry.title}`);
    const zoom=entry.zoom&&!(entry.zoom.key==='department'&&state.mapFocusDepartment===entry.zoom.value)?`<button type="button" class="obs-card-action" data-map-pop-zoom="1">${entry.zoom.key==='region'?'Zoomer sur la région':'Zoomer sur le département'}</button>`:'';
    pop.innerHTML=`<header><div><span>${esc(entry.sub||'')}</span><h3>${esc(entry.title)}</h3><small>${fmt(ops.length)} opération${ops.length>1?'s':''}</small></div><button type="button" class="obs-map-pop-close" data-map-pop-close aria-label="Fermer">×</button></header>${ops.length>8?`<label class="obs-map-pop-search"><span>⌕</span><input type="search" data-map-pop-search placeholder="Rechercher une opération…" autocomplete="off"></label>`:''}<ul data-map-pop-list>${mapPopRows(ops,'')}</ul>${zoom?`<footer>${zoom}</footer>`:''}`;
    (document.fullscreenElement||document.body).appendChild(pop);mapPopEl=pop; // visible aussi en plein écran
    const r=el.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight,vw=window.innerWidth,vh=window.innerHeight;
    let left=r.right+10,top=r.top+r.height/2-ph/2;if(left+pw>vw-10)left=r.left-pw-10;if(left<10)left=Math.max(10,(vw-pw)/2);top=Math.max(10,Math.min(vh-ph-10,top));
    pop.style.left=`${Math.round(left)}px`;pop.style.top=`${Math.round(top)}px`;
    pop.addEventListener('input',e=>{if(e.target.matches('[data-map-pop-search]'))pop.querySelector('[data-map-pop-list]').innerHTML=mapPopRows(ops,e.target.value);});
    pop.addEventListener('click',e=>{
      if(e.target.closest('[data-map-pop-close]')){closeMapPopover();el.focus?.();return;}
      const row=e.target.closest('[data-map-pop-op]');if(row){closeMapPopover();openOperation(row.dataset.mapPopOp);return;}
      if(e.target.closest('[data-map-pop-zoom]')&&entry.zoom){closeMapPopover();const z=entry.zoom;document.querySelector(`#obsTerritoryMap [data-cross-key="${z.key}"][data-cross-value="${attr(encodeURIComponent(z.value))}"]`)?.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
    });
    (pop.querySelector('[data-map-pop-search]')||pop.querySelector('[data-map-pop-op]')||pop.querySelector('[data-map-pop-close]'))?.focus({preventScroll:true});
  }
  document.addEventListener('pointerdown',e=>{if(mapPopEl&&!mapPopEl.contains(e.target)&&!e.target.closest?.('[data-map-pastille]'))closeMapPopover();},true);
  function pastilleAttrs(kind,value,label,count){
    return `data-map-pastille="${attr(kind)}" data-map-pastille-value="${attr(encodeURIComponent(String(value)))}" role="button" tabindex="0" aria-label="${attr(`${label} · ${count} opération${count>1?'s':''} · afficher la liste`)}"`;
  }
  async function hydrateTerritoryMapLegacy(token){
    const host=document.getElementById('obsTerritoryMap'); if(!host||!engine.getDepartmentGeoJSON)return;
    host.dataset.basemap='legacy';
    const alive=()=>token===state.renderToken&&host.isConnected;
    try{
      const geo=await engine.getDepartmentGeoJSON(); if(!alive())return;
      const allFeatures=(geo?.features||[]).filter(f=>metroDepartment(featureCode(f)));
      const focusDep=state.mapFocusDepartment, focusRegion=state.mapFocusRegion, focused=!!(focusDep||focusRegion);
      // Zoom sur une région ou un département : contours en pleine résolution, projetés sur toute la carte.
      let detailed=null;
      if(focused){const pending=host.querySelector('.obs-map-loading');if(pending)pending.textContent='Chargement des contours détaillés…';detailed=await loadDetailedDepartments();if(!alive())return;}
      const pick=f=>detailed?.get(featureCode(f))||f;
      const visibleFeatures=(focusDep?allFeatures.filter(f=>featureCode(f)===focusDep):focusRegion?regionFeatures(allFeatures,focusRegion):allFeatures).map(pick);
      if(!visibleFeatures.length)throw new Error('Territoire introuvable sur la carte.');
      const project=focused?projector(visibleFeatures,{x:28,y:22,width:644,height:456}):projector(allFeatures,{x:24,y:20,width:652,height:450});
      const tol=focused?0.3:0;
      if(state.mapFocusPending){state.mapView={x:0,y:0,w:MAP_CANVAS.width,h:MAP_CANVAS.height};state.mapFocusPending=false;}
      const baseOps=filteredOperations({ignoreCrossKeys:['department','region']});
      const mapOps=focusDep?baseOps.filter(o=>String(o.department||'')===focusDep):focusRegion?baseOps.filter(o=>norm(operationRegion(o))===norm(focusRegion)):baseOps;
      const counts=new Map(), zonesByDep=new Map(), opsByDep=new Map();
      mapOps.forEach(o=>{const dep=String(o.department||'');if(!dep)return;counts.set(dep,(counts.get(dep)||0)+1);if(!opsByDep.has(dep))opsByDep.set(dep,[]);opsByDep.get(dep).push(o);const z=o.socialZone||'Non précisé';if(!zonesByDep.has(dep))zonesByDep.set(dep,new Map());const m=zonesByDep.get(dep);m.set(z,(m.get(z)||0)+1);});
      host._pastilles=new Map();
      const max=Math.max(1,...counts.values()), defs=[], paths=[];
      visibleFeatures.forEach((f,idx)=>{
        const code=featureCode(f),v=counts.get(code)||0,active=activeCross('department',code), zoneMap=zonesByDep.get(code)||new Map();
        let fill=focusDep?'#F7FAF8':'#F5F8F6';
        if(state.mapLayers.zoning && zoneMap.size){
          const entries=[...zoneMap.entries()].filter(([z])=>norm(z)!=='non precise'&&norm(z)!=='non précisé');
          if(entries.length===1) fill=mapZoneColor(entries[0][0]);
          else if(entries.length>1){
            const id=`obs-zone-${code.replace(/[^A-Z0-9]/gi,'')}-${idx}`,total=entries.reduce((a,[,n])=>a+n,0)||1;let cursor=0,stops='';
            entries.sort((a,b)=>a[0].localeCompare(b[0],'fr')).forEach(([z,n])=>{const a=cursor/total*100;cursor+=n;const b=cursor/total*100,c=mapZoneColor(z);stops+=`<stop offset="${a}%" stop-color="${c}"/><stop offset="${b}%" stop-color="${c}"/>`;});
            defs.push(`<linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">${stops}</linearGradient>`);fill=`url(#${id})`;
          }
        } else if(state.mapLayers.operations && v && !focusDep){ fill=`rgba(22,134,79,${(.12+.62*Math.sqrt(v/max)).toFixed(3)})`; }
        const stroke=focusDep?'#06402B':(state.mapLayers.departments?'#FFFFFF':'rgba(255,255,255,.18)'),sw=focusDep?1.6:(state.mapLayers.departments?(focused?1.4:1.15):.3);
        const clickable=focusDep?'':crossAttrs('department',code,`Département : ${departmentName(code)}`);
        paths.push(`<path class="obs-map-dep ${active?'is-active':''} ${focusDep?'is-focus':''}" d="${geometryPath(f.geometry,project,tol)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${clickable}><title>${esc(departmentName(code))} · ${fmt(v)} projet${v>1?'s':''}${zoneMap.size?` · ${[...zoneMap.entries()].map(([z,n])=>`${z}: ${n}`).join(' / ')}`:''}${focusDep?'':' · cliquer pour zoomer'}</title></path>`);
      });
      const regionGroups=new Map();visibleFeatures.forEach(f=>{const r=regionName(featureCode(f));if(!regionGroups.has(r))regionGroups.set(r,[]);regionGroups.get(r).push(f);});
      const regionOutline=state.mapLayers.regions&&!focusDep?`<path class="obs-map-region-outline" d="${regionBoundaryPath(visibleFeatures,project)}"/>`:'';
      const regionHitOverlay=state.mapLayers.regions&&!focused?[...regionGroups.entries()].map(([r,fs])=>`<path class="obs-map-region-hit" d="${fs.map(f=>geometryPath(f.geometry,project)).join(' ')}" ${crossAttrs('region',r,`Région : ${r}`)}><title>${esc(r)} · cliquer pour zoomer</title></path>`).join(''):'';
      const regionLabels=state.mapLayers.regions&&!focused?[...regionGroups.entries()].map(([r,fs])=>{const c=groupCenter(fs,project),active=activeCross('region',r),sc=legacyMapMarkerScale(),w=76*sc,h=20*sc;return `<g class="obs-map-region-label ${active?'is-active':''}" ${crossAttrs('region',r,`Région : ${r}`)}><rect x="${(c[0]-w/2).toFixed(1)}" y="${(c[1]-h/2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h/2).toFixed(1)}"></rect><text x="${c[0].toFixed(1)}" y="${(c[1]+3*sc).toFixed(1)}" text-anchor="middle" style="font-size:${(8*sc).toFixed(2)}px">${esc(shorten(r,16))}</text></g>`;}).join(''):'';
      const regionOverlay=regionOutline+regionHitOverlay+regionLabels;
      const departmentLabels=state.mapLayers.departments&&!focusDep?visibleFeatures.map(f=>{const code=featureCode(f),v=counts.get(code)||0,c=featureCenter(f,project);return `<g class="obs-map-dept-label ${activeCross('department',code)?'is-active':''}" ${crossAttrs('department',code,`Département : ${departmentName(code)}`)}><text x="${c[0].toFixed(1)}" y="${(c[1]-(state.mapLayers.operations&&v?16:0)*legacyMapMarkerScale()).toFixed(1)}" text-anchor="middle">${esc(focusRegion?`${code} · ${shorten(departmentName(code),18)}`:code)}</text><title>${esc(departmentName(code))} · ${fmt(v)} projet${v>1?'s':''} · cliquer pour zoomer</title></g>`;}).join(''):'';
      const markers=state.mapLayers.operations&&!focusDep?groupedMapMarkerSvg(visibleFeatures,project,counts,focusRegion?'department':state.mapOperationGrouping,'obs-map-marker',opsByDep,host._pastilles):'';
      const zoningLegend=state.mapLayers.zoning?`<div class="obs-zone-legend"><span><i style="--z:#06402B"></i>Zone 1</span><span><i style="--z:#79A98F"></i>Zone 2</span><span><i style="--z:#D5E5C8"></i>Zone 3</span><span><i style="--z:#E9EEEB"></i>Non renseigné</span></div>`:'';
      const note=focusDep?'Contours des communes · pastille = opérations d’une commune (cliquer pour la liste)':`${state.mapLayers.zoning?'Fond = zonage 1/2/3 des opérations localisées':'Fond = densité d’opérations'} · clic sur un territoire = zoom · clic sur une pastille = liste des opérations`;
      host.innerHTML=`<div class="obs-map-controls" aria-label="Commandes de zoom de la carte"><button type="button" data-map-zoom="in" title="Zoom avant" aria-label="Zoom avant">+</button><button type="button" data-map-zoom="out" title="Zoom arrière" aria-label="Zoom arrière">−</button><span data-map-zoom-label>${territoryMapZoomPercent()}%</span><small data-map-detail-label>Détail : ${mapDetailText(territoryMapDetailLevel())}</small></div><svg class="obs-france-map ${focused?'is-focused':''}" viewBox="${territoryMapViewBox()}" role="img" aria-label="Carte multicouche des territoires"><defs>${defs.join('')}</defs>${paths.join('')}<g id="obsMapCommuneLayer"></g>${regionOverlay}${departmentLabels}${markers}<g id="obsMapDetailLayer"></g><g id="obsMapCommuneMarkers"></g></svg>${zoningLegend}<div class="obs-map-legend-note">${note} · molette = zoom · clic droit maintenu = déplacer</div>${focused&&!detailed?'<div class="obs-map-precision-note">Contours détaillés indisponibles : contours simplifiés affichés.</div>':''}`;
      setupTerritoryMapNavigation(host);
      hydrateTerritoryDetailOverlay(host,project,mapOps,token).catch(err=>console.warn('NEWOSB détails cartographiques:',err));
      if(focusDep)hydrateDepartmentFocus(host,project,focusDep,mapOps,token).catch(err=>console.warn('NEWOSB zoom département:',err));
    }catch(err){
      console.warn('NEWOSB carte:',err);
      if(alive())host.innerHTML='<div class="obs-empty">Le fond cartographique n’a pas pu être chargé. Les répartitions Région / Département restent utilisables.</div>';
    }
  }
  // Zoom départemental : contours des communes et une pastille par commune (position réelle de la commune).
  async function hydrateDepartmentFocus(host,project,dep,ops,token){
    const alive=()=>token===state.renderToken&&host.isConnected;
    const [communes,geos]=await Promise.all([loadDepartmentCommunes(dep),Promise.all(ops.slice(0,400).map(async op=>({op,geo:await resolveOperationMapGeo(op)})))]);
    if(!alive())return;
    const byCommune=new Map(),unlocated=[];
    geos.forEach(({op,geo})=>{if(!geo||!Number.isFinite(geo.lon)||!Number.isFinite(geo.lat)){unlocated.push(op);return;}const name=geo.city||op.city||'Commune non précisée',key=geo.insee||op.insee||norm(name);if(!byCommune.has(key))byCommune.set(key,{name,lon:0,lat:0,ops:[]});const c=byCommune.get(key);c.lon+=geo.lon;c.lat+=geo.lat;c.ops.push(op);});
    const withOps=new Set([...byCommune.keys()]);
    const layer=host.querySelector('#obsMapCommuneLayer');
    if(layer&&communes.length)layer.innerHTML=communes.map(f=>{const code=String(f?.properties?.code||''),has=withOps.has(code);return `<path class="obs-map-commune ${has?'has-ops':''}" d="${geometryPath(f.geometry,project,0.35)}"><title>${esc(f?.properties?.nom||'')}${has?` · ${fmt(byCommune.get(code).ops.length)} opération${byCommune.get(code).ops.length>1?'s':''}`:''}</title></path>`;}).join('');
    const markersEl=host.querySelector('#obsMapCommuneMarkers');if(!markersEl)return;
    const list=[...byCommune.entries()].sort((a,b)=>b[1].ops.length-a[1].ops.length),max=Math.max(1,...list.map(([,c])=>c.ops.length)),sc=legacyMapMarkerScale();
    host._pastilles=host._pastilles||new Map();
    markersEl.innerHTML=state.mapLayers.operations?list.map(([key,c])=>{const n=c.ops.length,[x,y]=project(c.lon/n,c.lat/n),rad=(6+9*Math.sqrt(n/max))*sc;host._pastilles.set(`commune|${key}`,{title:c.name,sub:departmentName(dep),ops:c.ops});return `<g class="obs-map-marker obs-map-commune-marker" ${pastilleAttrs('commune',key,c.name,n)}><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rad.toFixed(2)}"></circle><text x="${x.toFixed(2)}" y="${(y+3*sc).toFixed(2)}" text-anchor="middle" style="font-size:${(7.5*sc).toFixed(2)}px">${fmt(n)}</text><title>${esc(c.name)} · ${fmt(n)} opération${n>1?'s':''} · cliquer pour la liste</title></g>`;}).join(''):'';
    if(unlocated.length&&state.mapLayers.operations){host._pastilles.set(`commune|__unlocated`,{title:'Opérations non localisées',sub:departmentName(dep),ops:unlocated});markersEl.insertAdjacentHTML('beforeend',`<g class="obs-map-marker obs-map-unlocated" ${pastilleAttrs('commune','__unlocated','Opérations non localisées',unlocated.length)}><rect x="${(MAP_CANVAS.width-150)}" y="${(MAP_CANVAS.height-34)}" width="140" height="22" rx="11"></rect><text x="${MAP_CANVAS.width-80}" y="${MAP_CANVAS.height-19}" text-anchor="middle">${fmt(unlocated.length)} sans commune localisée</text></g>`);}
    applyTerritoryMapView(host.querySelector('.obs-france-map'),host);
  }

  function applyGlobalFilterSearch(input){
    if(!input)return;
    const key=input.dataset.globalFilterSearch||'';if(!state.filterSearch)state.filterSearch={};state.filterSearch[key]=input.value||'';state.openGlobalFilter=key;
    const q=norm(input.value||''),menu=input.closest('.obs-check-menu');
    menu?.querySelectorAll(`[data-filter-option="${key}"]`).forEach(label=>{const hide=Boolean(q&&!norm(label.textContent).includes(q));label.classList.toggle('is-search-hidden',hide);label.hidden=hide;});
  }
  filtersEl?.addEventListener('input',e=>{const input=e.target.closest('[data-global-filter-search]');if(!input)return;applyGlobalFilterSearch(input);});
  filtersEl?.addEventListener('keyup',e=>{const input=e.target.closest('[data-global-filter-search]');if(!input)return;applyGlobalFilterSearch(input);});
  filtersEl?.addEventListener('pointerdown',e=>{const input=e.target.closest('[data-global-filter-search]');if(!input)return;e.stopPropagation();});
  filtersEl?.addEventListener('click',e=>{const input=e.target.closest('[data-global-filter-search]');if(input){e.stopPropagation();try{input.focus({preventScroll:true});}catch{input.focus();}return;}});
  filtersEl?.addEventListener('change',e=>{const c=e.target.closest('[data-global-filter-check]');if(!c)return;if(shareFilterBlocked(c.dataset.globalFilterCheck)){renderFilters();return;}preserveUiScroll(()=>{const key=c.dataset.globalFilterCheck,value=c.value;state.openGlobalFilter=key;let vals=globalFilterValues(key).filter(v=>norm(v)!==norm(value));if(c.checked)vals.push(value);state.filters[key]=vals;if(key==='moaGroup')syncMoaSelectionFromGroups();reconcileTerritoryGlobalFilters(key);renderFilters();renderPage();});});
  filtersEl?.addEventListener('click',e=>{
    const summary=e.target.closest('.obs-check-filter>summary');if(summary){const details=summary.parentElement;setTimeout(()=>{if(details?.open){const input=details.querySelector('[data-global-filter-search]');try{input?.focus({preventScroll:true});}catch{input?.focus();}}},0);}
    const all=e.target.closest('[data-global-filter-all]');if(all&&shareFilterBlocked(all.dataset.globalFilterAll))return;const blockedClear=e.target.closest('[data-global-filter-clear]');if(blockedClear&&shareFilterBlocked(blockedClear.dataset.globalFilterClear))return;if(all){e.preventDefault();preserveUiScroll(()=>{const key=all.dataset.globalFilterAll;state.openGlobalFilter=key;const visible=[...filtersEl.querySelectorAll(`[data-global-filter-check="${key}"]`)].filter(i=>!i.closest('[data-filter-option]')?.hidden).map(i=>i.value);state.filters[key]=uniq([...globalFilterValues(key),...visible]);if(key==='moaGroup')syncMoaSelectionFromGroups();reconcileTerritoryGlobalFilters(key);renderFilters();renderPage();});return;}const clear=e.target.closest('[data-global-filter-clear]');if(clear){e.preventDefault();preserveUiScroll(()=>{const key=clear.dataset.globalFilterClear;state.openGlobalFilter=key;state.filters[key]=[];if(key==='moaGroup')syncMoaSelectionFromGroups();reconcileTerritoryGlobalFilters(key);renderFilters();renderPage();});}});
  sidebarToggle?.addEventListener('click',()=>setSidebarCollapsed(!layoutEl?.classList.contains('is-sidebar-collapsed')));
  document.getElementById('obsNav')?.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)changePage(b.dataset.page);});
  document.getElementById('obsReportsNav')?.addEventListener('click',()=>changePage('reports'));
  document.getElementById('obsResetFilters')?.addEventListener('click',()=>preserveUiScroll(()=>{Object.keys(state.filters).forEach(k=>state.filters[k]=[]);state.filterSearch={};state.openGlobalFilter='';state.autoMoaFromGroup=[];state.crossFilters=[];state.performanceMatrixMentions=[];state.performanceMatrixPerformances=[];state.matrixSearch={mention:'',performance:''};resetTerritoryMapFocus();state.search='';if(searchEl)searchEl.value='';renderFilters();renderPage();}));
  searchEl?.addEventListener('input',e=>{state.search=e.target.value||'';renderPage();});
  const searchPerfEl=document.getElementById('obsSearchPerf');
  try{ state.searchPerf=localStorage.getItem('newosb.searchPerf.v1')==='1'; }catch{} if(searchPerfEl) searchPerfEl.checked=!!state.searchPerf;
  searchPerfEl?.addEventListener('change',e=>{state.searchPerf=e.target.checked;try{localStorage.setItem('newosb.searchPerf.v1',state.searchPerf?'1':'0');}catch{}renderPage();});
  document.getElementById('obsSourceBtn')?.addEventListener('click',()=>engine.showDataSource());
  document.getElementById('obsDemoConnect')?.addEventListener('click',()=>engine.showDataSource());
  document.getElementById('obsRefreshBtn')?.addEventListener('click',async()=>{if(runtime().connected||engine.sourceConfigured()){try{await engine.refresh();}catch{}}else engine.showDataSource();});
  document.getElementById('obsGeneratorBtn')?.addEventListener('click',()=>{const scope=generatorLaunchScope();engine.openGenerator(scope,()=>generatorHandoffData(scope),()=>generatorOtherRows(scope));});
  document.querySelectorAll('[data-obs-drawer-close="1"]').forEach(el=>el.addEventListener('click',closeDrawer));
  drawerTabs?.addEventListener('click',e=>{const b=e.target.closest('[data-drawer-tab]');if(!b)return;state.drawerTab=b.dataset.drawerTab;renderDrawer();});
  drawerBody?.addEventListener('click',e=>{const gm=e.target.closest('[data-group-moa]');if(gm){state.activeGroupMoa=gm.dataset.groupMoa;state.operationsPage=1;renderDrawer();return;}const gb=e.target.closest('[data-group-back]');if(gb){state.activeGroupMoa='';state.operationsPage=1;renderDrawer();return;}const opPager=e.target.closest('[data-table-page="operations"][data-page]');if(opPager&&state.activeMoaGroup){state.operationsPage=Math.max(1,Number(opPager.dataset.page)||1);renderDrawer();return;}const opLink=e.target.closest('[data-op-code]');if(opLink&&state.activeMoaGroup){openOperation(opLink.dataset.opCode);return;}const view=e.target.closest('[data-table-view="raw"][data-view]');if(view){state.rawView=view.dataset.view==='tiles'?'tiles':'list';renderDrawer();return;}const pager=e.target.closest('[data-table-page="raw"][data-page]');if(!pager)return;state.rawPage=Math.max(1,Number(pager.dataset.page)||1);renderDrawer();});


  // V6.47 : personnalisation des encarts (⚙ dans la barre latérale) : ordre et encarts masqués, par onglet,
  // mémorisés dans ce navigateur uniquement. Un encart = une carte ; une ligne de 2-3 cartes se déplace en bloc
  // et ses cartes se réordonnent à l'intérieur de la ligne.
  const LAYOUT_STORAGE_KEY='newosb.layout.v1', LAYOUT_EXCLUDED_PAGES=new Set(['requirements','presentation']);
  const LAYOUT_UNIT='.obs-card,.obs-kpi-summary-group,.obs-grid-kpi';
  let layoutPrefs=(()=>{try{return JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY)||'{}')||{};}catch{return {};}})();
  let layoutDrag=null;
  function saveLayoutPrefs(){try{localStorage.setItem(LAYOUT_STORAGE_KEY,JSON.stringify(layoutPrefs));}catch{}}
  function layoutPagePrefs(page){const p=layoutPrefs[page]||(layoutPrefs[page]={});p.order=p.order||[];p.hidden=p.hidden||[];p.inner=p.inner||{};return p;}
  function layoutSupported(page){return !LAYOUT_EXCLUDED_PAGES.has(page);}
  function layoutLabel(el){
    if(el.matches('.obs-kpi-summary-group,.obs-grid-kpi'))return 'Chiffres clés';
    const span=el.querySelector('.obs-card-head span, :scope > span'),h2=el.querySelector('h2');
    return String(span?.textContent||h2?.textContent||'Encart').trim().replace(/\s+/g,' ');
  }
  // Clé stable : catégorie de l'encart (ex. SURFACES), numérotée si elle revient sur la page ; une ligne = ses cartes.
  function layoutScan(){
    const counts=new Map(),key=el=>{const base=norm(layoutLabel(el))||'encart',n=(counts.get(base)||0)+1;counts.set(base,n);return n>1?`${base}#${n}`:base;};
    return [...pageEl.children].map(el=>{
      if(el.matches(LAYOUT_UNIT)){el.dataset.layoutKey=key(el);return {el,key:el.dataset.layoutKey,cards:null};}
      const cards=[...el.children].filter(c=>c.matches('.obs-card'));
      if(!cards.length)return null;
      cards.forEach(c=>c.dataset.layoutKey=key(c));
      el.dataset.layoutKey='ligne:'+cards.map(c=>c.dataset.layoutKey).sort().join('+');
      return {el,key:el.dataset.layoutKey,cards};
    }).filter(Boolean);
  }
  // Ordre enregistré ; un encart inconnu (nouvelle version, recherche active…) reste derrière son voisin d'origine.
  function layoutSorted(items,order){
    if(!order?.length)return items;
    const idx=new Map(order.map((k,i)=>[k,i])),known=items.filter(x=>idx.has(x.key)).sort((a,b)=>idx.get(a.key)-idx.get(b.key)),out=[...known];
    items.forEach((x,i)=>{if(idx.has(x.key))return;const prev=items.slice(0,i).reverse().find(y=>out.includes(y));out.splice(prev?out.indexOf(prev)+1:0,0,x);});
    return out;
  }
  function layoutReorder(elements,sorted){
    if(elements.every((el,i)=>el===sorted[i]))return;
    const slots=elements.map(el=>{const c=document.createComment('');el.before(c);return c;});
    sorted.forEach((el,i)=>slots[i].replaceWith(el));
  }
  function layoutTools(key,scope,vertical,hidden,label){
    const prev=vertical?'↑':'←',next=vertical?'↓':'→',where=scope==='page'?'':' dans la ligne';
    return `<div class="obs-layout-tools" data-layout-tools><span class="obs-layout-grip" aria-hidden="true">⠿</span><b title="${attr(label)}">${esc(label)}</b><button type="button" data-layout-move="-1" data-layout-key="${attr(key)}" data-layout-scope="${attr(scope)}" title="Monter${where}" aria-label="Déplacer ${attr(label)} avant${where}">${prev}</button><button type="button" data-layout-move="1" data-layout-key="${attr(key)}" data-layout-scope="${attr(scope)}" title="Descendre${where}" aria-label="Déplacer ${attr(label)} après${where}">${next}</button>${hidden===null?'':`<button type="button" data-layout-hide="${attr(key)}" aria-pressed="${hidden}" title="${hidden?'Afficher':'Masquer'} cet encart">${hidden?'Afficher':'Masquer'}</button>`}</div>`;
  }
  function applyLayout(){
    const page=state.page,editing=state.layoutEditing;
    pageEl.classList.toggle('is-layout-editing',!!editing);
    if(!layoutSupported(page)){if(editing)pageEl.insertAdjacentHTML('afterbegin','<div class="obs-layout-banner"><span><b>Personnalisation</b> non disponible sur cet onglet.</span><button type="button" class="btn btn-secondary" data-layout-done>Terminer</button></div>');return;}
    const items=layoutScan();if(!items.length)return;
    const p=layoutPrefs[page]||{},hidden=new Set(p.hidden||[]);
    layoutReorder(items.map(x=>x.el),layoutSorted(items,p.order).map(x=>x.el));
    items.forEach(x=>{
      if(x.cards){
        const cards=x.cards.map(c=>({el:c,key:c.dataset.layoutKey}));
        layoutReorder(x.cards,layoutSorted(cards,p.inner?.[x.key]).map(c=>c.el));
        const shown=x.cards.filter(c=>!hidden.has(c.dataset.layoutKey)).length;
        x.cards.forEach(c=>c.classList.toggle('is-layout-hidden',hidden.has(c.dataset.layoutKey)));
        x.el.classList.toggle('is-layout-hidden',!shown);
        x.el.style.gridTemplateColumns=!editing&&shown&&shown<x.cards.length?`repeat(${shown},minmax(0,1fr))`:'';
      }else x.el.classList.toggle('is-layout-hidden',hidden.has(x.key));
    });
    if(!editing)return;
    items.forEach(x=>{
      x.el.classList.add('obs-layout-unit');x.el.draggable=true;x.el.dataset.layoutScope='page';
      x.el.insertAdjacentHTML('afterbegin',layoutTools(x.key,'page',true,x.cards?null:hidden.has(x.key),x.cards?`Ligne de ${x.cards.length} encarts`:layoutLabel(x.el)));
      (x.cards||[]).forEach(c=>{const k=c.dataset.layoutKey;c.classList.add('obs-layout-unit');c.draggable=true;c.dataset.layoutScope=x.key;c.insertAdjacentHTML('afterbegin',layoutTools(k,x.key,false,hidden.has(k),layoutLabel(c)));});
    });
    const head=pageEl.querySelector(':scope > .obs-page-head'),banner=`<div class="obs-layout-banner" role="status"><span><b>Personnalisation de l’onglet</b> · glisse un encart ou utilise ↑ ↓ ← → ; « Masquer » le retire de l’onglet. Réglage mémorisé dans ce navigateur.</span><button type="button" class="btn btn-secondary" data-layout-reset>Réinitialiser cet onglet</button><button type="button" class="btn" data-layout-done>Terminer</button></div>`;
    if(head)head.insertAdjacentHTML('afterend',banner);else pageEl.insertAdjacentHTML('afterbegin',banner);
  }
  function layoutScopeKeys(scope){
    if(scope==='page')return [...pageEl.children].filter(el=>el.dataset.layoutScope==='page').map(el=>el.dataset.layoutKey);
    const row=[...pageEl.children].find(el=>el.dataset.layoutKey===scope);
    return row?[...row.children].filter(c=>c.dataset.layoutScope===scope).map(c=>c.dataset.layoutKey):[];
  }
  function layoutCommit(scope,keys){const p=layoutPagePrefs(state.page);if(scope==='page')p.order=keys;else p.inner[scope]=keys;saveLayoutPrefs();preserveUiScroll(()=>renderPage());}
  function layoutMove(key,scope,delta){const keys=layoutScopeKeys(scope),i=keys.indexOf(key),j=i+delta;if(i<0||j<0||j>=keys.length)return;[keys[i],keys[j]]=[keys[j],keys[i]];layoutCommit(scope,keys);}
  function layoutToggleHidden(key){const p=layoutPagePrefs(state.page),h=new Set(p.hidden);if(h.has(key))h.delete(key);else h.add(key);p.hidden=[...h];saveLayoutPrefs();preserveUiScroll(()=>renderPage());}
  function setLayoutEditing(on){state.layoutEditing=!!on;document.querySelector('[data-layout-edit]')?.classList.toggle('is-active',state.layoutEditing);document.querySelector('[data-layout-edit]')?.setAttribute('aria-pressed',String(state.layoutEditing));preserveUiScroll(()=>renderPage());}
  function handleLayoutClick(e){
    if(!state.layoutEditing)return false;
    const mv=e.target.closest('[data-layout-move]');if(mv){layoutMove(mv.dataset.layoutKey,mv.dataset.layoutScope,Number(mv.dataset.layoutMove));return true;}
    const hd=e.target.closest('[data-layout-hide]');if(hd){layoutToggleHidden(hd.dataset.layoutHide);return true;}
    if(e.target.closest('[data-layout-reset]')){delete layoutPrefs[state.page];saveLayoutPrefs();preserveUiScroll(()=>renderPage());return true;}
    if(e.target.closest('[data-layout-done]')){setLayoutEditing(false);return true;}
    return !!e.target.closest('.obs-layout-unit');
  }
  pageEl.addEventListener('dragstart',e=>{const u=state.layoutEditing&&e.target.closest?.('.obs-layout-unit');if(!u)return;layoutDrag={key:u.dataset.layoutKey,scope:u.dataset.layoutScope};u.classList.add('is-dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',layoutDrag.key);}catch{}e.stopPropagation();});
  function layoutDropTarget(e){if(!layoutDrag)return null;let t=e.target.closest?.('.obs-layout-unit');while(t&&t.dataset.layoutScope!==layoutDrag.scope)t=t.parentElement?.closest('.obs-layout-unit');return t&&t.dataset.layoutKey!==layoutDrag.key?t:null;}
  function layoutDropAfter(t,e){const r=t.getBoundingClientRect();return layoutDrag.scope==='page'?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2;}
  pageEl.addEventListener('dragover',e=>{const t=layoutDropTarget(e);pageEl.querySelectorAll('.is-drop-before,.is-drop-after').forEach(x=>x.classList.remove('is-drop-before','is-drop-after'));if(!t)return;e.preventDefault();t.classList.add(layoutDropAfter(t,e)?'is-drop-after':'is-drop-before');});
  pageEl.addEventListener('drop',e=>{const t=layoutDropTarget(e);if(!t)return;e.preventDefault();const keys=layoutScopeKeys(layoutDrag.scope).filter(k=>k!==layoutDrag.key);keys.splice(keys.indexOf(t.dataset.layoutKey)+(layoutDropAfter(t,e)?1:0),0,layoutDrag.key);const scope=layoutDrag.scope;layoutDrag=null;layoutCommit(scope,keys);});
  pageEl.addEventListener('dragend',()=>{layoutDrag=null;pageEl.querySelectorAll('.is-dragging,.is-drop-before,.is-drop-after').forEach(x=>x.classList.remove('is-dragging','is-drop-before','is-drop-after'));});
  document.querySelector('[data-layout-edit]')?.addEventListener('click',()=>setLayoutEditing(!state.layoutEditing));
  pageEl.addEventListener('click',e=>{
    if(handleLayoutClick(e))return;
    if(state.page==='requirements' && window.NEWOSB_REQUIREMENTS?.handleClick?.(e)) return;
    const audit=e.target.closest('[data-audit-card],.obs-kpi[data-audit-label],.obs-coverage-row[data-audit-label]'); if(audit){const card=audit.closest('.obs-card'),title=audit.dataset.auditLabel||card?.querySelector('h2')?.textContent||'Source et calcul';openAudit(title,audit.dataset.auditMetric||'',audit.matches('[data-audit-card]')?card:null);return;}
    const entityToggle=e.target.closest('[data-operations-entity-toggle]');if(entityToggle){state.operationsEntityView=entityToggle.checked?'groups':'operations';state.operationsPage=1;renderPage();return;}
    const groupCard=e.target.closest('[data-moa-group-card]');if(groupCard){openMoaGroupDrawer(groupCard.dataset.moaGroupCard);return;}const techOp=e.target.closest('[data-tech-op-code]');if(techOp){openTechnicalOperation(techOp.dataset.techOpCode);return;}
    const scatter=e.target.closest('[data-scatter-op]');if(scatter){openTechnicalOperation(scatter.dataset.scatterOp);return;}
    const te=e.target.closest('[data-tunnel-exit]');if(te){state.tunnelExitOpen=state.tunnelExitOpen===te.dataset.tunnelExit?'':te.dataset.tunnelExit;state.tunnelExitPage=1;renderPage();return;}
    const cv=e.target.closest('[data-cross-view]');if(cv){state.crossView=cv.dataset.crossView;renderPage();return;}
    const cp=e.target.closest('[data-cross-pair]');if(cp){const [x,y]=cp.dataset.crossPair.split('|');state.crossX=x;state.crossY=y;state.crossUserSet=true;state.crossShowOut=false;renderPage();return;}
    if(e.target.closest('[data-cross-outliers]')){state.crossShowOut=!state.crossShowOut;renderPage();return;}
    if(e.target.closest('[data-cross-export]')){const anon=!!privacy()?.enabled?.(),blob=new Blob(['\ufeff'+crossCsv(crossLastPoints,anon)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Observatoire_Prestaterre_croisement_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);return;}
    if(SHARE && e.target.closest('[data-share-popup]')){SHARE.start(true);return;}
    if(SHARE && e.target.closest('[data-open-generator],[data-open-source],[data-add-presentation]')) return;
    const addPres=e.target.closest('[data-add-presentation]'); if(addPres){ addCurrentCardToPresentation(addPres).catch(err=>{console.error(err);alert('Ajout à la présentation impossible : '+(err?.message||err));}); return; }
    if(e.target.closest('[data-pres-new-slide]')){createSlideFromSelection();return;}
    const presAddTo=e.target.closest('[data-pres-add-to-slide]'); if(presAddTo){addSelectionToSlide(presAddTo.dataset.presAddToSlide);return;}
    if(e.target.closest('[data-pres-capture-all]')){state.presentationCaptures.forEach(c=>state.presentationChecked.add(c.id));updateCaptureSelectionUi();return;}
    if(e.target.closest('[data-pres-capture-none]')){state.presentationChecked.clear();updateCaptureSelectionUi();return;}
    if(e.target.closest('[data-pres-captures-clear]')){clearPresentationCaptures();return;}
    const capDel=e.target.closest('[data-pres-capture-delete]'); if(capDel){deletePresentationCapture(capDel.dataset.presCaptureDelete);return;}
    const itemMove=e.target.closest('[data-pres-item-move][data-pres-item]'); if(itemMove){moveSlideItem(itemMove.dataset.presId,itemMove.dataset.presItem,itemMove.dataset.presItemMove==='up'?-1:1);return;}
    const itemRemove=e.target.closest('[data-pres-item-remove]'); if(itemRemove){removeSlideItem(itemRemove.dataset.presId,itemRemove.dataset.presItemRemove);return;}
    const presSelect=e.target.closest('[data-pres-select]'); if(presSelect){ state.presentationActiveId=presSelect.dataset.presSelect; savePresentationState(); renderPage(); return; }
    const presDelete=e.target.closest('[data-pres-delete]'); if(presDelete){ deletePresentationSlide(presDelete.dataset.presDelete); return; }
    const presDup=e.target.closest('[data-pres-duplicate]'); if(presDup){ duplicatePresentationSlide(presDup.dataset.presDuplicate); return; }
    const presMove=e.target.closest('[data-pres-move][data-pres-id]'); if(presMove){ movePresentationSlide(presMove.dataset.presId, presMove.dataset.presMove==='up' ? -1 : 1); return; }
    const presClear=e.target.closest('[data-pres-clear]'); if(presClear){ clearPresentationSlides(); return; }
    const presCover=e.target.closest('[data-pres-cover]'); if(presCover){ ensureCoverSlide(); return; }
    const presGoogle=e.target.closest('[data-pres-google-slides]'); if(presGoogle){ exportPresentationGoogleSlides(); return; }
    const presPptx=e.target.closest('[data-pres-export-pptx]'); if(presPptx){ exportPresentationPptx().catch(err=>{console.error(err);alert('Export PPTX impossible : '+(err?.message||err));}); return; }
    const presExport=e.target.closest('[data-pres-export][data-pres-id]'); if(presExport){ exportPresentationSlide(presExport.dataset.presId, presExport.dataset.presExport||'png'); return; }
    const presExportAll=e.target.closest('[data-pres-export-all]'); if(presExportAll){ exportAllPresentationSlides(presExportAll.dataset.presExportAll||'png'); return; }
    const presFull=e.target.closest('[data-pres-fullscreen]'); if(presFull){ pageEl.querySelector('[data-pres-stage-fit]')?.requestFullscreen?.(); return; }
    const pageLink=e.target.closest('[data-page-link]'); if(pageLink){changePage(pageLink.dataset.pageLink);return;}
    const layer=e.target.closest('[data-map-layer]'); if(layer){const key=layer.dataset.mapLayer;if(Object.prototype.hasOwnProperty.call(state.mapLayers,key)){state.mapLayers[key]=!state.mapLayers[key];renderPage();}return;}
    const flow=e.target.closest('[data-flow-focus][data-flow-before]'); if(flow){const key=flow.dataset.flowFocus,val=decodeURIComponent(flow.dataset.flowBefore||'');if(state.flowFocus[key]!==undefined){state.flowFocus[key]=norm(state.flowFocus[key])===norm(val)?'':val;renderPage();}return;}
    const q=e.target.closest('[data-quick-filter]'); if(q){quickFilter(q.dataset.quickFilter,q.dataset.quickValue);return;}
    const fullscreen=e.target.closest('[data-map-fullscreen]'); if(fullscreen){const card=fullscreen.closest('.obs-map-card')||document.querySelector('.obs-map-card');if(card){if(document.fullscreenElement)document.exitFullscreen?.();else card.requestFullscreen?.();}return;}
    const yb=e.target.closest('[data-overview-year-basis]');if(yb){preserveUiScroll(()=>{state.overviewYearBasis=yb.dataset.overviewYearBasis||'auto';renderPage();});pageEl.querySelector(`[data-overview-year-basis="${state.overviewYearBasis}"]`)?.focus({preventScroll:true});return;}
    if(e.target.closest('[data-overview-total-toggle]')){preserveUiScroll(()=>{state.overviewShowTotal=!state.overviewShowTotal;renderPage();});return;}
    const solutionView=e.target.closest('[data-solution-view][data-view]'); if(solutionView){preserveUiScroll(()=>{const key=solutionView.dataset.solutionView;state.solutionViews[key]=solutionView.dataset.view==='pie'?'pie':'bar';renderPage();});return;}
    const energyCepView=e.target.closest('[data-energy-cep-view][data-view]');if(energyCepView){preserveUiScroll(()=>{const key=energyCepView.dataset.energyCepView;if(!state.energyCepViews)state.energyCepViews={};state.energyCepViews[key]=energyCepView.dataset.view==='bar'?'bar':'pie';renderPage();});return;}
    const copyReport=e.target.closest?.('[data-copy-progress-report]');if(copyReport){const text=progressReportText(),st=copyReport.parentElement?.querySelector('[data-copy-progress-report-status]');const done=ok=>{if(st)st.textContent=ok?'Copié : colle-le dans la conversation.':'Copie impossible : sélectionne le texte ci-dessous.';if(!ok&&st){let ta=pageEl.querySelector('[data-progress-report-text]');if(!ta){ta=document.createElement('textarea');ta.setAttribute('data-progress-report-text','');ta.style.cssText='width:100%;height:180px;margin-top:8px;font:11px monospace';copyReport.parentElement.appendChild(ta);}ta.value=text;ta.select();}};try{navigator.clipboard.writeText(text).then(()=>done(true),()=>done(false));}catch{done(false);}return;}
    const matrixBulk=e.target.closest?.('[data-matrix-checkall],[data-matrix-uncheckall]');if(matrixBulk){const on=matrixBulk.hasAttribute('data-matrix-checkall'),kind=matrixBulk.dataset.matrixCheckall||matrixBulk.dataset.matrixUncheckall,key=kind==='mention'?'performanceMatrixMentions':'performanceMatrixPerformances';const vals=matrixSelectionValues(kind).slice();
      pageEl.querySelectorAll(`[data-matrix-check-list="${kind}"] [data-matrix-option]:not([hidden]) input[data-performance-matrix-check]`).forEach(inp=>{const i=vals.findIndex(v=>norm(v)===norm(inp.value));if(on&&i<0)vals.push(inp.value);if(!on&&i>=0)vals.splice(i,1);});
      state[key]=vals;state.performanceMatrixPage=1;renderPage();return;}
    const matrixClear=e.target.closest?.('[data-matrix-clear]');if(matrixClear){const kind=matrixClear.dataset.matrixClear,key=kind==='mention'?'performanceMatrixMentions':'performanceMatrixPerformances';state[key]=[];state.performanceMatrixPage=1;renderPage();return;}
        const tableView=e.target.closest('[data-table-view][data-view]'); if(tableView){const map={territory:'territoryTableView',moa:'moaTableView','status-year':'statusYearView',mention:'mentionTableView',performance:'performanceTableView','performance-matrix':'performanceMatrixView',operations:'operationsTableView'},key=map[tableView.dataset.tableView];if(key){state[key]=tableView.dataset.view;renderPage();}return;}
    const backRegion=e.target.closest('[data-map-back-region]'); if(backRegion){closeMapPopover();state.crossFilters=state.crossFilters.filter(f=>f.key!=='department');state.mapFocusRegion=state.mapFocusRegion||regionName(state.mapFocusDepartment);state.mapFocusDepartment='';state.mapFocusPending=true;state.mapOperationGrouping='department';renderPage();return;}
    const pastille=e.target.closest('[data-map-pastille]'); if(pastille){openMapPastille(pastille);return;}
    const resetRegion=e.target.closest('[data-map-reset-region]'); if(resetRegion){state.crossFilters=state.crossFilters.filter(f=>f.key!=='region'&&f.key!=='department');resetTerritoryMapFocus();state.mapOperationGrouping='region';state.territorySummaryPage=1;state.territoryPage=1;renderPage();return;}
    const pager=e.target.closest('[data-table-page][data-page]'); if(pager){const kind=pager.dataset.tablePage,page=Math.max(1,Number(pager.dataset.page)||1);if(kind==='moa')state.moaPage=page;else if(kind==='tunnel-exit')state.tunnelExitPage=page;else if(kind==='cross')state.crossTablePage=page;else if(kind==='mention')state.mentionPage=page;else if(kind==='performance')state.performancePage=page;else if(kind==='territory')state.territoryPage=page;else if(kind==='territory-summary')state.territorySummaryPage=page;else if(kind==='operations')state.operationsPage=page;else if(kind==='overview-mention')state.overviewMentionPage=page;else if(kind==='overview-performance')state.overviewPerformancePage=page;else if(kind==='performance-matrix')state.performanceMatrixPage=page;else if(kind==='status-year-list')state.statusYearPage=page;else if(kind==='quality-issues')state.qualityIssuePage=page;else if(kind==='dictionary')state.dictionaryPage=page;renderPage();return;}
    const unitBtn=e.target.closest('[data-territory-unit]');if(unitBtn){state.territoryUnit=unitBtn.dataset.territoryUnit==='city'?'city':'department';state.territoryPage=1;renderPage();return;}
    const viewToggle=e.target.closest('[data-overview-view][data-view]'); if(viewToggle){const kind=viewToggle.dataset.overviewView,view=viewToggle.dataset.view;if(kind==='mention'){state.overviewMentionView=view;state.overviewMentionPage=1;}else if(kind==='performance'){state.overviewPerformanceView=view;state.overviewPerformancePage=1;}renderPage();return;}
    if(state.page==='overview'&&e.target.closest?.('#obsOverviewMap,.obs-ovmap-wrap,[data-ovmap-missing],[data-ovmap-pdf]')&&ovHandleClick(e))return;
    const cross=e.target.closest('[data-cross-key][data-cross-value]'); if(cross){const decodedValue=cross.dataset.crossEncoded==='1'?decodeURIComponent(cross.dataset.crossValue):cross.dataset.crossValue, decodedLabel=cross.dataset.crossEncoded==='1'?decodeURIComponent(cross.dataset.crossLabel||''):cross.dataset.crossLabel;const fixed=crossKeyValueFix(cross.dataset.crossKey,decodedValue,decodedLabel);if(fixed.value){if(state.page==='territories'&&fixed.key==='department'){closeMapPopover();if(state.mapFocusDepartment===fixed.value){state.mapFocusDepartment='';state.mapFocusPending=true;if(!activeCross('department',fixed.value)){renderPage();return;}}else{state.mapFocusDepartment=fixed.value;state.mapFocusRegion=state.mapFocusRegion||regionName(fixed.value);state.mapFocusPending=true;state.territorySummaryPage=1;state.territoryPage=1;if(activeCross('department',fixed.value)){renderPage();return;}}}if(state.page==='territories'&&fixed.key==='region'){closeMapPopover();if(activeCross('region',fixed.value)){resetTerritoryMapFocus();state.mapOperationGrouping='region';}else{focusTerritoryRegion(fixed.value);state.mapFocusDepartment='';state.mapOperationGrouping='department';state.mapLayers.departments=true;state.mapLayers.regions=true;state.territorySummaryPage=1;state.territoryPage=1;}}setCrossFilter(fixed.key,fixed.value,fixed.label);}return;}
    const remove=e.target.closest('[data-remove-cross]'); if(remove){const i=Number(remove.dataset.removeCross);if(Number.isInteger(i)&&state.crossFilters[i]){if(state.crossFilters[i].key==='region'){resetTerritoryMapFocus();state.mapOperationGrouping='region';}if(state.crossFilters[i].key==='department'&&state.mapFocusDepartment){state.mapFocusDepartment='';state.mapFocusPending=true;}state.crossFilters.splice(i,1);renderPage();}return;}
    if(e.target.closest('[data-clear-cross]')){state.crossFilters=[];resetTerritoryMapFocus();state.mapOperationGrouping='region';renderPage();return;}
    if(e.target.closest('[data-drilldown-current]')){changePage('operations');return;}
    const tag=e.target.closest('[data-tag-kind][data-tag-name]'); if(tag){const ops=filteredOperations().filter(o=>operationHasTag(o,tag.dataset.tagKind,tag.dataset.tagName));engine.openExplorer(tag.dataset.tagName,ops,`${ops.length} opération${ops.length>1?'s':''}`);return;}
    const tagChip=e.target.closest('[data-tag-filter][data-tag-value]'); if(tagChip){const kind=tagChip.dataset.tagFilter,val=tagChip.dataset.tagValue;const ops=filteredOperations().filter(o=>operationHasTag(o,kind,val));engine.openExplorer(val,ops,`${ops.length} opération${ops.length>1?'s':''}`);return;}
    const kt=e.target.closest('[data-kw-toggle]'); if(kt){const c=kt.dataset.kwToggle;if(state.searchExcluded.has(c))state.searchExcluded.delete(c);else state.searchExcluded.add(c);preserveUiScroll(()=>renderPage());return;}
    if(e.target.closest('[data-kw-collapse]')){state.kwCollapsed=!state.kwCollapsed;try{localStorage.setItem('newosb.kwCollapsed',state.kwCollapsed?'1':'0');}catch{}preserveUiScroll(()=>renderPage());return;}
    if(e.target.closest('[data-label-groups-toggle]')){state.labelGroupsOpen=!state.labelGroupsOpen;preserveUiScroll(()=>renderPage());return;}
    const lgc=e.target.closest('[data-label-group-create]');if(lgc){createLabelGroup(lgc.closest('[data-label-group-panel]'));return;}
    const lgd=e.target.closest('[data-label-group-delete]');if(lgd){labelUserGroups.splice(Number(lgd.dataset.labelGroupDelete),1);saveLabelUserGroups();preserveUiScroll(()=>renderPage());return;}
    const ls=e.target.closest('[data-label-status]');if(ls){state.labelStatusView=ls.dataset.labelStatus;preserveUiScroll(()=>renderPage());return;}
    if(e.target.closest('[data-kw-reset]')){state.searchExcluded.clear();preserveUiScroll(()=>renderPage());return;}
    const op=e.target.closest('[data-op-code]'); if(op){openOperation(op.dataset.opCode);return;}
    if(e.target.closest('[data-open-generator]')){const scope=generatorLaunchScope();engine.openGenerator(scope,()=>generatorHandoffData(scope),()=>generatorOtherRows(scope));return;}
    if(e.target.closest('[data-open-source]')){engine.showDataSource();return;}
    if(e.target.closest('[data-export-current]')){exportCurrentCsv();return;}
  });

  pageEl.addEventListener('change',e=>{const pd=e.target.closest?.('[data-ovmap-pdf-detail]');if(pd){state.ovPdfDetail=pd.value;return;}const cm=e.target.closest?.('[data-cross-metric]');if(cm){if(cm.dataset.crossMetric==='x')state.crossX=cm.value;else state.crossY=cm.value;state.crossUserSet=true;state.crossShowOut=false;state.crossTablePage=1;renderPage();return;}const cc=e.target.closest?.('[data-cross-color]');if(cc){state.crossColor=cc.value;renderPage();return;}const cl=e.target.closest?.('[data-cross-log]');if(cl){state.crossLog=cl.checked;renderPage();return;}
    const performanceCheck=e.target.closest?.('[data-performance-matrix-check]');if(performanceCheck){const kind=performanceCheck.dataset.performanceMatrixCheck,key=kind==='mention'?'performanceMatrixMentions':'performanceMatrixPerformances',vals=matrixSelectionValues(kind).slice(),value=performanceCheck.value,idx=vals.findIndex(v=>norm(v)===norm(value));if(performanceCheck.checked&&idx<0)vals.push(value);if(!performanceCheck.checked&&idx>=0)vals.splice(idx,1);state[key]=vals;state.performanceMatrixPage=1;renderPage();return;}
    const lmd=e.target.closest?.('[data-label-merge-derog]');if(lmd){state.labelMergeDerogation=lmd.checked;try{localStorage.setItem(LABEL_MERGE_KEY,lmd.checked?'1':'0');}catch{}preserveUiScroll(()=>renderPage());return;}
    const tunnelExcluded=e.target.closest?.('[data-tunnel-excluded-toggle]');if(tunnelExcluded){state.tunnelShowExcluded=Boolean(tunnelExcluded.checked);renderPage();return;}
    const statusYearExcluded=e.target.closest?.('[data-status-year-excluded-toggle]');if(statusYearExcluded){state.statusYearShowExcluded=Boolean(statusYearExcluded.checked);state.statusYearPage=1;renderPage();return;}
    if(state.page==='requirements' && window.NEWOSB_REQUIREMENTS?.handleChange?.(e)) return;
    const mapGroup=e.target.closest?.('[data-map-grouping-toggle]'); if(mapGroup){state.mapOperationGrouping=state.mapFocusRegion?'department':(mapGroup.checked?'region':'department');state.territorySummaryPage=1;renderPage();return;}
    const capCheck=e.target.closest?.('[data-pres-capture-check]'); if(capCheck){const id=capCheck.dataset.presCaptureCheck;if(capCheck.checked)state.presentationChecked.add(id);else state.presentationChecked.delete(id);updateCaptureSelectionUi();return;}
    const presField=e.target.closest?.('[data-pres-field][data-pres-id]'); if(presField){ updatePresentationField(presField.dataset.presId, presField.dataset.presField, presField.type==='checkbox'?presField.checked:presField.value); renderPage(); return; }
    const metric=e.target.closest?.('[data-solution-metric]'); if(metric){state.solutionMetric=metric.value||'ubat';const top=pageEl.scrollTop;renderPage();requestAnimationFrame(()=>{pageEl.scrollTop=top;});return;}
  });
  pageEl.addEventListener('keyup',e=>{if(state.page==='requirements' && window.NEWOSB_REQUIREMENTS?.handleKeyup?.(e)) return;});
  pageEl.addEventListener('pointerdown',e=>{const input=e.target.closest?.('[data-req-filter-search]');if(input)e.stopPropagation();});
  let presDrag=null;
  pageEl.addEventListener('dragstart',e=>{const d=e.target.closest?.('[data-pres-drag-item]');if(!d)return;presDrag={slide:d.dataset.presId,cap:d.dataset.presDragItem};try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',presDrag.cap);}catch{}d.closest('.obs-pres-item,li')?.classList.add('is-dragging');});
  pageEl.addEventListener('dragover',e=>{const t=e.target.closest?.('[data-pres-drop-item]');if(!presDrag||!t||t.dataset.presId!==presDrag.slide)return;e.preventDefault();try{e.dataTransfer.dropEffect='move';}catch{}pageEl.querySelectorAll('.is-drop-target').forEach(x=>{if(x!==t)x.classList.remove('is-drop-target');});if(t.dataset.presDropItem!==presDrag.cap)t.classList.add('is-drop-target');});
  pageEl.addEventListener('dragleave',e=>{const t=e.target.closest?.('[data-pres-drop-item]');if(t&&!t.contains(e.relatedTarget))t.classList.remove('is-drop-target');});
  pageEl.addEventListener('drop',e=>{const t=e.target.closest?.('[data-pres-drop-item]');if(!presDrag||!t)return;e.preventDefault();const d=presDrag;presDrag=null;placeSlideItem(d.slide,d.cap,t.dataset.presDropItem);});
  pageEl.addEventListener('dragend',()=>{presDrag=null;pageEl.querySelectorAll('.is-dragging,.is-drop-target').forEach(x=>x.classList.remove('is-dragging','is-drop-target'));});
  pageEl.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;if(e.target.matches?.('tr[data-cross-key],tr[data-scatter-op]')){e.preventDefault();e.target.click();return;}const p=e.target.closest?.('[data-map-pastille]');if(p){e.preventDefault();openMapPastille(p);}});

  pageEl.addEventListener('input',e=>{if(state.page==='requirements' && window.NEWOSB_REQUIREMENTS?.handleInput?.(e)) return;const presField=e.target.closest?.('[data-pres-field][data-pres-id]'); if(presField&&presField.type==='checkbox')return; if(presField){ updatePresentationField(presField.dataset.presId, presField.dataset.presField, presField.value); const slide=currentPresentationSlide();
      // V6.61 — curseurs de taille : la slide suit pendant le glissement (pas seulement au relâchement).
      if(slide&&slide.id===presField.dataset.presId&&presField.type==='range'){ const st=document.getElementById('obsPresentationStage'), lab=presField.parentElement?.querySelector('span'); if(lab) lab.textContent=`${fmt(Number(presField.value)||0)} ${presField.dataset.presField==='bodyScale'?'%':'px'}`;
        if(st){ if(slide.type==='cover'){ st.style.setProperty('--pres-title-size',`${Number(slide.titleSize)||64}px`); st.style.setProperty('--pres-subtitle-size',`${Number(slide.subtitleSize)||28}px`); st.style.setProperty('--pres-date-size',`${Number(slide.dateSize)||26}px`); }
          else if(presField.dataset.presField!=='bodyScale'){ presStageVars(slide).split(';').filter(Boolean).forEach(d=>{const i=d.indexOf(':');st.style.setProperty(d.slice(0,i),d.slice(i+1));});
            if(presField.dataset.presField==='legendSize'){ st.querySelectorAll('.obs-pres-items').forEach(a=>a.style.setProperty('--pres-cap-text',String(presCapText(slide)))); fitPresentationItems(st); } } } return; } if(slide && slide.id===presField.dataset.presId){ const live=document.querySelector(`[data-pres-editable="${presField.dataset.presField}"][data-pres-id="${presField.dataset.presId}"]`); if(live) live.textContent=presField.value; } return; } const capTitle=e.target.closest?.('[data-pres-capture-title]'); if(capTitle){const c=presentationCapture(capTitle.dataset.presCaptureTitle);if(c){c.title=(capTitle.textContent||'').trim()||c.title;savePresentationState();}return;} const editable=e.target.closest?.('[data-pres-editable][data-pres-id]'); if(editable){ updatePresentationField(editable.dataset.presId, editable.dataset.presEditable, editable.textContent||''); return; } const matrixSearch=e.target.closest?.('[data-matrix-search]');if(matrixSearch){const kind=matrixSearch.dataset.matrixSearch,tokens=matrixSearchTokens(matrixSearch.value||'');if(!state.matrixSearch)state.matrixSearch={mention:'',performance:''};state.matrixSearch[kind]=matrixSearch.value||'';let shown=0;const list=pageEl.querySelector(`[data-matrix-check-list="${kind}"]`);list?.querySelectorAll('[data-matrix-option]').forEach(el=>{const ok=matrixNormMatches(String(el.dataset.matrixOption||''),tokens);el.hidden=!ok;if(ok)shown++;});if(list)list.scrollTop=0;const empty=pageEl.querySelector(`[data-matrix-empty="${kind}"]`);if(empty)empty.hidden=shown>0;const bulk=pageEl.querySelector(`[data-matrix-bulk="${kind}"]`);if(bulk){bulk.hidden=!tokens.length||!shown;const n=bulk.querySelector('[data-matrix-checkall]');if(n)n.textContent=`Cocher les ${fmt(shown)} résultat${shown>1?'s':''}`;}return;} const search=e.target.closest?.('[data-table-search]');if(search){const kind=search.dataset.tableSearch,value=search.value||'';if(kind==='mention'){state.mentionSearch=value;state.mentionPage=1;}else if(kind==='performance'){state.performanceSearch=value;state.performancePage=1;}else if(kind==='dictionary'){state.dictionarySearch=value;state.dictionaryPage=1;}const snap=captureUiScroll();renderPage();restoreUiScroll(snap);requestAnimationFrame(()=>{const el=pageEl.querySelector(`[data-table-search="${kind}"]`);if(el){el.focus();try{el.setSelectionRange(value.length,value.length);}catch{}}});}});

  document.addEventListener('fullscreenchange',()=>{if(state.page==='presentation')requestAnimationFrame(fitPresentationPreview);const btn=document.querySelector('[data-map-fullscreen]');if(btn)btn.textContent=document.fullscreenElement?'⛶ Quitter le plein écran':'⛶ Plein écran';});
  window.addEventListener('newosb:requirementschange',e=>{if(projectWindowEl?.classList.contains('is-open')&&state.activeProject){projectUxRefresh();if(state.page!=='requirements')return;}if(state.page!=='requirements')return;const d=e?.detail?.scroll;const snapshot=d?{pageTop:Number(d.top)||0,pageLeft:Number(d.left)||0,winX:Number(d.winX)||0,winY:Number(d.winY)||0}:captureUiScroll();renderPage();restoreUiScroll(snapshot);});
  window.addEventListener('newosb:datachange',()=>{updateSourceStatus();renderFilters();renderPage();});
  window.addEventListener('newosb:privacychange',()=>{state.filters.moa=[];state.autoMoaFromGroup=[];state.crossFilters=state.crossFilters.filter(f=>f.key!=='moa');state.activeOperation=null;closeDrawer();closeProjectWindow();if(searchEl){searchEl.value='';searchEl.placeholder=privacy()?.enabled?.()?'Rechercher un projet anonymisé, un référentiel…':'Rechercher un projet, un MOA…';}state.search='';state.searchExcluded.clear();renderFilters();renderPage();});
  window.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(state.layoutEditing&&!projectWindowEl?.classList.contains('is-open')&&!mapPopEl){setLayoutEditing(false);return;}if(mapPopEl){closeMapPopover();return;}if(projectWindowEl?.classList.contains('is-open')){closeProjectWindow();return;}if(drawer.classList.contains('is-open'))closeDrawer();});

  // V6.15 : périmètre affiché, pour la création d'un lien de partage (newosb-share.js).
  const SHARE_FILTER_LABELS=[['year','Année certification'],['createdYear','Année de création'],['referential','Référentiel'],['programType','Type de programme'],['moaGroup','Groupe MOA'],['status','Avancement'],['moa','Maître d’ouvrage'],['region','Région'],['department','Département'],['profile','Profil'],['socialZone','Zonage']];
  function shareScope(){
    const ops=[...filteredOperations(),...filteredExcludedOperations()];
    return {
      displayCodes:ops.map(o=>String(o.code||'').trim()),
      parts:SHARE_FILTER_LABELS.map(([key,label])=>({key,label,values:globalFilterValues(key).map(v=>key==='status'?(STATUS_LABELS[v]||v):(key==='department'?`${v} ${departmentName(v)}`:String(v)))})),
      cross:state.crossFilters.map(f=>({key:f.key,label:f.label||String(f.value||'')})),
      search:String(state.search||''),
      removed:String(state.search||'').trim()?keywordScope()?.removed||0:0,
      page:state.page,
      privacy:!!privacy()?.enabled?.()
    };
  }
  window.NEWOSB_APP={shareScope,keywordScope,visibleCodes:()=>new Set(filteredOperations().map(o=>String(o.code))),clearSearch:()=>{state.search='';state.searchExcluded.clear();if(searchEl)searchEl.value='';renderPage();},currentPage:()=>state.page};
  if(SHARE){
    window.addEventListener('newosb:sharestate',()=>{
      if(shareReady()){
        document.querySelectorAll('#obsNav [data-page]').forEach(b=>{b.hidden=!SHARE.allowedPage(b.dataset.page);});
        state.page=SHARE.allowedPage(state.page)&&state.page!=='overview'?state.page:SHARE.landingPage();
        document.querySelectorAll('#obsNav [data-page]').forEach(b=>b.classList.toggle('is-active',b.dataset.page===state.page));
        const fw=document.querySelector('.obs-filterbar-wrap'); if(fw)fw.hidden=false;
        const ts=searchEl?.closest('.obs-search'); if(ts)ts.hidden=false;
        updateSourceStatus();renderFilters();
      }
      renderPage();
    });
    document.querySelectorAll('#obsNav [data-page]').forEach(b=>{b.hidden=true;});
    setTimeout(()=>SHARE.start(false),0);
  }

  if(searchEl) searchEl.placeholder=privacy()?.enabled?.()?'Rechercher un projet anonymisé, un référentiel…':'Rechercher un projet, un MOA…';
  loadPresentationState();
  loadSidebarState();
  setupFilterPanel();
  window.NEWOSB_PRIVACY?.bindControls?.();
  updateSourceStatus(); renderFilters(); renderPage();
  setTimeout(()=>{updateSourceStatus();renderFilters();renderPage();},400);
})();
