/**
 * OBSERVATOIRE PRESTATERRE V6.14 — SOURCE EXIGENCES (onglet RAPPORT) — version API 06.14
 *
 * À coller dans Extensions > Apps Script du Google Sheet contenant l'onglet RAPPORT
 * (projet Apps Script DISTINCT de celui d'OPERATIONS : ses propriétés et sa clé sont propres).
 *
 * Sécurité (Paramètres du projet > Propriétés du script) :
 * - NEWOSB_ALLOWED_ORIGINS : adresse(s) du site autorisées à dialoguer avec le pont (OBLIGATOIRE),
 *   ex. https://prestaterre.github.io — plusieurs valeurs séparées par des virgules ;
 * - NEWOSB_ACCESS_KEY : clé d'accès (OBLIGATOIRE, 16 caractères minimum). Sans clé valide, aucune
 *   ligne, aucun en-tête, aucun volume et aucune métadonnée de RAPPORT n'est transmis.
 *   Changer la valeur révoque immédiatement l'ancienne clé pour les nouvelles requêtes.
 * Lancer configurerSecuriteExigences() pour vérifier ; genererCleAccesExigences() crée une clé si aucune n'existe.
 *
 * Transport : uniquement le pont HtmlService (popup ou iframe) + google.script.run.
 * Plus de lecture directe en GET, JSON ou JSONP (V6.14). Un ping public minimal reste disponible.
 *
* V06.19 : publication depuis TotalRecoll (modes publishbegin / publishchunk / publishcommit, même clé d'accès) :
 *   l'export Salesforce des exigences remplace l'onglet RAPPORT ; l'ancien contenu est d'abord copié dans l'onglet
 *   masqué RAPPORT_SAUVEGARDE (remplacé à chaque publication). Une publication interrompue ne touche jamais RAPPORT.
 *
 * Principes conservés : l'ordre des colonnes n'a aucune importance ; les colonnes sont reconnues
 * par leur intitulé et des alias ; aucune colonne optionnelle ne bloque l'export.
 */

const NEWOSB_EXIGENCES_CONFIG = {
  SHEET_NAME: 'RAPPORT',
  HEADER_ROW: 1,
  FIRST_DATA_ROW: 2,
  VERSION: '06.19',
  SERVICE: 'NEWOSB EXIGENCES',
  CHUNK_SIZE: 1500,
  MAX_CHUNK_SIZE: 3000,
  MIN_KEY_LENGTH: 16,
  ALLOWED_ORIGINS_PROPERTY: 'NEWOSB_ALLOWED_ORIGINS',
  ACCESS_KEY_PROPERTY: 'NEWOSB_ACCESS_KEY'
};


// -----------------------------------------------------------------------------
// Point d'entrée web : aucune donnée de RAPPORT hors du pont authentifié.
// -----------------------------------------------------------------------------
function doGet(e) {
  const params = (e && e.parameter) || {};
  if (String(params.bridge || '') === '1') return newosbExigencesBridgeHtml_(params);
  const mode = String(params.mode || '').toLowerCase();
  if (mode === 'ping') {
    return newosbExigencesJson_({ ok: true, service: NEWOSB_EXIGENCES_CONFIG.SERVICE, version: NEWOSB_EXIGENCES_CONFIG.VERSION, protected: true });
  }
  return newosbExigencesJson_({
    ok: false,
    service: NEWOSB_EXIGENCES_CONFIG.SERVICE,
    version: NEWOSB_EXIGENCES_CONFIG.VERSION,
    protected: true,
    error: "Lecture directe désactivée : les données RAPPORT ne sont transmises qu'à l'Observatoire, par le pont sécurisé et avec la clé d'accès."
  });
}

/**
 * Appelée par google.script.run depuis la page du pont. La clé est vérifiée ici, côté serveur,
 * avant toute lecture du classeur (données, en-têtes, volumes, correspondances de colonnes).
 */
function newosbExigencesBridgeRequest(params) {
  const service = NEWOSB_EXIGENCES_CONFIG.SERVICE, version = NEWOSB_EXIGENCES_CONFIG.VERSION;
  try {
    const input = params || {};
    const access = newosbExigencesCheckAccess_(input);
    if (!access.ok) return { ok: false, authError: true, service: service, version: version, error: access.error };
    const mode = String(input.mode || '').toLowerCase();
    if (mode === 'ping') return { ok: true, service: service, version: version, generatedAt: new Date().toISOString() };
    if (mode === 'publishbegin' || mode === 'publishchunk' || mode === 'publishcommit') return newosbExigencesPublish_(mode, input);
    if (mode === 'meta') {
      const ctx = newosbExigencesContext_();
      return {
        ok: true, service: service, version: version, generatedAt: new Date().toISOString(),
        sheet: NEWOSB_EXIGENCES_CONFIG.SHEET_NAME, rowCount: ctx.rowCount, chunkSize: NEWOSB_EXIGENCES_CONFIG.CHUNK_SIZE,
        headers: ctx.headers, mapping: ctx.mapping, warnings: ctx.warnings
      };
    }
    if (mode === 'chunk') {
      const ctx = newosbExigencesContext_();
      const offset = Math.max(0, Math.min(ctx.rowCount, Math.floor(Number(input.offset) || 0)));
      const limit = Math.max(1, Math.min(NEWOSB_EXIGENCES_CONFIG.MAX_CHUNK_SIZE, Math.floor(Number(input.limit) || NEWOSB_EXIGENCES_CONFIG.CHUNK_SIZE)));
      const rows = newosbExigencesRows_(ctx, offset, limit);
      return { ok: true, service: service, version: version, offset: offset, count: rows.length, physicalCount: Math.min(limit, Math.max(0, ctx.rowCount - offset)), done: offset + limit >= ctx.rowCount, rows: rows };
    }
    return { ok: false, service: service, version: version, error: 'Mode inconnu.' };
  } catch (error) {
    return { ok: false, service: service, version: version, error: String(error && error.message ? error.message : error) };
  }
}

// -----------------------------------------------------------------------------
// V06.19 - Publication TotalRecoll -> onglet RAPPORT (même principe que le script OPERATIONS V6.66)
// -----------------------------------------------------------------------------
const NEWOSB_EXIG_PUBLISH = { STAGING: 'RAPPORT_PUBLICATION', BACKUP: 'RAPPORT_SAUVEGARDE', STATE: 'NEWOSB_EXIG_PUBLISH_STATE', MAX_COLUMNS: 400, MAX_ROWS: 200000, MAX_CHUNK: 1000, BLOCK: 2000 };

