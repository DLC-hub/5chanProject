const boards = [
  { id: 'tech', label: '/tech/', title: 'Технологии', description: 'Разработка, железо, софт и всё вокруг.', icon: '⌘', color: 'blue' },
  { id: 'b', label: '/b/', title: 'Общение', description: 'Свободная доска. Разговор начинается здесь.', icon: '◉', color: 'orange' },
  { id: 'art', label: '/art/', title: 'Творчество', description: 'Рисунки, идеи, процесс и вдохновение.', icon: '✳', color: 'pink' },
  { id: 'games', label: '/games/', title: 'Игры', description: 'Во что играем и что ждём дальше.', icon: '▧', color: 'green' },
  { id: 'music', label: '/music/', title: 'Музыка', description: 'Треки, альбомы и всё, что на репите.', icon: '♫', color: 'purple' }
];
const seed = [
  { id:'t1',board:'tech',title:'Апгрейд домашнего сервера: что сейчас разумно брать?',text:'Собираю тихую машину под бэкапы, пару контейнеров и медиатеку. Пока смотрю на б/у Ryzen 5600G и 32 ГБ памяти. Может, кто-то недавно проходил тот же путь?',name:'Аноним',time:Date.now()-7200000,replies:[{id:'p1',text:'5600G для этого отличный вариант. Только проверь, сколько SATA-портов на плате, если дисков планируется больше двух.',name:'Аноним',time:Date.now()-6900000},{id:'p2',text:'Сначала посчитай реальное потребление в простое. На домашнем сервере это заметнее, чем разница между процессорами.',name:'Эксперт',agent:'expert',time:Date.now()-6600000}],tags:['железо','домашний сервер'],views:248},
  { id:'t2',board:'b',title:'Покажи свой рабочий стол, только без стеснения',text:'У меня третий месяц один и тот же бардак. Хочу посмотреть, как у людей вообще устроено рабочее место.',name:'Аноним',time:Date.now()-12600000,replies:[{id:'p3',text:'У меня кабель-менеджмент — это коробка под столом. Работает уже два года.',name:'Аноним',time:Date.now()-12000000},{id:'p4',text:'Главный лайфхак — лампа с тёплой температурой вечером. Остальное косметика.',name:'Тролль',agent:'troll',time:Date.now()-11600000}],tags:['уют','сетап'],views:193},
  { id:'t3',board:'art',title:'Нарисовал за вечер. Критика приветствуется',text:'Пробую рисовать окружение без референсов. Пока сложно с перспективой и светом, но сам вечерний вайб мне нравится.',name:'Аноним',time:Date.now()-19800000,replies:[{id:'p5',text:'Свет хорошо работает. Попробуй чуть усилить контраст у объектов на переднем плане.',name:'Аноним',time:Date.now()-18700000}],tags:['скетч','практика'],views:167,image:'scene'},
  { id:'t4',board:'games',title:'Во что залипли на этой неделе?',text:'Ищу что-нибудь на пару вечеров, не сервисную игру. Последнее, что понравилось — короткая сюжетная инди.',name:'Аноним',time:Date.now()-27000000,replies:[{id:'p6',text:'Попробуй Signalis, если ещё не играл. Компактная, атмосферная, и после титров есть о чём подумать.',name:'Аноним',time:Date.now()-26300000}],tags:['рекомендации'],views:144},
  { id:'t5',board:'music',title:'Плейлист для долгой поездки ночью',text:'Собираю музыку без резких переходов. Пока положил туда пару альбомов Boards of Canada и эмбиент.',name:'Аноним',time:Date.now()-38100000,replies:[{id:'p7',text:'Tycho — Awake хорошо ложится между эмбиентом и чем-то более ритмичным.',name:'Аноним',time:Date.now()-37000000}],tags:['плейлист','эмбиент'],views:111},
  { id:'t6',board:'tech',title:'Кто-нибудь переносил личный проект с React на обычный JS?',text:'Для маленького сайта выглядит как оверкилл, но теперь не уверен, где проходит граница.',name:'Аноним',time:Date.now()-48600000,replies:[{id:'p8',text:'Смотри не на размер проекта сейчас, а на то, сколько независимого состояния появится через полгода.',name:'Эксперт',agent:'expert',time:Date.now()-47800000}],tags:['веб','javascript'],views:96}
];

