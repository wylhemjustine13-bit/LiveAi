import './style.css';

const state = {
  page: 'comments',
  comments: [
    {user:'LunaLive', text:'Coucou Gema !', time:'19:02', type:'chat'},
    {user:'Maxime971', text:'On joue à quoi ce soir ?', time:'19:02', type:'chat'},
    {user:'Naya', text:'Je pense avoir trouvé 👀', time:'19:03', type:'chat'},
    {user:'TikTok', text:'Maxime971 vient de s’abonner', time:'19:03', type:'follow'}
  ],
  rules: [
    {id:'follow', icon:'＋', name:'Nouvel abonnement', detail:'Gema accueille la personne et la remercie.', enabled:true, response:'Souhaite la bienvenue au nouvel abonné avec énergie.'},
    {id:'gift', icon:'✦', name:'Cadeau reçu', detail:'Gema réagit au cadeau reçu.', enabled:true, response:'Remercie la personne pour son cadeau.'},
    {id:'correct', icon:'✓', name:'Bonne réponse', detail:'Gema célèbre la découverte du mot secret.', enabled:true, response:'Félicite le gagnant et célèbre la découverte.'},
    {id:'wrong', icon:'?', name:'Mauvaise réponse', detail:'Gema taquine gentiment le participant.', enabled:true, response:'Réponds avec humour à une proposition incorrecte.'}
  ],
  secret:'PAPILLON',
  sound:true,
  animations:true,
  endpoint:'http://127.0.0.1:1234/v1/chat/completions',
  model:'gemma',
  bot:'Salut le chat ! Je suis Gema 🤖 On va bien s’amuser ce soir.',
  botBusy:false,
  soundContext:null
};

const $ = (s) => document.querySelector(s);
const escapeHtml = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const timeNow = () => new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const icons = {comments:'☷',actions:'⌘',visual:'▣',settings:'⚙'};