function newosbExigencesPublishCell_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return isFinite(v) ? v : '';
  if (typeof v === 'boolean') return v ? 'Oui' : 'Non';
  const s = String(v).slice(0, 50000);
  // Une valeur commençant par = + - @ serait lue comme une formule : elle est gardée comme texte (sauf nombre négatif).
  return /^[=+@]/.test(s) || (/^-/.test(s) && !/^-\d/.test(s)) ? "'" + s : s;
}
function newosbExigencesPublishSize_(sheet, rows, cols) {
  if (sheet.getMaxRows() < rows) sheet.insertRowsAfter(sheet.getMaxRows(), rows - sheet.getMaxRows());
  if (sheet.getMaxColumns() < cols) sheet.insertColumnsAfter(sheet.getMaxColumns(), cols - sheet.getMaxColumns());
}
function newosbExigencesPublishCopy_(from, to, rows, cols) {
  newosbExigencesPublishSize_(to, rows, cols);
  for (let r = 1; r <= rows; r += NEWOSB_EXIG_PUBLISH.BLOCK) {
    const n = Math.min(NEWOSB_EXIG_PUBLISH.BLOCK, rows - r + 1);
    const values = from.getRange(r, 1, n, cols).getValues().map(function(row) { return row.map(newosbExigencesPublishCell_); });
    to.getRange(r, 1, n, cols).setNumberFormat('@').setValues(values);
  }
}
function newosbExigencesPublish_(mode, params) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Publication déjà en cours : réessaie dans un instant.');
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
    const loadState = function() { try { return JSON.parse(props.getProperty(NEWOSB_EXIG_PUBLISH.STATE) || 'null'); } catch (e) { return null; } };
    if (mode === 'publishbegin') {
      const headers = Array.isArray(params.headers) ? params.headers.map(function(h) { return String(h == null ? '' : h).trim(); }) : [];
      const total = Number(params.total);
      if (!headers.length || headers.length > NEWOSB_EXIG_PUBLISH.MAX_COLUMNS) throw new Error('En-têtes invalides (1 à ' + NEWOSB_EXIG_PUBLISH.MAX_COLUMNS + ' colonnes).');
      // Mêmes règles de lecture que l'Observatoire : il faut au moins une colonne qui identifie l'exigence.
      const cols = newosbExigencesResolveCols_(headers, newosbExigencesHeaderIndex_(headers)).cols;
      if (![cols.associatedRequirementName, cols.associatedRequirementReferenceTitle, cols.title, cols.name, cols.description, cols.requirementReference, cols.requirementCode, cols.requirementNumber].some(function(i) { return i >= 0; }))
        throw new Error('Aucune colonne d’exigence reconnue (Exigence associée: Nom, Intitulé, Code d’exigence…) : publication refusée.');
      if (!(total >= 1 && total <= NEWOSB_EXIG_PUBLISH.MAX_ROWS && Math.floor(total) === total)) throw new Error('Nombre de lignes invalide.');
      let staging = ss.getSheetByName(NEWOSB_EXIG_PUBLISH.STAGING);
      if (staging) ss.deleteSheet(staging);
      staging = ss.insertSheet(NEWOSB_EXIG_PUBLISH.STAGING);
      staging.hideSheet();
      newosbExigencesPublishSize_(staging, total + 1, headers.length);
      staging.getRange(1, 1, 1, headers.length).setNumberFormat('@').setValues([headers.map(newosbExigencesPublishCell_)]);
      const state = { id: Utilities.getUuid(), total: total, received: 0, cols: headers.length, startedAt: Date.now(), file: String(params.file || '').slice(0, 200) };
      props.setProperty(NEWOSB_EXIG_PUBLISH.STATE, JSON.stringify(state));
      let current = 0; try { const r = ss.getSheetByName(NEWOSB_EXIGENCES_CONFIG.SHEET_NAME); current = r ? Math.max(0, r.getLastRow() - 1) : 0; } catch (e) {}
      return { ok: true, id: state.id, total: total, columns: headers.length, currentRows: current, version: NEWOSB_EXIGENCES_CONFIG.VERSION };
    }
    const state = loadState();
    if (!state || state.id !== String(params.id || '')) throw new Error('Publication inconnue ou expiree : relance la publication.');
    const staging = ss.getSheetByName(NEWOSB_EXIG_PUBLISH.STAGING);
    if (!staging) throw new Error('Onglet de transit introuvable : relance la publication.');
    if (mode === 'publishchunk') {
      const rows = Array.isArray(params.rows) ? params.rows : [];
      if (Number(params.offset) !== state.received) throw new Error('Bloc hors sequence (attendu a partir de la ligne ' + state.received + ').');
      if (!rows.length || rows.length > NEWOSB_EXIG_PUBLISH.MAX_CHUNK || state.received + rows.length > state.total) throw new Error('Bloc de lignes invalide.');
      const values = rows.map(function(row) { const r = Array.isArray(row) ? row.slice(0, state.cols) : []; while (r.length < state.cols) r.push(''); return r.map(newosbExigencesPublishCell_); });
      staging.getRange(2 + state.received, 1, values.length, state.cols).setNumberFormat('@').setValues(values);
      state.received += values.length;
      props.setProperty(NEWOSB_EXIG_PUBLISH.STATE, JSON.stringify(state));
      return { ok: true, received: state.received, total: state.total };
    }
    // publishcommit
    if (state.received !== state.total) throw new Error('Publication incomplète : ' + state.received + ' lignes reçues sur ' + state.total + '.');
    let rapport = ss.getSheetByName(NEWOSB_EXIGENCES_CONFIG.SHEET_NAME);
    if (!rapport) rapport = ss.insertSheet(NEWOSB_EXIGENCES_CONFIG.SHEET_NAME);
    let backup = ss.getSheetByName(NEWOSB_EXIG_PUBLISH.BACKUP);
    if (backup) ss.deleteSheet(backup);
    backup = ss.insertSheet(NEWOSB_EXIG_PUBLISH.BACKUP);
    backup.hideSheet();
    const oldRows = rapport.getLastRow(), oldCols = rapport.getLastColumn();
    if (oldRows && oldCols) newosbExigencesPublishCopy_(rapport, backup, oldRows, oldCols);
    rapport.clear();
    newosbExigencesPublishCopy_(staging, rapport, state.total + 1, state.cols);
    ss.deleteSheet(staging);
    props.deleteProperty(NEWOSB_EXIG_PUBLISH.STATE);
    return { ok: true, published: true, rows: state.total, columns: state.cols, backupRows: Math.max(0, oldRows - 1), backupSheet: NEWOSB_EXIG_PUBLISH.BACKUP, publishedAt: new Date().toISOString() };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function newosbExigencesJson_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function newosbExigencesProp_(name) {
  try { return String(PropertiesService.getScriptProperties().getProperty(name) || '').trim(); } catch (e) { return ''; }
}