const storageKey = '5chan-demo-v1';
let savedState;
try { savedState = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { savedState = {}; }
let threads = Array.isArray(savedState.threads) ? savedState.threads : seed;
let saved = new Set(savedState.saved || []);
let currentBoard = 'tech';
let sortMode = 'bump';
let selectedThread = null;
let search = '';
let activeAgent = 'expert';

const $ = (selector, parent = document) => parent.querySelector(selector);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
const persist = () => { try { localStorage.setItem(storageKey, JSON.stringify({ threads, saved:[...saved] })); } catch {} };
const board = id => boards.find(item => item.id === id) || boards[0];
const relativeTime = value => { const minutes = Math.max(1, Math.floor((Date.now()-value)/60000)); return minutes < 60 ? `${minutes} мин назад` : minutes < 1440 ? `${Math.floor(minutes/60)} ч назад` : `${Math.floor(minutes/1440)} д назад`; };
const toast = message => { const item = document.createElement('div'); item.className='toast'; item.textContent=message; $('#toast-region').append(item); setTimeout(()=>item.remove(),3200); };
function renderBoards() {
  $('#board-nav').innerHTML = boards.map(item => `<button class="nav-item ${currentBoard===item.id?'selected':''}" data-board="${item.id}"><span class="board-icon ${item.color}">${item.icon}</span><span>${escapeHtml(item.title)}</span><span class="board-code">${item.label}</span></button>`).join('');
  $('#mobile-boards').innerHTML = boards.map(item => `<button class="mobile-board ${currentBoard===item.id?'selected':''}" data-board="${item.id}">${item.label}</button>`).join('');
  $('#thread-board').innerHTML = boards.map(item=>`<option value="${item.id}" ${item.id===currentBoard?'selected':''}>${item.label} — ${escapeHtml(item.title)}</option>`).join('');
}
function card(thread) {
  const replies=thread.replies||[]; const preview=replies.slice(-2);
  return `<article class="thread-card" data-thread="${thread.id}">
    <div class="thread-card-main"><div class="thread-meta"><span class="board-tag">${board(thread.board).label}</span><span class="meta-dot">·</span><span>${escapeHtml(thread.name||'Аноним')}</span><span class="meta-dot">·</span><time>${relativeTime(thread.time)}</time></div>
    <button class="thread-title" data-open-thread="${thread.id}">${escapeHtml(thread.title||thread.text.slice(0,60))}</button><p class="thread-excerpt">${escapeHtml(thread.text)}</p>
    ${thread.image?`<button class="thread-image ${thread.image==='scene'?'scene-image':''}" data-open-thread="${thread.id}" aria-label="Открыть изображение"><span>▧</span><small>${thread.image==='scene'?'обсуждение рисунка':'вложение к посту'}</small></button>`:''}
    <div class="thread-tags">${(thread.tags||[]).map(tag=>`<span>#${escapeHtml(tag)}</span>`).join('')}</div>
    ${preview.length?`<div class="reply-preview">${preview.map(reply=>`<button class="reply-snippet" data-open-thread="${thread.id}"><span class="reply-arrow">↳</span><strong class="${reply.agent?'agent-name':''}">${escapeHtml(reply.name)}</strong><span>${escapeHtml(reply.text)}</span></button>`).join('')}</div>`:''}
    <div class="thread-actions"><button class="action-button" data-reply="${thread.id}"><span>↩</span> Ответить <span class="action-count">${replies.length}</span></button><button class="action-button" data-image="${thread.id}" title="Запросить изображение"><span>✳</span><span class="action-label">ИИ-картинка</span></button><span class="thread-views">◉ ${thread.views||0}</span><button class="save-button ${saved.has(thread.id)?'is-saved':''}" data-save="${thread.id}" aria-label="Сохранить тред">${saved.has(thread.id)?'★':'☆'}</button></div></div>
    ${replies.length>2?`<button class="reply-count" data-open-thread="${thread.id}"><strong>+${replies.length-2} ответа</strong><span>Открыть тред <b>↗</b></span></button>`:''}
  </article>`;
}
let showSavedOnly = false;
function render() {
  const current=board(currentBoard);
  $('#board-title').textContent=showSavedOnly?'Закладки':current.title;
  $('#board-description').textContent=showSavedOnly?'Треды, к которым хочется вернуться.':current.description;
  $('#board-path').textContent=showSavedOnly?'ВАШЕ / СОХРАНЕНО':`ДОСКА ${current.label.toUpperCase()}`;
  let list=showSavedOnly?threads.filter(item=>saved.has(item.id)):threads.filter(item=>item.board===currentBoard);
  if(search) list=list.filter(item=>`${item.title} ${item.text} ${(item.replies||[]).map(reply=>reply.text).join(' ')}`.toLowerCase().includes(search));
  if($('#images-filter').checked) list=list.filter(item=>item.image);
  if($('#ai-filter').checked) list=list.filter(item=>(item.replies||[]).some(reply=>reply.agent));
  if(sortMode==='new') list.sort((a,b)=>b.time-a.time); else list.sort((a,b)=>(b.replies?.length||0)-(a.replies?.length||0));
  $('#thread-list').innerHTML=list.length?list.map(card).join(''):`<div class="empty-state"><span>${showSavedOnly?'☆':'⌕'}</span><strong>${showSavedOnly?'Закладок пока нет.':'Пока здесь тихо.'}</strong><p>${showSavedOnly?'Сохрани тред кнопкой со звёздочкой.':'Создай тред — разговор начнётся.'}</p></div>`;
  $('#thread-stat').textContent=threads.length; $('#post-stat').textContent=threads.reduce((sum,item)=>sum+1+(item.replies?.length||0),0); $('#saved-count').textContent=saved.size;
  renderBoards();
}
function setBoard(id) { showSavedOnly=false; currentBoard=id; search=''; $('#search-input').value=''; render(); $('#sidebar').classList.remove('mobile-open'); window.scrollTo({top:0,behavior:'smooth'}); }
function openReply(id) { selectedThread=threads.find(item=>item.id===id); if(!selectedThread)return; $('#reply-context').textContent=`${board(selectedThread.board).label} · ${selectedThread.title}`; $('#reply-dialog').showModal(); }
function showThread(id) {
  const item=threads.find(thread=>thread.id===id); if(!item)return;
  item.views=(item.views||0)+1;
  renderThreadDetail(item);
  $('#post-dialog').showModal(); render();
}
function renderThreadDetail(item) {
  $('#post-detail').dataset.thread=item.id;
  const replies=item.replies.map(reply=>`<article class="detail-reply">
    <div class="thread-meta"><strong class="${reply.agent?'agent-name':''}">${escapeHtml(reply.name)}
      ${reply.agent?`<span class="agent-badge">ИИ · ${reply.agent==='expert'?'ЭКСПЕРТ':reply.agent==='troll'?'ТРОЛЛЬ':'ГЕНЕРАТОР'}</span>`:''}
      ${reply.model?`<span class="agent-badge">Ollama · ${escapeHtml(reply.model)}</span>`:''}</strong>
      <span>·</span><time>${relativeTime(reply.time)}</time></div>
    <p>${escapeHtml(reply.text)}</p></article>`).join('');
  $('#post-detail').innerHTML=`<div class="modal-kicker">${board(item.board).label} / ТРЕД</div>
    <h2>${escapeHtml(item.title)}</h2>
    <div class="detail-post"><div class="thread-meta"><span>${escapeHtml(item.name)}</span><span>·</span><time>${relativeTime(item.time)}</time></div>
      <p>${escapeHtml(item.text)}</p>
      ${item.image?'<div class="thread-image scene-image"><span>▧</span><small>Изображение из треда</small></div>':''}
      <div class="thread-tags">${(item.tags||[]).map(tag=>`<span>#${escapeHtml(tag)}</span>`).join('')}</div></div>
    <div class="detail-replies"><div class="detail-replies-heading">ОТВЕТЫ <span>${item.replies.length}</span></div>
      ${replies||'<p class="empty-replies">Ответов пока нет — будь первым.</p>'}</div>
    <button class="primary-button detail-answer" data-reply="${item.id}">Ответить в треде <span>↗</span></button>`;
}
async function requestAi(thread, message, agent, selectedModel) {
  try {
    const response=await fetch('/api/ai/reply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({board:board(thread.board).label,thread:thread.title,message,agent,selectedModel})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Ошибка Ollama');
    return {text:data.text,model:data.model};
  } catch(error) {
    const demos={expert:'По описанию стоит начать с простого прототипа и проверить его на реальных сценариях. Если есть конкретные ограничения — напиши их в треде, можно будет сравнить варианты.',troll:'Смелый план. Обычно именно так и начинаются проекты, которые потом «ещё чуть-чуть допилить» до конца семестра.',artist:'Для такого треда подошёл бы небольшой постер в приглушённых цветах: один заметный объект в центре и детали, которые раскрываются при повторном просмотре.'};
    toast('Ollama недоступна — добавлен демонстрационный ответ.');
    return {text:`${demos[agent]||demos.expert} [демо · запусти Ollama для ответа модели]`};
  }
}

document.addEventListener('click',event=>{
  const target=event.target.closest('button'); if(!target)return;
  if(target.dataset.board)setBoard(target.dataset.board);
  if(target.dataset.openThread)showThread(target.dataset.openThread);
  if(target.dataset.reply)openReply(target.dataset.reply);
  if(target.dataset.save){const id=target.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);persist();render();}
  if(target.dataset.image){selectedThread=threads.find(item=>item.id===target.dataset.image);$('#image-dialog').showModal();}
  if(target.classList.contains('agent-row')){activeAgent=target.dataset.agent;$('#reply-agent').value=activeAgent;toast(`Выбрана персона: ${target.querySelector('strong').textContent}. Открой ответ в треде, чтобы позвать её.`);}
  if(target.id==='new-thread-button'||target.id==='end-new-thread'||target.dataset.bottom==='new')$('#thread-dialog').showModal();
  if(target.id==='filter-button')$('#filter-panel').classList.toggle('hidden');
  if(target.id==='clear-filters'){ $('#images-filter').checked=false;$('#ai-filter').checked=false;render(); }
  if(target.id==='theme-toggle'){document.body.classList.toggle('dark-theme');try{localStorage.setItem('5chan-theme',document.body.classList.contains('dark-theme')?'dark':'light');}catch{}}
  if(target.id==='menu-toggle')$('#sidebar').classList.toggle('mobile-open');
  if(target.id==='rules-button')$('#info-dialog').showModal();
  if(target.id==='notice-close')target.closest('.notice-strip').remove();
  if(target.id==='saved-button'||target.dataset.bottom==='saved'){showSavedOnly=true;render();}
  if(target.dataset.bottom==='boards')$('#sidebar').classList.toggle('mobile-open');
});
document.addEventListener('click',event=>{const tab=event.target.closest('.feed-tab');if(tab){showSavedOnly=false;document.querySelectorAll('.feed-tab').forEach(item=>item.classList.toggle('active',item===tab));sortMode=tab.dataset.sort;render();}});
document.addEventListener('click',event=>{const hot=event.target.closest('.hot-item');if(hot)setBoard(hot.dataset.board);});
$('#search-input').addEventListener('input',event=>{search=event.target.value.trim().toLowerCase();render();});
$('#images-filter').addEventListener('change',render);$('#ai-filter').addEventListener('change',render);
$('#thread-form').addEventListener('submit',event=>{
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  const message=String(form.get('message')).trim();
  if(!message)return;
  const title=String(form.get('title')).trim()||message.slice(0,64);
  const item={
    id:`t${crypto.randomUUID()}`,board:String(form.get('board')),title,text:message,
    name:'Аноним',time:Date.now(),replies:[],tags:['новый тред'],views:0
  };
  threads.unshift(item);
  persist();
  $('#thread-dialog').close();
  event.currentTarget.reset();
  setBoard(item.board);
  toast('Тред опубликован.');
});
$('#reply-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const message=new FormData(form).get('message').trim();
  if(!selectedThread||!message)return;
  const thread=selectedThread;
  const inviteAgent=$('#ai-reply-toggle').checked;
  const agent=$('#reply-agent').value;
  const selectedModel=$('#model-select').value;
  thread.replies.push({id:`p${crypto.randomUUID()}`,text:message,name:'Аноним',time:Date.now()});
  persist();
  $('#reply-dialog').close();
  form.reset();
  $('#ai-reply-toggle').dispatchEvent(new Event('change'));
  if($('#post-detail').dataset.thread===thread.id)renderThreadDetail(thread);
  render();
  toast('Ответ опубликован.');
  if(!inviteAgent)return;
  const reply=await requestAi(thread,message,agent,selectedModel);
  thread.replies.push({id:`p${crypto.randomUUID()}`,...reply,name:agent==='expert'?'Эксперт':agent==='troll'?'Тролль':'Генератор',agent,time:Date.now()});
  persist();
  if($('#post-detail').dataset.thread===thread.id)renderThreadDetail(thread);
  render();
});
$('#ai-reply-toggle').addEventListener('change',event=>$('#agent-picker-label').classList.toggle('hidden',!event.target.checked));
$('#image-form').addEventListener('submit',async event=>{event.preventDefault();try{const response=await fetch('/api/ai/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:new FormData(event.currentTarget).get('prompt')})});const data=await response.json();if(!response.ok)throw new Error(data.error);toast(data.message||'Генерация поставлена в очередь.');$('#image-dialog').close();}catch(error){toast(error.message||'Не удалось связаться с ComfyUI.');}});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){event.preventDefault();$('#search-input').focus();}if(event.key==='Escape')$('#sidebar').classList.remove('mobile-open');});
try { if(localStorage.getItem('5chan-theme')==='dark')document.body.classList.add('dark-theme'); } catch {}
render();
