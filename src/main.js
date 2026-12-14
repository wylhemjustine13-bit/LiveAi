import './style.css';

const STORAGE_KEY = 'gema-live-studio-settings';
const saved = (() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; } })();
const state = {
  page: 'comments',
  comments: [
    {user:'LunaLive', text:'Coucou Gema !', time:'19:02', type:'chat'},
    {user:'Maxime971', text:'On joue à quoi ce soir ?', time:'19:02', type:'chat'},
    {user:'Naya', text:'Je pense avoir trouvé 👀', time:'19:03', type:'chat'},
    {user:'TikTok', text:'Maxime971 vient de s’abonner', time:'19:03', type:'follow'}
  ],
  rules: [
    {id:'follow', icon:'＋', name:'Nouvel abonnement', detail:'Gema accueille la personne et la remercie.', enabled:true, response:'Accueille le nouvel abonné avec énergie.'},
    {id:'gift', icon:'✦', name:'Cadeau reçu', detail:'Gema remercie le spectateur.', enabled:true, response:'Remercie la personne pour son cadeau avec enthousiasme.'},
    {id:'correct', icon:'✓', name:'Bonne réponse', detail:'Gema célèbre la découverte du mot secret.', enabled:true, response:'Félicite le gagnant et célèbre la découverte.'},
    {id:'wrong', icon:'?', name:'Mauvaise réponse', detail:'Gema taquine gentiment le participant.', enabled:true, response:'Réponds avec une taquinerie légère et encourage à continuer.'}
  ],
  secret:'PAPILLON',
  sound:true,
  animations:true,
  endpoint:saved.endpoint || 'http://127.0.0.1:8080/v1/chat/completions',
  model:saved.model || 'gemma-4',
  autoReply:saved.autoReply !== false,
  voiceEnabled:saved.voiceEnabled !== false,
  hostAuto:saved.hostAuto === true,
  lastChatAt:Date.now(),
  voiceRate:saved.voiceRate || 1,
  currentHint:'',
  roundActive:false,
  bot:'Salut le chat ! Je suis Gema 🤖 On va bien s’amuser ce soir.',
  botBusy:false,
  lastAiAt:0,
  aiStatus:'Non connecté',
  soundContext:null
};

const $ = (s) => document.querySelector(s);
const escapeHtml = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const timeNow = () => new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const systemPrompt = `Tu es Gema, le robot animateur d'un live TikTok francophone. Tu es énergique, drôle, spontané et bienveillant. Tu t'adresses au chat comme un animateur en direct. Fais des réponses courtes, naturelles et faciles à lire à l'écran (une ou deux phrases maximum). Varie tes formulations. Ne prétends jamais qu'un événement réel s'est produit si les données indiquent une simulation. Ne révèle jamais le mot secret sauf si un participant l'a trouvé.`;

function saveSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    endpoint:state.endpoint, model:state.model, autoReply:state.autoReply, voiceEnabled:state.voiceEnabled, hostAuto:state.hostAuto, voiceRate:state.voiceRate
  }));
}
function addComment(user,text,type='chat') {
  state.comments.push({user,text,time:timeNow(),type});
  if(state.comments.length>80) state.comments.shift();
  renderComments();
  if(type==='chat') {
    state.lastChatAt=Date.now();
    const won = checkGuess(user,text);
    if(!won && state.autoReply) scheduleChatReply(user,text);
  }
}
function renderComments() {
  const el=$('#comment-list'); if(!el) return;
  el.innerHTML=state.comments.map(c=>`<div class="comment"><div class="avatar">${escapeHtml(c.user.slice(0,1).toUpperCase())}</div><div class="comment-body"><div class="comment-meta"><b>${escapeHtml(c.user)}</b><span>${c.time}</span></div><p class="${c.type==='follow'?'event-text':''}">${escapeHtml(c.text)}</p></div></div>`).join('');
  el.scrollTop=el.scrollHeight;
  $('#comment-count').textContent=state.comments.length;
}
function speakText(text) {
  if(!state.voiceEnabled || !('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text).replace(/[🤖🎉✨👀💜😏]/gu,''));
  utterance.lang='fr-FR'; utterance.rate=Number(state.voiceRate)||1; utterance.pitch=1.05;
  const voices=window.speechSynthesis.getVoices();
  const french=voices.find(v=>v.lang?.toLowerCase().startsWith('fr'));
  if(french) utterance.voice=french;
  window.speechSynthesis.speak(utterance);
}
function setBot(text) {
  state.bot=text;
  const el=$('#bot-line'); if(el) el.textContent=text;
  const overlay=$('#overlay-bot'); if(overlay) overlay.textContent=text;
  if(state.sound) playBeep();
  speakText(text);
}
function playBeep() {
  try {
    const C=window.AudioContext||window.webkitAudioContext; if(!C)return;
    const ctx=new C(), osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type='sine'; osc.frequency.value=660; gain.gain.value=.035;
    osc.connect(gain); gain.connect(ctx.destination); osc.start();
    gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.16); osc.stop(ctx.currentTime+.17);
  } catch {}
}
function checkGuess(user,text) {
  const guess=text.trim().toLocaleUpperCase('fr-FR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z]/g,'');
  const secret=state.secret.toLocaleUpperCase('fr-FR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z]/g,'');
  if(state.roundActive && guess && guess===secret && state.rules.find(r=>r.id==='correct')?.enabled) {
    state.roundActive=false;
    setBot('🎉 INCROYABLE ! '+user+' a trouvé le mot secret : '+state.secret+' !');
    addComment('Gema','🎉 Bravo '+user+' ! Tu as trouvé !','bot');
    return true;
  }
  return false;
}
async function askGema(prompt, context=[]) {
  if(!window.gema?.chat) throw new Error('Cette fonction nécessite la version bureau de Gema.');
  state.botBusy=true;
  try {
    const reply=await window.gema.chat({
      endpoint:state.endpoint, model:state.model, prompt,
      systemPrompt, messages:context
    });
    return String(reply || '').trim();
  } finally {
    state.botBusy=false;
  }
}
let replyTimer;
function scheduleChatReply(user,message) {
  clearTimeout(replyTimer);
  replyTimer=setTimeout(async()=>{
    if(state.botBusy || Date.now()-state.lastAiAt<6500) return;
    state.lastAiAt=Date.now();
    try {
      const reply=await askGema(`Un spectateur nommé ${user} vient d'écrire : « ${message} ». Réponds-lui comme animateur du live. Reste bref.`);
      if(reply) setBot(reply);
    } catch (e) {
      state.aiStatus='Serveur indisponible';
      updateAiStatus();
    }
  },900);
}
async function createNewRound() {
  const prompt = 'Crée un nouveau tour de jeu de devinettes en français. Choisis un mot courant, amusant et devinable en live, de difficulté moyenne. Ne choisis pas le mot PAPILLON. Réponds STRICTEMENT en JSON sur une seule ligne avec les clés word (un seul mot en majuscules), hint (un indice subtil qui ne révèle pas le mot), intro (une phrase d’animateur pour lancer le jeu). Aucun texte hors JSON.';
  const raw=await askGema(prompt);
  const match=raw.match(/\\{[\\s\\S]*\\}/);
  if(!match) throw new Error('Gemma n’a pas renvoyé le format de jeu attendu.');
  const game=JSON.parse(match[0]);
  const word=String(game.word||'').trim().toLocaleUpperCase('fr-FR').replace(/[^A-ZÀ-Ü-]/g,'');
  if(word.length<3 || word.length>20 || word.includes(' ')) throw new Error('Le mot choisi par Gemma est invalide. Réessaie.');
  state.secret=word; state.currentHint=String(game.hint||'Un indice arrive bientôt…'); state.roundActive=true;
  setBot(String(game.intro||'Nouveau défi ! À vous de jouer !')+' Le mot comporte '+word.length+' lettres.');
  setInterval(async()=>{if(state.hostAuto && state.page==='comments' && !state.botBusy && Date.now()-state.lastChatAt>45000 && Date.now()-state.lastAiAt>45000){state.lastAiAt=Date.now();try{await hostLive();}catch{}}},15000);
render();
}
async function giveHint() {
  if(!state.roundActive) { setBot('Lance d’abord une nouvelle manche !'); return; }
  if(!state.currentHint) {
    state.currentHint=await askGema('Le mot secret est « '+state.secret+' ». Donne un indice subtil en français sans dire le mot, sans donner ses lettres et sans le traduire. Une seule phrase.');
  }
  setBot('🔎 Indice : '+state.currentHint);
}
async function hostLive() {
  const recent=state.comments.filter(c=>c.type==='chat').slice(-8).map(c=>c.user+': '+c.text).join(' | ');
  const prompt='Tu animes activement un live TikTok. Fais une intervention spontanée et originale de 1 à 3 phrases pour relancer le chat, proposer une mini-interaction ou faire une blague adaptée. Commentaires récents : '+(recent||'Le chat est calme')+'. Mot secret du jeu : ne le révèle jamais. Ne prétends pas voir des événements non fournis.';
  const line=await askGema(prompt); if(line) setBot(line);
}
function nav() {
  return `<aside class="sidebar"><div class="brand"><div class="brand-mark">G</div><div><b>gema</b><small>LIVE STUDIO</small></div></div><div class="live-pill"><i></i> STUDIO HORS LIGNE</div><div class="nav-label">ANIMATION DU LIVE</div>
  ${[['comments','Commentaires','☷'],['actions','Actions & règles','⌘'],['visual','Visuel du live','▣']].map(([id,label,ico])=>`<button class="nav-item ${state.page===id?'active':''}" data-page="${id}"><span>${ico}</span>${label}</button>`).join('')}
  <div class="sidebar-bottom"><button class="nav-item ${state.page==='settings'?'active':''}" data-page="settings"><span>⚙</span>Gemma 4 & réglages</button><div class="profile"><div class="avatar bot-avatar">G</div><div><b>Gema AI</b><small>Gemma 4 · local</small></div><span class="dot"></span></div></div></aside>`;
}
function header(title,desc) {
  return `<header class="topbar"><div><div class="eyebrow">GEMA LIVE STUDIO / ${title.toUpperCase()}</div><h1>${title}</h1><p>${desc}</p></div><div class="top-actions"><span class="connection"><i></i> Mode simulation</span><button class="icon-btn" id="sound-toggle" title="Son">${state.sound?'♫':'♩'}</button></div></header>`;
}
function commentsPage() {
 return `${header('Commentaires','Le flux du chat et les réponses générées par Gemma 4.') }<section class="stats"><div class="stat"><span>COMMENTAIRES REÇUS</span><b id="comment-count">${state.comments.length}</b><small>Depuis le lancement du test</small></div><div class="stat"><span>ÉTAT DE GEMA</span><b class="green-text">${state.botBusy?'Répond…':'Prête'}</b><small id="ai-status-short">${escapeHtml(state.aiStatus)}</small></div><div class="stat"><span>CONNEXION TIKTOK</span><b>Simulation</b><small>Les vrais événements seront connectés ensuite</small></div></section>
 <div class="content-grid"><section class="panel chat-panel"><div class="panel-head"><div><h2>Flux des commentaires</h2><p>Les messages de démonstration apparaissent ici.</p></div><span class="live-tag">● TEST</span></div><div id="comment-list" class="comment-list"></div><div class="panel-foot"><span>Flux de démonstration</span><button class="text-btn" id="clear-comments">Effacer</button></div></section>
 <section class="panel bot-panel"><div class="panel-head"><div><h2>Gema</h2><p>Animatrice IA du live</p></div><span class="bot-status">● ${state.botBusy?'RÉPOND':'PRÊTE'}</span></div><div class="robot">G</div><div class="bot-bubble" id="bot-line">${escapeHtml(state.bot)}</div><button class="primary-btn full" id="host-live">✦ Gemma anime le live</button><button class="secondary-btn full" id="bot-joke">✧ Petite animation / blague</button><button class="secondary-btn full" id="simulate-follow">＋ Simuler un abonnement</button><button class="secondary-btn full" id="simulate-gift">✧ Simuler un cadeau</button></section></div>`;
}
function actionsPage() {
 return `${header('Actions & règles','Définis les réactions de Gema aux événements du live.') }<div class="section-intro"><div><h2>Comportements automatiques</h2><p>Gemma 4 formule les réactions selon tes règles.</p></div><span class="counter">${state.rules.filter(r=>r.enabled).length} / ${state.rules.length} actifs</span></div><div class="rules-list">${state.rules.map(r=>`<div class="rule-card"><div class="rule-icon">${r.icon}</div><div class="rule-copy"><b>${r.name}</b><p>${r.detail}</p><small>Consigne : ${r.response}</small></div><label class="switch"><input type="checkbox" data-rule="${r.id}" ${r.enabled?'checked':''}><span></span></label></div>`).join('')}</div><section class="panel test-panel"><div><h2>Tester un événement</h2><p>Déclenche une simulation pour tester la réaction de Gemma 4.</p></div><div class="button-row"><button class="secondary-btn" id="test-follow">＋ Abonnement</button><button class="secondary-btn" id="test-gift">✧ Cadeau</button><button class="secondary-btn" id="test-correct">✓ Bonne réponse</button></div></section>`;
}
function visualPage() {
 return `${header('Visuel du live','Prévisualise le mini-chat, le jeu et les réactions de Gema.') }<div class="visual-layout"><section class="panel visual-preview"><div class="panel-head"><div><h2>Aperçu de l’overlay</h2><p>Maquette visuelle destinée à OBS ou TikTok Live Studio.</p></div><span class="live-tag">APERÇU</span></div><div class="stream-stage"><div class="stage-top"><span class="stage-brand">GEMA <i>LIVE</i></span><span class="stage-live">● APERÇU</span></div><div class="game-card"><span class="game-kicker">LE MOT MYSTÈRE</span><div class="mystery-word">${[...state.secret].map(()=>'<span>_</span>').join(' ')}</div><p>Écrivez vos propositions dans le chat !</p><div class="hint">${escapeHtml(state.currentHint||'Un indice arrive bientôt…')}</div></div><div class="overlay-chat"><b>CHAT DU LIVE</b>${state.comments.slice(-4).map(c=>`<p><strong>${escapeHtml(c.user)} :</strong> ${escapeHtml(c.text)}</p>`).join('')}</div><div class="overlay-bot"><div class="mini-robot">G</div><span id="overlay-bot">${escapeHtml(state.bot)}</span></div></div><div class="panel-foot"><span>Prévisualisation uniquement — OBS non connecté</span><button class="text-btn" id="refresh-preview">Actualiser</button></div></section><section class="panel visual-settings"><h2>Jeu de devinettes piloté par Gemma</h2><p class="muted">Gemma choisit un mot secret, crée un indice et lance chaque manche.</p><div class="game-controls"><button class="primary-btn full" id="new-round">✦ Choisir un mot avec Gemma</button><button class="secondary-btn full" id="give-hint">🔎 Donner un indice</button></div><div class="round-state" id="round-state">${state.roundActive?'Manche en cours':'Aucune manche active'}</div><label class="field-label">Mot secret (contrôle manuel, caché aux spectateurs)</label><input id="secret-word" class="text-input" value="${escapeHtml(state.secret)}" maxlength="24"><button class="secondary-btn full" id="save-secret">Définir ce mot manuellement</button><div class="divider"></div><label class="check-line"><input id="animations-toggle" type="checkbox" ${state.animations?'checked':''}> Animations de Gema</label><p class="muted">Les spectateurs écrivent directement dans TikTok. Aucun champ de saisie n'est affiché dans l'overlay.</p></section></div>`;
}
function settingsPage() {
 return `${header('Gemma 4 & réglages','Connecte le modèle local qui anime Gema, sans API payante.') }<section class="panel settings-panel"><div class="settings-heading"><div class="settings-icon">✦</div><div><h2>Modèle IA local</h2><p>Configuration prévue pour Gemma 4 E2B-it au format GGUF avec llama.cpp.</p></div></div><div class="model-card"><div><span class="model-chip">MODÈLE CIBLE</span><h3>Gemma 4 E2B-it</h3><p>Local · Instruction-tuned · GGUF</p></div><span class="model-state">${escapeHtml(state.aiStatus)}</span></div><label class="field-label">Adresse de l'API locale</label><input id="endpoint" class="text-input" value="${escapeHtml(state.endpoint)}"><label class="field-label">Nom du modèle côté serveur</label><input id="model" class="text-input" value="${escapeHtml(state.model)}"><div class="button-row"><button class="primary-btn" id="save-api">Enregistrer</button><button class="secondary-btn" id="test-api">Tester Gemma 4</button></div><p id="api-status" class="muted">Le serveur doit être lancé sur cet ordinateur et exposer /v1/chat/completions.</p><div class="divider"></div><h2>Connexion avec llama.cpp</h2><p class="muted">Lance ton serveur local en pointant vers ton fichier Gemma 4 GGUF. Exemple CMD (remplace le chemin par celui de ton fichier) :</p><pre class="command-box">llama-server.exe -m "CHEMIN\\VERS\\gemma-4-E2B-it-Q3_K_M.gguf" --alias gemma-4 --host 127.0.0.1 --port 8080 -c 4096</pre><p class="muted">Une fois le serveur démarré, garde cette fenêtre ouverte. Gema s'y connectera automatiquement via l'adresse ci-dessus.</p><div class="divider"></div><h2>Comportement de Gema</h2><label class="check-line"><input id="auto-reply-toggle" type="checkbox" ${state.autoReply?'checked':''}> Gemma répond automatiquement aux commentaires (limite anti-spam)</label><label class="check-line"><input id="voice-toggle" type="checkbox" ${state.voiceEnabled?'checked':''}> Faire parler Gema avec une voix française</label><label class="check-line"><input id="host-auto-toggle" type="checkbox" ${state.hostAuto?'checked':''}> Laisser Gemma relancer le live automatiquement si le chat est calme</label><p class="muted">La voix utilise la synthèse vocale disponible sur Windows. Le choix de voix dépend des voix installées sur ton ordinateur.</p><label class="field-label">Vitesse de parole</label><input id="voice-rate" type="range" min="0.8" max="1.2" step="0.05" value="${state.voiceRate}"><button class="secondary-btn" id="voice-test">Tester la voix de Gema</button><label class="check-line"><input id="sound-pref" type="checkbox" ${state.sound?'checked':''}> Sons des réactions</label><label class="check-line"><input id="anim-settings" type="checkbox" ${state.animations?'checked':''}> Animations visuelles</label></section><section class="panel note-panel"><h2>État des connexions</h2><p><b>Gemma 4 :</b> modèle local, à lancer séparément. <b>TikTok :</b> simulation pour le moment. <b>OBS :</b> aperçu visuel, export overlay à finaliser.</p></section>`;
}
function updateAiStatus() {
 const short=$('#ai-status-short'); if(short) short.textContent=state.aiStatus;
 const status=$('#api-status'); if(status && state.aiStatus) status.textContent=state.aiStatus;
}
function render() {
 $('#app').innerHTML=nav()+`<main class="main">${state.page==='comments'?commentsPage():state.page==='actions'?actionsPage():state.page==='visual'?visualPage():settingsPage()}</main>`;
 renderComments(); bind();
}
async function runEvent(type) {
 const map={follow:['NouveauViewer','vient de s’abonner','follow'],gift:['Maya971','a envoyé un cadeau ✨','gift'],correct:['LunaLive',state.secret,'chat']};
 const [user,message,kind]=map[type];
 addComment(user,message,kind);
 const rule=state.rules.find(r=>r.id===type);
 if(!rule?.enabled) return;
 const prompt=type==='correct'
  ? `Le spectateur ${user} a trouvé le mot secret ${state.secret}. ${rule.response} Réagis comme en direct.`
  : `Événement de live (simulation) : ${user} ${message}. ${rule.response} Réagis comme animatrice.`;
 try { const reply=await askGema(prompt); if(reply) setBot(reply); }
 catch { setBot(type==='follow'?'Bienvenue '+user+' ! Merci de rejoindre le live 💜':'Merci beaucoup '+user+' ! ✨'); state.aiStatus='Gemma 4 non connectée (réaction locale de secours)'; }
}
function bind() {
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{state.page=b.dataset.page;render();});
 $('#sound-toggle')?.addEventListener('click',()=>{state.sound=!state.sound;render();});
 $('#clear-comments')?.addEventListener('click',()=>{state.comments=[];renderComments();});
 $('#simulate-follow')?.addEventListener('click',()=>runEvent('follow'));
 $('#simulate-gift')?.addEventListener('click',()=>runEvent('gift'));
 $('#test-follow')?.addEventListener('click',()=>runEvent('follow'));
 $('#test-gift')?.addEventListener('click',()=>runEvent('gift'));
 $('#test-correct')?.addEventListener('click',()=>runEvent('correct'));
 $('#bot-joke')?.addEventListener('click',async()=>{try{const reply=await askGema('Lance une petite animation drôle et originale pour réveiller le chat. Une ou deux phrases maximum.');setBot(reply);}catch{setBot('Le chat est tellement rapide que mes circuits demandent une pause ! 🤖');}});
 $('#host-live')?.addEventListener('click',async()=>{try{await hostLive();}catch(e){setBot('Je prépare mon animation… vérifie que Gemma 4 est connectée.');}});
 $('#new-round')?.addEventListener('click',async()=>{const b=$('#new-round');b.disabled=true;b.textContent='Gemma choisit un mot…';try{await createNewRound();}catch(e){alert('Impossible de créer la manche : '+e.message);}finally{const btn=$('#new-round');if(btn){btn.disabled=false;btn.textContent='✦ Choisir un mot avec Gemma';}}});
 $('#give-hint')?.addEventListener('click',async()=>{try{await giveHint();}catch(e){setBot('Je ne peux pas générer d’indice pour le moment. Vérifie la connexion Gemma 4.');}});
 $('#voice-toggle')?.addEventListener('change',e=>{state.voiceEnabled=e.target.checked;saveSettings();if(!state.voiceEnabled && 'speechSynthesis' in window)window.speechSynthesis.cancel();});
 $('#host-auto-toggle')?.addEventListener('change',e=>{state.hostAuto=e.target.checked;saveSettings();});
 $('#voice-rate')?.addEventListener('input',e=>{state.voiceRate=Number(e.target.value);saveSettings();});
 $('#voice-test')?.addEventListener('click',()=>{state.voiceEnabled=true;saveSettings();speakText('Salut tout le monde ! Moi, c’est Gema, et je suis prête à animer le live avec vous !');});
 document.querySelectorAll('[data-rule]').forEach(el=>el.onchange=()=>{state.rules.find(r=>r.id===el.dataset.rule).enabled=el.checked;render();});
 $('#save-secret')?.addEventListener('click',()=>{const v=$('#secret-word').value.trim().toLocaleUpperCase('fr-FR');if(v){state.secret=v;state.roundActive=true;state.currentHint='';setBot('Nouveau mot secret enregistré. Que le jeu commence !');render();}});
 $('#refresh-preview')?.addEventListener('click',()=>render());
 $('#animations-toggle')?.addEventListener('change',e=>state.animations=e.target.checked);
 $('#sound-pref')?.addEventListener('change',e=>{state.sound=e.target.checked;});
 $('#anim-settings')?.addEventListener('change',e=>state.animations=e.target.checked);
 $('#auto-reply-toggle')?.addEventListener('change',e=>{state.autoReply=e.target.checked;saveSettings();});
 $('#save-api')?.addEventListener('click',()=>{state.endpoint=$('#endpoint').value.trim();state.model=$('#model').value.trim()||'gemma-4';saveSettings();$('#api-status').textContent='Configuration enregistrée.';});
 $('#test-api')?.addEventListener('click',async()=>{state.endpoint=$('#endpoint').value.trim();state.model=$('#model').value.trim()||'gemma-4';saveSettings();const status=$('#api-status');status.textContent='Test de connexion à Gemma 4…';try{const reply=await askGema('Réponds uniquement : « Gemma 4 est connectée à Gema Live Studio. »');setBot(reply);state.aiStatus='Connectée';status.textContent='Connexion réussie : Gemma 4 répond.';}catch(e){state.aiStatus='Non connectée';status.textContent='Échec de connexion : '+e.message;}});
}
render();