function newosbExigencesAllowedOrigins_() {
  return newosbExigencesProp_(NEWOSB_EXIGENCES_CONFIG.ALLOWED_ORIGINS_PROPERTY)
    .split(/[\s,;]+/)
    .map(function(v) { return v.replace(/\/+$/, ''); })
    .filter(function(v) { return /^https?:\/\/[^\/\s]+$/i.test(v); });
}

function newosbExigencesSafeEqual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Clé OBLIGATOIRE, vérifiée à chaque requête, jamais journalisée.
function newosbExigencesCheckAccess_(params) {
  const expected = newosbExigencesProp_(NEWOSB_EXIGENCES_CONFIG.ACCESS_KEY_PROPERTY);
  if (!expected) return { ok: false, error: 'Propriété NEWOSB_ACCESS_KEY non configurée dans le projet Apps Script Exigences : toute lecture est refusée.' };
  if (expected.length < NEWOSB_EXIGENCES_CONFIG.MIN_KEY_LENGTH) return { ok: false, error: 'Propriété NEWOSB_ACCESS_KEY trop courte (' + NEWOSB_EXIGENCES_CONFIG.MIN_KEY_LENGTH + ' caractères minimum) : toute lecture est refusée.' };
  let failures = 0;
  try { failures = Number(CacheService.getScriptCache().get('newosb_req_key_failures') || 0); } catch (e) {}
  if (failures >= 30) return { ok: false, error: 'Trop de tentatives avec une clé invalide : réessaie dans quelques minutes.' };
  if (newosbExigencesSafeEqual_(params && params.key, expected)) return { ok: true };
  try { CacheService.getScriptCache().put('newosb_req_key_failures', String(failures + 1), 600); } catch (e) {}
  return { ok: false, error: "Clé d'accès absente ou invalide." };
}

function newosbExigencesBridgeHtml_(params) {
  const interactive = String(params && params.interactive || '') === '1';
  const token = String(params && params.bridgeToken || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 120);
  const allowedJson = JSON.stringify(newosbExigencesAllowedOrigins_()).replace(/</g, '\\u003c');
  const v = NEWOSB_EXIGENCES_CONFIG.VERSION;
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>html,body{margin:0;min-height:100%;font-family:Arial,Helvetica,sans-serif;background:#f3f7f5;color:#173b3f}.wrap{display:' + (interactive ? 'flex' : 'none') + ';min-height:100vh;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}.card{width:min(520px,100%);background:#fff;border:1px solid #d6e2dd;border-radius:18px;padding:28px;box-shadow:0 20px 55px rgba(6,64,43,.12)}.brand{font-size:12px;font-weight:800;letter-spacing:.11em;color:#0b6b4a;text-transform:uppercase}.title{font-size:22px;font-weight:800;margin:8px 0 10px}.status{font-size:14px;line-height:1.5;color:#52666b}.small{margin-top:18px;font-size:12px;color:#7a8a8d}</style></head>' +
    '<body><div class="wrap"><div class="card"><div class="brand">Observatoire V6.14</div><div class="title">Connexion Google · Exigences</div><div class="status" id="status">Connexion au classeur RAPPORT en cours... Cette fenêtre se fermera automatiquement.</div><div class="small">Si Google demande une autorisation, valide-la ici.</div></div></div>' +
    '<script>(function(){' +
    'var TOKEN=' + JSON.stringify(token) + ';var ALLOWED=' + allowedJson + ';var PEER=null,PEER_ORIGIN="";' +
    'var st=document.getElementById("status");function setStatus(t){if(st)st.textContent=t;}' +
    'function send(w,p,o){try{if(w&&w!==window&&o)w.postMessage(p,o);}catch(e){}}' +
    'function ready(w){for(var i=0;i<ALLOWED.length;i++)send(w,{type:"NEWOSB_BRIDGE_READY",version:"' + v + '",token:TOKEN},ALLOWED[i]);}' +
    'function broadcast(){if(PEER)return;try{ready(window.opener);}catch(e){}try{ready(window.parent&&window.parent.opener);}catch(e){}try{ready(window.top&&window.top.opener);}catch(e){}try{if(window.top!==window)ready(window.top);}catch(e){}try{ready(parent);}catch(e){}}' +
    'window.addEventListener("message",function(ev){var m=ev.data||{};if(!TOKEN||!m||m.token!==TOKEN)return;' +
    'if(ALLOWED.indexOf(ev.origin)<0){var r=ALLOWED.length?"Site non autorisé par le script Exigences : "+ev.origin+". Ajoute cette adresse dans la propriété NEWOSB_ALLOWED_ORIGINS.":"Propriété NEWOSB_ALLOWED_ORIGINS non configurée dans le projet Apps Script Exigences : le pont refuse de transmettre les données.";setStatus(r);' +
    'if(m.type==="NEWOSB_BRIDGE_REQUEST"&&m.id)send(ev.source,{type:"NEWOSB_BRIDGE_RESPONSE",id:m.id,error:r,token:TOKEN},ev.origin);else if(m.type==="NEWOSB_BRIDGE_HELLO")send(ev.source,{type:"NEWOSB_BRIDGE_READY",version:"' + v + '",token:TOKEN,refused:true,error:r},ev.origin);return;}' +
    'if(!PEER){PEER=ev.source;PEER_ORIGIN=ev.origin;}if(ev.source!==PEER||ev.origin!==PEER_ORIGIN)return;' +
    'if(m.type==="NEWOSB_BRIDGE_HELLO"){send(PEER,{type:"NEWOSB_BRIDGE_READY",version:"' + v + '",token:TOKEN},PEER_ORIGIN);return;}' +
    'if(m.type==="NEWOSB_BRIDGE_CLOSE"){try{window.close();}catch(e){}return;}' +
    'if(m.type!=="NEWOSB_BRIDGE_REQUEST"||!m.id)return;var p=m.params||{};setStatus("Lecture "+String(p.mode||"requête")+" en cours...");' +
    'google.script.run.withSuccessHandler(function(payload){setStatus(payload&&payload.authError?"Accès refusé par le script.":"Connexion établie.");send(PEER,{type:"NEWOSB_BRIDGE_RESPONSE",id:m.id,payload:payload,token:TOKEN},PEER_ORIGIN);})' +
    '.withFailureHandler(function(err){var t=String(err&&err.message?err.message:err);setStatus("Erreur : "+t);send(PEER,{type:"NEWOSB_BRIDGE_RESPONSE",id:m.id,error:t,token:TOKEN},PEER_ORIGIN);})' +
    '.newosbExigencesBridgeRequest(p);});' +
    'broadcast();var n=0,timer=setInterval(function(){n++;broadcast();if(n>240||PEER)clearInterval(timer);},500);' +
    '})();</script></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Observatoire - pont Exigences')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * À lancer depuis l'éditeur : affiche la configuration de sécurité (sans jamais écrire la clé).
 */
function configurerSecuriteExigences() {
  const origins = newosbExigencesAllowedOrigins_();
  const key = newosbExigencesProp_(NEWOSB_EXIGENCES_CONFIG.ACCESS_KEY_PROPERTY);
  Logger.log('Version : ' + NEWOSB_EXIGENCES_CONFIG.VERSION);
  Logger.log('Sites autorisés (NEWOSB_ALLOWED_ORIGINS) : ' + (origins.length ? origins.join(', ') : 'AUCUN - le pont refusera de transmettre les données'));
  Logger.log('Clé d accès (NEWOSB_ACCESS_KEY) : ' + (!key ? 'NON CONFIGURÉE - toute lecture est refusée' : (key.length < NEWOSB_EXIGENCES_CONFIG.MIN_KEY_LENGTH ? 'TROP COURTE - toute lecture est refusée' : 'configurée (' + key.length + ' caractères)')));
  return { origins: origins, accessKey: !!key && key.length >= NEWOSB_EXIGENCES_CONFIG.MIN_KEY_LENGTH };
}

/**
 * Crée une clé aléatoire de 40 caractères si aucune n'existe (valeur non journalisée :
 * la lire dans Paramètres du projet > Propriétés du script). Une clé existante n'est jamais remplacée
 * par cette fonction (elle est appelable via google.script.run) : la modifier directement dans les propriétés.
 */
function genererCleAccesExigences() {
  if (newosbExigencesProp_(NEWOSB_EXIGENCES_CONFIG.ACCESS_KEY_PROPERTY)) {
    Logger.log('Une clé existe déjà : modifie-la directement dans les propriétés du script pour la changer.');
    return { ok: false, exists: true };
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now())
    .concat(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random()));
  let out = '';
  bytes.slice(0, 40).forEach(function(b) { out += alphabet.charAt(((b % 256) + 256) % alphabet.length); });
  PropertiesService.getScriptProperties().setProperty(NEWOSB_EXIGENCES_CONFIG.ACCESS_KEY_PROPERTY, out);
  Logger.log('Nouvelle clé enregistrée dans NEWOSB_ACCESS_KEY (40 caractères). Consulte-la dans Paramètres du projet > Propriétés du script.');
  return { ok: true, length: out.length };
}