function addComment(user,text,type='chat') {
  state.comments.push({user,text,time:timeNow(),type});
  if(state.comments.length>80) state.comments.shift();
  renderComments();
  if(type==='chat') checkGuess(user,text);
}
function renderComments() {
  const el=$('#comment-list'); if(!el) return;
  el.innerHTML=state.comments.map(c=>`<div class="comment"><div class="avatar">${escapeHtml(c.user.slice(0,1).toUpperCase())}</div><div class="comment-body"><div class="comment-meta"><b>${escapeHtml(c.user)}</b><span>${c.time}</span></div><p class="${c.type==='follow'?'event-text':''}">${escapeHtml(c.text)}</p></div></div>`).join('');
  el.scrollTop=el.scrollHeight;
  $('#comment-count').textContent=state.comments.length;
}
function setBot(text) {
  state.bot=text; const el=$('#bot-line'); if(el) el.textContent=text;
  const overlay=$('#overlay-bot'); if(overlay) overlay.textContent=text;
  if(state.sound) playBeep();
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
  const guess=text.trim().toLocaleUpperCase('fr-FR').replace(/[^A-ZÀ-Ü]/g,'');
  if(guess && guess===state.secret && state.rules.find(r=>r.id==='correct')?.enabled) {
    setBot('🎉 INCROYABLE ! '+user+' a trouvé le mot secret : '+state.secret+' !');
    addComment('Gema','🎉 Bravo '+user+' ! Tu as trouvé !','bot');
  } else if(text.trim().length>2 && Math.random()>.65 && state.rules.find(r=>r.id==='wrong')?.enabled) {
    setBot(['Pas mal essayé… mais non 😏','Le chat chauffe, mais ce n’est pas encore ça !','Hmm… Gema garde le mystère 🤖'][Math.floor(Math.random()*3)]);
  }
}
function nav() {
  return `<aside class="sidebar"><div class="brand"><div class="brand-mark">G</div><div><b>gema</b><small>LIVE STUDIO</small></div></div><div class="live-pill"><i></i> STUDIO HORS LIGNE</div><div class="nav-label">ESPACE LIVE</div>
  ${[['comments','Commentaires','☷'],['actions','Actions & règles','⌘'],['visual','Visuel du live','▣']].map(([id,label,ico])=>`<button class="nav-item ${state.page===id?'active':''}" data-page="${id}"><span>${ico}</span>${label}</button>`).join('')}
  <div class="sidebar-bottom"><button class="nav-item ${state.page==='settings'?'active':''}" data-page="settings"><span>⚙</span>Configuration</button><div class="profile"><div class="avatar bot-avatar">G</div><div><b>Gema AI</b><small>Assistant local</small></div><span class="dot"></span></div></div></aside>`;
}
function header(title,desc) {
  return `<header class="topbar"><div><div class="eyebrow">GEMA LIVE STUDIO / ${title.toUpperCase()}</div><h1>${title}</h1><p>${desc}</p></div><div class="top-actions"><span class="connection"><i></i> Mode simulation</span><button class="icon-btn" id="sound-toggle" title="Son">${state.sound?'♫':'♩'}</button></div></header>`;
}
function commentsPage() {
 return `${header('Commentaires','Lis et surveille les échanges de ton live en temps réel.') }<section class="stats"><div class="stat"><span>COMMENTAIRES REÇUS</span><b id="comment-count">${state.comments.length}</b><small>Depuis le lancement du test</small></div><div class="stat"><span>ÉTAT DE GEMA</span><b class="green-text">Disponible</b><small>En attente d’interactions</small></div><div class="stat"><span>CONNEXION TIKTOK</span><b>Simulation</b><small>Le connecteur live sera ajouté ensuite</small></div></section>
 <div class="content-grid"><section class="panel chat-panel"><div class="panel-head"><div><h2>Flux des commentaires</h2><p>Les messages apparaissent ici automatiquement.</p></div><span class="live-tag">● TEST</span></div><div id="comment-list" class="comment-list"></div><div class="panel-foot"><span>Flux de démonstration</span><button class="text-btn" id="clear-comments">Effacer</button></div></section>
 <section class="panel bot-panel"><div class="panel-head"><div><h2>Gema</h2><p>Réactions de ton assistant</p></div><span class="bot-status">● ACTIF</span></div><div class="robot">G</div><div class="bot-bubble" id="bot-line">${escapeHtml(state.bot)}</div><button class="primary-btn full" id="bot-joke">✦ Demander une animation</button><button class="secondary-btn full" id="simulate-follow">＋ Simuler un abonnement</button><button class="secondary-btn full" id="simulate-gift">✧ Simuler un cadeau</button></section></div>`;
}
function actionsPage() {
 return `${header('Actions & règles','Définis comment Gema réagit aux événements du live.') }<div class="section-intro"><div><h2>Comportements automatiques</h2><p>Active ou désactive chaque réaction. Les réglages sont conservés sur cet ordinateur.</p></div><span class="counter">${state.rules.filter(r=>r.enabled).length} / ${state.rules.length} actifs</span></div><div class="rules-list">${state.rules.map(r=>`<div class="rule-card"><div class="rule-icon">${r.icon}</div><div class="rule-copy"><b>${r.name}</b><p>${r.detail}</p><small>Réaction : ${r.response}</small></div><label class="switch"><input type="checkbox" data-rule="${r.id}" ${r.enabled?'checked':''}><span></span></label></div>`).join('')}</div><section class="panel test-panel"><div><h2>Tester un événement</h2><p>Déclenche une simulation pour vérifier la réaction de Gema.</p></div><div class="button-row"><button class="secondary-btn" id="test-follow">＋ Abonnement</button><button class="secondary-btn" id="test-gift">✧ Cadeau</button><button class="secondary-btn" id="test-correct">✓ Bonne réponse</button></div></section>`;
}
function visualPage() {
 return `${header('Visuel du live','Prévisualise le mini-chat et le jeu que les spectateurs verront.') }<div class="visual-layout"><section class="panel visual-preview"><div class="panel-head"><div><h2>Aperçu de l’overlay</h2><p>Fenêtre visuelle destinée à OBS ou TikTok Live Studio.</p></div><span class="live-tag">APERÇU</span></div><div class="stream-stage"><div class="stage-top"><span class="stage-brand">GEMA <i>LIVE</i></span><span class="stage-live">● EN DIRECT (APERÇU)</span></div><div class="game-card"><span class="game-kicker">LE MOT MYSTÈRE</span><div class="mystery-word">${[...state.secret].map(()=>'<span>_</span>').join(' ')}</div><p>Écrivez vos propositions dans le chat !</p><div class="hint">Un indice arrive bientôt…</div></div><div class="overlay-chat"><b>CHAT DU LIVE</b>${state.comments.slice(-4).map(c=>`<p><strong>${escapeHtml(c.user)} :</strong> ${escapeHtml(c.text)}</p>`).join('')}</div><div class="overlay-bot"><div class="mini-robot">G</div><span id="overlay-bot">${escapeHtml(state.bot)}</span></div></div><div class="panel-foot"><span>Zone de prévisualisation — pas encore une source OBS active</span><button class="text-btn" id="refresh-preview">Actualiser</button></div></section><section class="panel visual-settings"><h2>Jeu de devinettes</h2><label class="field-label">Mot secret (visible uniquement dans le studio)</label><input id="secret-word" class="text-input" value="${escapeHtml(state.secret)}" maxlength="24"><button class="primary-btn full" id="save-secret">Enregistrer le mot</button><div class="divider"></div><label class="check-line"><input id="animations-toggle" type="checkbox" ${state.animations?'checked':''}> Animations de Gema</label><p class="muted">Les spectateurs voient les messages et animations dans l’overlay. Le champ de saisie est volontairement absent : les spectateurs écrivent dans TikTok.</p></section></div>`;
}
function settingsPage() {
 return `${header('Configuration','Configure Gema et les options de ton studio.') }<section class="panel settings-panel"><div class="settings-heading"><div class="settings-icon">✦</div><div><h2>Connexion au modèle local</h2><p>API compatible OpenAI (par exemple llama.cpp server ou LM Studio).</p></div></div><label class="field-label">Adresse de l’API</label><input id="endpoint" class="text-input" value="${escapeHtml(state.endpoint)}"><label class="field-label">Nom du modèle</label><input id="model" class="text-input" value="${escapeHtml(state.model)}"><div class="button-row"><button class="primary-btn" id="save-api">Enregistrer</button><button class="secondary-btn" id="test-api">Tester Gema</button></div><p id="api-status" class="muted">Le modèle doit exposer une API locale compatible avec /v1/chat/completions.</p><div class="divider"></div><h2>Préférences du studio</h2><label class="check-line"><input id="sound-toggle" type="checkbox" ${state.sound?'checked':''}> Sons des réactions</label><label class="check-line"><input id="anim-settings" type="checkbox" ${state.animations?'checked':''}> Animations visuelles</label></section><section class="panel note-panel"><h2>À propos de la connexion TikTok</h2><p>Cette première version fonctionne en simulation. La lecture des vrais commentaires, abonnements et cadeaux nécessite encore un connecteur TikTok compatible. Aucun faux événement ne sera présenté comme un événement réel.</p></section>`;
}
function render() {
 $('#app').innerHTML=nav()+`<main class="main">${state.page==='comments'?commentsPage():state.page==='actions'?actionsPage():state.page==='visual'?visualPage():settingsPage()}</main>`;
 renderComments(); bind();
}
function simulate(type) {
 const map={follow:['NouveauViewer','vient de s’abonner','follow'],gift:['Maya971','a envoyé un cadeau ✨','gift'],correct:['LunaLive',state.secret,'chat']};
 const [u,t,k]=map[type]; addComment(u,t,k);
 if(type==='follow' && state.rules.find(r=>r.id==='follow')?.enabled) setBot('Bienvenue '+u+' ! Merci de rejoindre le live 💜');
 if(type==='gift' && state.rules.find(r=>r.id==='gift')?.enabled) setBot('Merci beaucoup '+u+' pour ton cadeau ! ✨');
 if(type==='correct') checkGuess(u,t);
}
function bind() {
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{state.page=b.dataset.page;render();});
 $('#sound-toggle')?.addEventListener('click',()=>{state.sound=!state.sound;render();});
 $('#clear-comments')?.addEventListener('click',()=>{state.comments=[];renderComments();});
 $('#simulate-follow')?.addEventListener('click',()=>simulate('follow'));
 $('#simulate-gift')?.addEventListener('click',()=>simulate('gift'));
 $('#test-follow')?.addEventListener('click',()=>simulate('follow'));
 $('#test-gift')?.addEventListener('click',()=>simulate('gift'));
 $('#test-correct')?.addEventListener('click',()=>simulate('correct'));
 $('#bot-joke')?.addEventListener('click',()=>setBot(['Le chat est tellement rapide que même mes circuits demandent une pause ! 🤖','J’ai un indice… mais je l’ai oublié dans le cloud. ☁️','Attention, je surveille vos propositions avec mes grands yeux numériques 👀'][Math.floor(Math.random()*3)]));
 document.querySelectorAll('[data-rule]').forEach(el=>el.onchange=()=>{state.rules.find(r=>r.id===el.dataset.rule).enabled=el.checked;render();});
 $('#save-secret')?.addEventListener('click',()=>{const v=$('#secret-word').value.trim().toLocaleUpperCase('fr-FR');if(v){state.secret=v;setBot('Nouveau mot secret enregistré. Que le jeu commence !');render();}});
 $('#refresh-preview')?.addEventListener('click',()=>render());
 $('#animations-toggle')?.addEventListener('change',e=>state.animations=e.target.checked);
 $('#sound-toggle')?.addEventListener('change',e=>state.sound=e.target.checked);
 $('#anim-settings')?.addEventListener('change',e=>state.animations=e.target.checked);
 $('#save-api')?.addEventListener('click',()=>{state.endpoint=$('#endpoint').value.trim();state.model=$('#model').value.trim();$('#api-status').textContent='Configuration enregistrée.';});
 $('#test-api')?.addEventListener('click',async()=>{state.endpoint=$('#endpoint').value.trim();state.model=$('#model').value.trim();const status=$('#api-status');status.textContent='Connexion à Gema…';try{const reply=await window.gema.chat({endpoint:state.endpoint,model:state.model,prompt:'Présente-toi en une phrase aux spectateurs de mon live.'});setBot(reply);status.textContent='Connexion réussie. Gema répond correctement.';}catch(e){status.textContent='Échec : '+e.message;}});
}
render();