// >>> LECTURE RAPPORT — bloc partagé : copie identique dans Code_Operations.gs (liens de partage).
// Toute modification doit être reportée à l'identique dans les deux fichiers (contrôlé par les tests).
/**
 * Tous les intitulés connus de RAPPORT.
 * Ajouter un alias ici suffit pour rendre une nouvelle variante compatible.
 */
const NEWOSB_EXIGENCES_ALIASES = {
  rowCode: [
    'Code interne'
  ],
  requirementCode: [
    "Code d'exigence",
    'Numéro d\'exigence',
    'Numéro d’exigence',
    'Exigence de référence'
  ],
  rubricCode: [
    'Code de rubrique',
    'Rubrique: Code interne'
  ],
  createdBy: [
    'Créé par: Nom complet'
  ],
  createdAt: [
    'Date de création'
  ],
  lastActivityAt: [
    'Date de dernière activité'
  ],
  modifiedAt: [
    'Date de dernière modification'
  ],
  modifiedBy: [
    'Dernière modification par: Nom complet'
  ],
  description: [
    'Description'
  ],
  evaluationCode: [
    'Évaluation: Code interne',
    'Evaluation: Code interne',
    'Code EVA interne',
    'Rubrique: Évaluation: Code interne',
    'Rubrique: Evaluation: Code interne'
  ],
  associatedRequirementName: [
    'Exigence associée: Nom',
    'Exigence associee: Nom'
  ],
  requirementReference: [
    'Exigence de référence',
    'Exigence de reference',
    "Code d'exigence",
    'Numéro d\'exigence',
    'Numéro d’exigence'
  ],
  requirementValidated: [
    'Exigence validée',
    'Exigence validee'
  ],
  title: [
    'Intitulé',
    'Intitule'
  ],
  name: [
    'Nom'
  ],
  requirementNumber: [
    'Numéro d\'exigence',
    'Numéro d’exigence'
  ],
  profile: [
    'Profil spécifique',
    'Profil specifique',
    'Évaluation: Opération: Profil spécifique',
    'Evaluation: Operation: Profil specifique',
    'Profil'
  ],
  operationCode: [
    'Évaluation: Opération: Code interne',
    'Evaluation: Operation: Code interne'
  ],
  operationYear: [
    'Évaluation: Opération: Année',
    'Evaluation: Operation: Annee',
    'Année opération',
    'Annee operation',
    'Année'
  ],
  socialZone: [
    'Évaluation: Opération: Zonage logement social 1/2/3',
    'Evaluation: Operation: Zonage logement social 1/2/3',
    'Zonage logement social 1/2/3',
    'Zonage'
  ],
  region: [
    'Évaluation: Opération: Région',
    'Evaluation: Operation: Region',
    'Région',
    'Region'
  ],
  department: [
    'Évaluation: Opération: Département',
    'Evaluation: Operation: Departement',
    'Département',
    'Departement'
  ],
  referential: [
    'Évaluation: Opération: Référentiel: Nom du référentiel',
    'Evaluation: Operation: Referentiel: Nom du referentiel',
    'Référentiel',
    'Referentiel'
  ],
  referentialVersion: [
    'Évaluation: Opération: Version du référentiel applicable: Version',
    'Evaluation: Operation: Version du referentiel applicable: Version',
    'Version du référentiel applicable',
    'Version du referentiel applicable'
  ],
  mentions: [
    'Évaluation: Opération: Mentions',
    'Evaluation: Operation: Mentions',
    'Mention',
    'Mentions',
    'Mention '
  ],
  contractNumber: [
    'Évaluation: Opération: Numéro du contrat',
    'Evaluation: Operation: Numero du contrat',
    'Évaluation: Contrat: Numéro du contrat',
    'Opération: Numéro du contrat',
    'Numéro du contrat'
  ],
  programTypeInput: [
    'Évaluation: Opération: Type de programme',
    'Evaluation: Operation: Type de programme',
    'Opération: Type de programme',
    'Type de programme'
  ],
  programName: [
    'Évaluation: Opération: Nom du programme (client)',
    'Evaluation: Operation: Nom du programme (client)',
    'Opération: Nom du programme (client)',
    'Nom du programme (client)',
    'Nom du programme'
  ],
  operationProfile: [
    'Évaluation: Opération: Profil spécifique',
    'Evaluation: Operation: Profil specifique'
  ],
  performance: [
    'Évaluation: Opération: Performance',
    'Evaluation: Operation: Performance'
  ],
  rubricEvaluationCode: [
    'Rubrique: Évaluation: Code interne',
    'Rubrique: Evaluation: Code interne'
  ],
  status: [
    'Évaluation: Statut',
    'Evaluation: Statut'
  ],
  moa: [
    "Évaluation: Opération: Maître d'ouvrage: Nom de la société",
    "Evaluation: Operation: Maitre d'ouvrage: Nom de la societe"
  ],
  moaSector: [
    "Évaluation: Opération: Maître d'ouvrage: Secteur d'activité",
    "Evaluation: Operation: Maitre d'ouvrage: Secteur d'activite"
  ],
  group: [
    "Évaluation: Opération: Maître d'ouvrage: Groupe principal Nom",
    "Evaluation: Operation: Maitre d'ouvrage: Groupe principal Nom"
  ],
  groupSector: [
    "Évaluation: Opération: Maître d'ouvrage: Groupe principal Secteur d'activité",
    "Evaluation: Operation: Maitre d'ouvrage: Groupe principal Secteur d'activite"
  ],
  associatedRequirementReferenceTitle: [
    'Exigence associée: Exigence de référence: Intitulé',
    'Exigence associee: Exigence de reference: Intitule'
  ],
  theme: [
    'Thème',
    'Theme'
  ],
  referentialVersionDate: [
    'Version du ref ( date )',
    'Version du ref (date)',
    'Date de version du référentiel',
    'Date version'
  ]
};

/**
 * Normalise fortement un intitulé afin de reconnaître :
 * - accents / absence d'accents ;
 * - apostrophes droites / typographiques ;
 * - espaces multiples ;
 * - ponctuation et différences de casse.
 */
function newosbExigencesNorm_(value) {
  return String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function newosbExigencesHeaderIndex_(headers) {
  const out = {};
  headers.forEach(function(header, index) {
    const key = newosbExigencesNorm_(header);
    if (!key) return;
    // Première occurrence conservée si un export contient deux colonnes homonymes.
    if (!Object.prototype.hasOwnProperty.call(out, key)) out[key] = index;
  });
  return out;
}

function newosbExigencesCol_(index, aliases) {
  for (let i = 0; i < aliases.length; i += 1) {
    const key = newosbExigencesNorm_(aliases[i]);
    if (Object.prototype.hasOwnProperty.call(index, key)) return index[key];
  }
  return -1;
}

function newosbExigencesResolveCols_(headers, index) {
  const cols = {};
  const mapping = {};

  Object.keys(NEWOSB_EXIGENCES_ALIASES).forEach(function(field) {
    const idx = newosbExigencesCol_(index, NEWOSB_EXIGENCES_ALIASES[field]);
    cols[field] = idx;
    mapping[field] = idx >= 0 ? headers[idx] : null;
  });

  return { cols: cols, mapping: mapping };
}

function newosbExigencesValue_(displayRow, idx) {
  return idx >= 0 ? String(displayRow[idx] == null ? '' : displayRow[idx]).trim() : '';
}

function newosbExigencesFirstValue_(displayRow, indices) {
  for (let i = 0; i < indices.length; i += 1) {
    const value = newosbExigencesValue_(displayRow, indices[i]);
    if (value !== '') return value;
  }
  return '';
}

function newosbExigencesDate_(rawRow, displayRow, idx, timezone) {
  if (idx < 0) return { text: '', year: null };
  const raw = rawRow[idx];
  if (Object.prototype.toString.call(raw) === '[object Date]' && !isNaN(raw.getTime())) {
    return {
      text: Utilities.formatDate(raw, timezone, 'yyyy-MM-dd'),
      year: Number(Utilities.formatDate(raw, timezone, 'yyyy'))
    };
  }
  const text = String(displayRow[idx] == null ? '' : displayRow[idx]).trim();
  const y = text.match(/\b(20\d{2})\b/);
  return { text: text, year: y ? Number(y[1]) : null };
}

function newosbExigencesNature_(referential) {
  const s = newosbExigencesNorm_(referential);
  if (s.indexOf('renovation') >= 0) return 'Rénovation';
  if (s.indexOf('neuf') >= 0) return 'Neuf';
  return 'Autre';
}

function newosbExigencesSector_(referential) {
  const s = newosbExigencesNorm_(referential);
  if (s.indexOf('tertiaire') >= 0) return 'Tertiaire';
  if (s.indexOf('logement') >= 0) return 'Logement';
  return 'Autre';
}

/**
 * Type de programme (V6.18), déduit du nom du programme (client) et du référentiel.
 * Chaque catégorie a ses synonymes et termes proches ; le premier terme reconnu dans le nom
 * l'emporte (« Bureaux - Extension de la clinique » = Bureaux ; « Crèche - … » = Scolaire).
 * Référentiel tertiaire : catégories tertiaires seulement ; référentiel logement : logement
 * collectif, individuel ou résidence gérée (collectif par défaut). Sinon « Non déterminé ».
 * Pour ajouter un synonyme : compléter la liste de la catégorie (mots sans accents, minuscules).
 */
const NEWOSB_PROGRAM_TYPES = [
  { key: 'bureaux', label: 'Bureaux', scope: 'tertiaire', terms: ['bureaux?', 'immeubles? de bureaux', 'sieges?( sociaux| social)?', 'coworking', 'espaces? de travail', 'plateaux? tertiaires?'] },
  { key: 'commerces', label: 'Commerces', scope: 'tertiaire', terms: ['commerces?', 'commercial', 'commerciale', 'commerciaux', 'magasins?', 'boutiques?', 'supermarches?', 'hypermarches?', 'grande surface', 'surfaces? de vente', 'galeries? marchandes?', 'centres? commerciaux', 'centres? commercial', 'retail', 'decathlon', 'restaurants?', 'brasserie', 'drive'] },
  { key: 'hotel', label: 'Hôtelier', scope: 'tertiaire', terms: ['hotels?', 'hoteliers?', 'hoteliere', 'auberges?', 'apart ?hotels?', 'appart ?hotels?', 'hostels?', 'motels?'] },
  { key: 'scolaire', label: 'Scolaire et enseignement', scope: 'tertiaire', terms: ['ecoles?', 'groupes? scolaires?', 'scolaires?', 'periscolaires?', 'colleges?', 'lycees?', 'campus', 'universite\\w*', 'universitaire\\w*', 'enseignement\\w*', 'formation', 'centres? de formation', 'business school', 'school', 'maternelles?', 'elementaires?', 'refectoires?', 'cantines?', 'restaurants? scolaires?', 'creches?', 'micro ?creches?', 'petite enfance', 'multi ?accueil', 'eaje', 'jeunes? enfants?', 'assistantes? maternelles?', 'halte ?garderie', 'garderie', 'alsh', 'accueils? de loisirs', 'centres? de loisirs?', 'maisons? de l enfance', 'pole enfance', 'internat', 'iut'] },
  { key: 'residences', label: 'Résidences gérées (étudiantes, seniors, tourisme)', scope: 'tous', terms: ['residences? (etudiantes?|etudiants|seniors?|services?|de services|de tourisme|tourisme|hotelieres?|jeunes|jeunes actifs|intergenerationnelles?|autonomie|gerees?|sociales?)', 'co ?living', 'foyers?', 'logements? foyers?', 'crous', 'villages? (de )?vacances', 'hebergement\\w*', 'pensions? de famille', 'maisons? relais', 'ehpa', 'poles? seniors?'] },
  { key: 'sante', label: 'Santé et médico-social (cliniques, EHPAD, centres médicaux)', scope: 'tertiaire', terms: ['ehpad', 'cliniques?', 'hopitaux', 'hopital', 'hospitali\\w*', 'centres? hospitaliers?', 'chu', 'centres? medicaux', 'centres? medical', 'poles? medica\\w*', 'maisons? medicales?', 'maisons? de sante', 'centres? de sante', 'centres? de soins', 'cms', 'medico\\w*', 'medical', 'medicale', 'soins', 'readaptation', 'smr', 'ssr', 'sante', 'pharmacies?', 'cabinets? medicaux', 'dialyse', 'radiologie', 'villages? d enfants', 'protection de l enfance', 'esat'] },
  { key: 'activite', label: 'Locaux d’activité et industrie', scope: 'tertiaire', terms: ['usines?', 'ateliers?', 'industri\\w*', 'locaux d activites?', 'locaux d activite', 'batiments? d activites?', 'parcs? d activites?', 'zones? d activites?', 'ad park', 'manufactures?', 'maroquinerie', 'production', 'sites? d exploitation', 'laboratoires?', 'data ?centers?', 'datacenters?', 'ferme urbaine', 'artisan\\w*', 'garages?', 'centres? techniques?'] },
  { key: 'logistique', label: 'Logistique (entrepôts, plateformes de distribution)', scope: 'tertiaire', terms: ['entrepots?', 'logistiques?', 'plateformes? logistiques?', 'plateformes? de distribution', 'messagerie', 'stockage', 'logicor', 'cross ?dock'] },
  { key: 'equipements', label: 'Équipements publics (culturels, sportifs, administratifs)', scope: 'tertiaire', terms: ['mairies?', 'hotel de ville', 'gymnases?', 'complexes? sporti\\w*', 'equipements? sporti\\w*', 'equipements? public\\w*', 'salles? de sport', 'salles? polyvalentes?', 'salles? des fetes', 'piscines?', 'piscinatoire', 'stades?', 'dojo', 'cosec', 'bibliotheques?', 'mediatheques?', 'musees?', 'theatres?', 'cinemas?', 'conservatoires?', 'espaces? cultur\\w*', 'centres? cultur\\w*', 'culture', 'sports?', 'sportifs?', 'casernes?', 'gendarmerie', 'commissariat', 'cite administrative', 'prefecture', 'tribunal', 'palais de justice', 'pole emploi', 'france travail', 'caf', 'maisons? du parc', 'espaces? multiservices?', 'maisons? des jeunes', 'mdj', 'aires? de jeux', 'centres? sociaux', 'centre social', 'maisons? de quartier', 'vie sociale', 'administrati\\w*', 'services? de l etat', 'archives'] },
  // « Villa … » et « Pavillon … » sont souvent des noms commerciaux d'immeubles : ils ne suffisent pas.
  { key: 'individuel', label: 'Logement individuel (maisons, lotissements)', scope: 'logement', terms: ['maisons? individuelles?', 'maisons', 'lotissements?', 'pavillonnaire', 'individuel\\w*', 'habitat individuel', 'maisons? groupees?', 'logements? individuels?', '\\d+ ?ind'] },
  { key: 'collectif', label: 'Logement collectif (immeubles d\'appartements)', scope: 'logement', terms: ['logements? collectifs?', 'immeubles?', 'appartements?', 'residences?', 'collectifs?', '\\d+ ?coll', 'coll'] }
];
const NEWOSB_PROGRAM_UNKNOWN = 'Non déterminé';
let NEWOSB_PROGRAM_RE_ = null;

function newosbProgramNorm_(value) {
  return ' ' + String(value == null ? '' : value).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’'`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

function newosbExigencesProgramType_(name, referential) {
  if (!NEWOSB_PROGRAM_RE_) NEWOSB_PROGRAM_RE_ = NEWOSB_PROGRAM_TYPES.map(function(c) { return { c: c, re: new RegExp(' (' + c.terms.join('|') + ')(?= )') }; });
  const ref = newosbProgramNorm_(referential);
  const family = ref.indexOf(' tertiaire ') >= 0 ? 'tertiaire' : (ref.indexOf(' logement ') >= 0 ? 'logement' : '');
  // Les morceaux du nom qui sont une adresse (« Rue de la Mairie - Bureaux ») sont ignorés.
  const text = ' ' + String(name == null ? '' : name).split(/\s[-–—:]\s|[,\/|()]/).map(newosbProgramNorm_)
    .filter(function(seg) { return !/^ (\d+ ?[a-z]? )?(bis |ter )?(rues?|avenues?|av|boulevards?|bd|bld|places?|quais?|chemins?|routes?|allees?|impasses?|cours|square|rond point|faubourg|passage) /.test(seg); })
    .join(' ').replace(/\s+/g, ' ').trim() + ' ';
  let best = null;
  NEWOSB_PROGRAM_RE_.forEach(function(item) {
    if (family && item.c.scope !== 'tous' && item.c.scope !== family) return;
    const m = item.re.exec(text);
    if (!m) return;
    if (!best || m.index < best.index || (m.index === best.index && m[1].length > best.term.length)) best = { index: m.index, term: m[1], c: item.c };
  });
  if (best) return { type: best.c.label, source: 'nom : « ' + best.term + ' »' };
  if (family === 'logement') return { type: 'Logement collectif (immeubles d\'appartements)', source: 'référentiel logement (par défaut)' };
  return { type: NEWOSB_PROGRAM_UNKNOWN, source: String(name || '').trim() ? 'aucun terme reconnu' : 'nom du programme absent' };
}

// Type saisi à la main (colonne « Type de programme ») : prioritaire s'il correspond à une catégorie.
function newosbExigencesProgramTypeInput_(value) {
  if (!String(value || '').trim()) return null;
  const found = newosbExigencesProgramType_(value, '');
  return found.type === NEWOSB_PROGRAM_UNKNOWN ? null : { type: found.type, source: 'saisie (colonne Type de programme)' };
}

/**
 * Extrait un numéro du type 1.1.1 / 3.3.14 depuis un texte si aucune
 * colonne de référence dédiée n'est disponible.
 */
function newosbExigencesReferenceFromText_(text) {
  const s = String(text || '').trim();
  const match = s.match(/(?:^|\s)(\d+(?:\.\d+){1,3})(?:\.|\s|-|$)/);
  return match ? match[1].replace(/\.$/, '') : '';
}

function newosbExigencesThemeFromReference_(reference) {
  const ref = String(reference || '').trim();
  if (!ref) return '';
  const parts = ref.split('.').filter(Boolean);
  if (parts.length >= 2) return parts[0] + '.' + parts[1];
  return parts.length ? parts[0] : '';
}

function newosbExigencesTargetFromTexts_(values) {
  for (let i = 0; i < values.length; i += 1) {
    const s = String(values[i] || '').trim();
    if (!s) continue;
    const m = s.match(/^\s*([1-4])(?=\s*(?:\.|-|–|—|:|$))/);
    if (m) return m[1];
  }
  return '';
}

function newosbExigencesRequirementText_(displayRow, cols) {
  // Priorité : nom de l'exigence associée > intitulé référentiel associé > intitulé > nom > description.
  return newosbExigencesFirstValue_(displayRow, [
    cols.associatedRequirementName,
    cols.associatedRequirementReferenceTitle,
    cols.title,
    cols.name,
    cols.description
  ]);
}

function newosbExigencesEvaluationCode_(displayRow, cols, rowNumber) {
  // Priorité aux identifiants évaluation explicites.
  const code = newosbExigencesFirstValue_(displayRow, [
    cols.evaluationCode,
    cols.rubricEvaluationCode
  ]);
  if (code) return code;

  // À défaut, l'opération sert d'identifiant de regroupement.
  const op = newosbExigencesValue_(displayRow, cols.operationCode);
  if (op) return 'OP:' + op;

  // Dernier recours : le code interne de la ligne. Cela évite de perdre la donnée.
  const rowCode = newosbExigencesValue_(displayRow, cols.rowCode);
  if (rowCode) return 'ROW:' + rowCode;

  return 'LIGNE:' + rowNumber;
}

// -----------------------------------------------------------------------------
// Lecture de RAPPORT (appelée uniquement après vérification de la clé)
// -----------------------------------------------------------------------------
function newosbExigencesContext_(spreadsheet) {
  const ss = spreadsheet || SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(NEWOSB_EXIGENCES_CONFIG.SHEET_NAME);
  if (!sheet) throw new Error('Onglet RAPPORT introuvable. Renommez l’onglet source exactement "RAPPORT".');
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < NEWOSB_EXIGENCES_CONFIG.FIRST_DATA_ROW || lastColumn < 1) throw new Error('L’onglet RAPPORT ne contient pas de données exploitables.');
  const headers = sheet.getRange(NEWOSB_EXIGENCES_CONFIG.HEADER_ROW, 1, 1, lastColumn).getDisplayValues()[0].map(function(v) { return String(v || '').trim(); });
  const index = newosbExigencesHeaderIndex_(headers);
  const resolved = newosbExigencesResolveCols_(headers, index);
  const cols = resolved.cols;
  const warnings = [];
  const hasRequirementField = [cols.associatedRequirementName, cols.associatedRequirementReferenceTitle, cols.title, cols.name, cols.description, cols.requirementReference, cols.requirementCode, cols.requirementNumber].some(function(idx) { return idx >= 0; });
  if (!hasRequirementField) {
    throw new Error('Aucune colonne permettant d’identifier les exigences n’a été trouvée dans RAPPORT. Colonnes reconnues : Exigence associée: Nom, Intitulé, Nom, Description, Code d’exigence, Numéro d’exigence ou Exigence de référence.');
  }
  if (cols.operationCode < 0) warnings.push('Colonne « Évaluation: Opération: Code interne » absente : les exigences ne pourront pas être rattachées aux opérations ni comptées par opération.');
  if (cols.evaluationCode < 0 && cols.rubricEvaluationCode < 0) warnings.push('Aucune colonne Évaluation: Code interne trouvée : NEWOSB utilisera le code opération, puis le code interne de ligne, comme identifiant de regroupement.');
  if (cols.referential < 0) warnings.push('Référentiel absent : la nature Neuf/Rénovation ne pourra pas être déterminée avec certitude.');
  if (cols.referentialVersion < 0 && cols.referentialVersionDate < 0) warnings.push('Version du référentiel absente : les mentions ne pourront pas être rapprochées d’une version datée.');
  if (cols.region < 0) warnings.push('Région absente : le filtre Région restera vide.');
  if (cols.department < 0) warnings.push('Département absent : le filtre Département restera vide.');
  if (cols.profile < 0 && cols.operationProfile < 0) warnings.push('Profil spécifique absent : le filtre Profil restera vide.');
  return {
    ss: ss, sheet: sheet, headers: headers, cols: cols, mapping: resolved.mapping, warnings: warnings,
    lastColumn: lastColumn, rowCount: lastRow - NEWOSB_EXIGENCES_CONFIG.FIRST_DATA_ROW + 1,
    timezone: ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'Europe/Paris'
  };
}

function newosbExigencesRows_(ctx, offset, limit) {
  const count = Math.max(0, Math.min(limit, ctx.rowCount - offset));
  if (!count) return [];
  const cols = ctx.cols;
  const first = NEWOSB_EXIGENCES_CONFIG.FIRST_DATA_ROW + offset;
  const range = ctx.sheet.getRange(first, 1, count, ctx.lastColumn);
  const rawValues = range.getValues();
  const displayValues = range.getDisplayValues();
  const rows = [];
  for (let i = 0; i < displayValues.length; i += 1) {
    const displayRow = displayValues[i];
    const rawRow = rawValues[i];
    const sourceRowNumber = first + i;
    const requirement = newosbExigencesRequirementText_(displayRow, cols);
    let requirementReference = newosbExigencesFirstValue_(displayRow, [cols.requirementCode, cols.requirementNumber, cols.requirementReference]);
    if (!requirementReference) requirementReference = newosbExigencesReferenceFromText_(requirement);
    if (!requirement && !requirementReference) continue;
    const evaluationCode = newosbExigencesEvaluationCode_(displayRow, cols, sourceRowNumber);
    const referential = newosbExigencesValue_(displayRow, cols.referential);
    const programType = newosbExigencesProgramTypeInput_(newosbExigencesValue_(displayRow, cols.programTypeInput)) || newosbExigencesProgramType_(newosbExigencesValue_(displayRow, cols.programName), referential);
    const versionText = newosbExigencesValue_(displayRow, cols.referentialVersion);
    let dateInfo = { text: versionText, year: null };
    const versionYear = versionText.match(/\b(20\d{2})\b/);
    if (versionYear) dateInfo.year = Number(versionYear[1]);
    if (!dateInfo.year) dateInfo = newosbExigencesDate_(rawRow, displayRow, cols.createdAt, ctx.timezone);
    const versionDate = newosbExigencesDate_(rawRow, displayRow, cols.referentialVersionDate, ctx.timezone);
    const sourceTheme = newosbExigencesValue_(displayRow, cols.theme);
    const theme = sourceTheme || newosbExigencesThemeFromReference_(requirementReference);
    const codeTarget = newosbExigencesTargetFromTexts_([
      newosbExigencesValue_(displayRow, cols.requirementCode),
      newosbExigencesValue_(displayRow, cols.requirementNumber),
      newosbExigencesValue_(displayRow, cols.associatedRequirementReferenceTitle),
      newosbExigencesValue_(displayRow, cols.title),
      requirement,
      requirementReference
    ]);
    const themeTarget = newosbExigencesTargetFromTexts_([sourceTheme, theme]);
    rows.push({
      sourceRow: sourceRowNumber,
      rowCode: newosbExigencesValue_(displayRow, cols.rowCode),
      evaluationCode: evaluationCode,
      operationCode: newosbExigencesValue_(displayRow, cols.operationCode),
      operationYear: newosbExigencesValue_(displayRow, cols.operationYear),
      socialZone: newosbExigencesValue_(displayRow, cols.socialZone),
      region: newosbExigencesValue_(displayRow, cols.region),
      department: newosbExigencesValue_(displayRow, cols.department),
      referential: referential,
      referentialVersion: versionText,
      referentialVersionDate: versionDate.text,
      referentialDate: dateInfo.text,
      year: dateInfo.year,
      mentions: newosbExigencesValue_(displayRow, cols.mentions),
      profile: newosbExigencesFirstValue_(displayRow, [cols.profile, cols.operationProfile]),
      performance: newosbExigencesValue_(displayRow, cols.performance),
      status: newosbExigencesValue_(displayRow, cols.status),
      moa: newosbExigencesValue_(displayRow, cols.moa),
      moaSector: newosbExigencesValue_(displayRow, cols.moaSector),
      group: newosbExigencesValue_(displayRow, cols.group),
      groupSector: newosbExigencesValue_(displayRow, cols.groupSector),
      requirementReference: requirementReference,
      requirementLabel: newosbExigencesFirstValue_(displayRow, [cols.associatedRequirementReferenceTitle, cols.associatedRequirementName, cols.title, cols.name]),
      associatedRequirementReferenceTitle: newosbExigencesValue_(displayRow, cols.associatedRequirementReferenceTitle),
      requirementCode: newosbExigencesValue_(displayRow, cols.requirementCode),
      requirementNumber: newosbExigencesValue_(displayRow, cols.requirementNumber),
      requirementValidated: newosbExigencesValue_(displayRow, cols.requirementValidated),
      rubricCode: newosbExigencesFirstValue_(displayRow, [cols.rubricCode]),
      target: codeTarget || themeTarget,
      theme: theme,
      requirement: requirement || requirementReference,
      nature: newosbExigencesNature_(referential),
      sector: newosbExigencesSector_(referential),
      programName: newosbExigencesValue_(displayRow, cols.programName),
      programType: programType.type,
      programTypeSource: programType.source
    });
  }
  return rows;
}
// <<< LECTURE RAPPORT
