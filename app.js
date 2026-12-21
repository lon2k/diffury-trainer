const $=id=>document.getElementById(id);
const modes={definitions:"Краткий ответ",proofs:"Вопрос на 2 балла"};
// Numbered results in the two-point question list (including the parameter method and two lemmas).
const numberedProofIds=new Set([1,7,8,9,10,11,13,14]);
function displayTitle(q,section){return section==="proofs"&&numberedProofIds.has(q.id)?q.title+" (номерная теорема)":q.title}
// Keep the original question numbers for ranges and the reference view.
const splitProof5 = [
  ["I", 0, 83, 544, 1836],
  ["II", 0, 557, 1103, 1836],
  ["III", 0, 1114, 1435, 1836],
  ["IV", 0, 1450, 1836, 1836],
  ["V", 1, 0, 563, 1284],
  ["VI", 1, 580, 1019, 1284],
  ["VII", 1, 1033, 1284, 1284]
].map(([roman, page, top, bottom, height], i) => ({
  id: "5." + (i + 1), originalId: 5,
  title: "Понижение порядка ДУ: вид " + roman,
  images: [BANK.proofs[4].images[page]], pages: [BANK.proofs[4].pages[page]],
  crop: [top, bottom, height]
}));
const quizProofs = BANK.proofs.flatMap(q => q.id === 5 ? splitProof5 : [q]);
function quizBank(section) { return section === "proofs" ? quizProofs : BANK[section]; }
function selected(q, a, b) { const id = q.originalId ?? q.id; return id >= a && id <= b; }
function migrateProofSession(session) {
  const old = session?.state;
  if (!old || !old.queue.includes(5) && !old.done.includes(5)) return;
  const expand = ids => ids.flatMap(id => id === 5 ? splitProof5.map(q => q.id) : [id]);
  if (old.queue[0] === 5) session.revealed = false;
  old.queue = expand(old.queue);
  old.done = expand(old.done);
}
let mode="definitions", browseMode="definitions", view="library", state=null, revealed=false, openId=null;
let sessions={}; const key="diffury-trainer-session-v2";
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function save(){try{if(state)sessions[mode]={state,revealed};localStorage.setItem(key,JSON.stringify({view,mode,browseMode,sessions}))}catch{}}
function activate(selector,data,value){document.querySelectorAll(selector).forEach(b=>{const active=b.dataset[data]===value;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))})}
function imageList(q){return q.images.map(src=>{let img=document.createElement("img");img.src=src;img.alt=(q.source||"Фрагмент исходного PDF")+" — "+q.title;if(q.crop){const [top,bottom,height]=q.crop;const span=bottom-top;img.style.aspectRatio="1530 / "+span;img.style.objectFit="cover";img.style.objectPosition="center "+(100*top/(height-span))+"%"}return img})}
// Pixel bounds of each statement in its existing answer image: [top, bottom, image height].
const statementBounds={1:[76,289,780],7:[77,184,720],8:[77,227,888],9:[77,207,447],10:[74,256,768],11:[74,311,723],13:[74,332,1113],14:[74,287,288]};
function renderProofStatement(q){
  let pane=$("proofStatement");
  if(!pane){
    pane=document.createElement("div");
    pane.id="proofStatement";
    pane.className="reading-images";
    pane.style.marginBottom="12px";
    $("question").after(pane);
  }
  const bounds=mode==="proofs"&&numberedProofIds.has(q.id)&&!revealed&&statementBounds[q.id];
  pane.hidden=!bounds;
  pane.replaceChildren();
  if(!bounds)return;
  const [top,bottom,imageHeight]=bounds;
  const height=bottom-top;
  const img=document.createElement("img");
  img.src=q.images[0];
  img.alt="Формулировка из конспекта: "+q.title;
  img.style.aspectRatio="1530 / "+height;
  img.style.objectFit="cover";
  img.style.objectPosition="center "+(100*top/(imageHeight-height))+"%";
  pane.append(img);
}
function zoom(q){$("zoomContent").replaceChildren(...imageList(q));$("zoomDialog").showModal()}
function searchForms(q,value){const s=value.trim().toLowerCase().replace(/ё/g,"е");if(!s)return true;const n=s.match(/^(?:№\s*|#\s*)?(\d+)$/);if(n)return q.id===Number(n[1]);return displayTitle(q,browseMode).toLowerCase().replace(/ё/g,"е").includes(s)}
function renderLibrary(){activate("[data-browse]","browse",browseMode);const found=BANK[browseMode].filter(q=>searchForms(q,$("search").value));$("resultsCount").textContent=found.length+" из "+BANK[browseMode].length;$("libraryList").replaceChildren();
if(!found.length){const p=document.createElement("p");p.className="empty";p.textContent="Ничего не найдено. Попробуй другое название или номер.";$("libraryList").append(p);return}
for(const q of found){const details=document.createElement("details");details.className="library-item";details.open=openId===q.id;const summary=document.createElement("summary");const num=document.createElement("span");num.className="library-number";num.textContent=q.id;const label=document.createElement("span");label.className="library-title";label.textContent=displayTitle(q,browseMode);const chevron=document.createElement("span");chevron.className="library-chevron";chevron.textContent="⌄";summary.append(num,label,chevron);details.append(summary);const answer=document.createElement("div");answer.className="library-answer";let loaded=false;function loadAnswer(){if(loaded)return;loaded=true;const source=document.createElement("div");source.className="library-source";const page=document.createElement("span");page.textContent=q.source||("Конспект · стр. "+q.pages.join(", "));const button=document.createElement("button");button.className="ghost";button.textContent="Увеличить";button.onclick=()=>zoom(q);source.append(page,button);const imgs=document.createElement("div");imgs.className="reading-images";imgs.append(...imageList(q));answer.append(source,imgs)}
details.append(answer);if(details.open)loadAnswer();details.addEventListener("toggle",()=>{if(details.open){openId=q.id;loadAnswer();for(const d of $("libraryList").querySelectorAll("details"))if(d!==details)d.open=false}else if(openId===q.id)openId=null});$("libraryList").append(details)}
}
function switchView(v){view=v;activate("[data-view]","view",v);$("libraryView").hidden=v!=="library";$("quizView").hidden=v!=="quiz";if(v==="library")renderLibrary();else if(!state)selectMode(mode);else render();save()}
function selectMode(m){if(state)sessions[mode]={state,revealed};mode=m;activate("[data-mode]","mode",m);const max=BANK[m].length;$("from").max=max;$("to").max=max;$("rangeHelp").textContent=m==="proofs"?"Номера из исходного списка. № 5 включает семь отдельных вопросов.":"Номера соответствуют исходному PDF";const old=sessions[m];if(old&&old.state){state=old.state;revealed=!!old.revealed;$("from").value=state.from;$("to").value=state.to;render();save()}else{$("from").value=1;$("to").value=Math.min(10,max);start()}}
function start(){const a=Number($("from").value),b=Number($("to").value),max=BANK[mode].length;if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b>max||a>b){$("error").textContent="Введите диапазон от 1 до "+max+"; начало не должно быть больше конца.";$("error").hidden=false;return}$("error").hidden=true;state={from:a,to:b,queue:shuffle(quizBank(mode).filter(q=>selected(q,a,b)).map(q=>q.id)),done:[],attempts:0,wrong:0};revealed=false;render();save()}
function current(){return quizBank(mode).find(q=>q.id===state.queue[0])}
function render(){const done=state.done.length,total=done+state.queue.length;$("score").textContent=done+" из "+total;$("attempts").textContent="Ответов: "+state.attempts;$("bar").style.width=(done/total*100)+"%";$("progressNote").textContent=state.wrong?"Ошибок: "+state.wrong+". Следующий вопрос выбирается случайно из всех незачтённых.":"Каждый следующий вопрос выбирается случайно из всех незачтённых.";const complete=!state.queue.length;$("study").hidden=complete;$("complete").hidden=!complete;$("catalogue").replaceChildren(...quizBank(mode).map(q=>{const li=document.createElement("li");li.value=q.originalId??q.id;li.textContent=(q.originalId?"№ "+q.id+" · ":"")+displayTitle(q,mode);li.className=state.done.includes(q.id)?"done":selected(q,state.from,state.to)?"selected":"";return li}));$("catCount").textContent="· "+quizBank(mode).length;
if(complete){$("finishText").textContent="Все "+total+" вопросов зачтены. Попыток: "+state.attempts+"; ошибок: "+state.wrong+".";$("nextRange").hidden=state.to===BANK[mode].length;return}
const q=current();$("qnumber").textContent="Вопрос № "+q.id;$("tag").textContent=modes[mode];$("question").textContent=displayTitle(q,mode);renderProofStatement(q);$("answer").hidden=!revealed;$("reveal").hidden=revealed;$("grades").hidden=!revealed;$("zoom").hidden=!revealed;$("answerBody").replaceChildren();if(revealed){$("answerBody").append(...imageList(q));$("source").textContent=q.source?("Источник: "+q.source+". Печатная запись по фотографиям."):("Источник: конспект, стр. "+q.pages.join(", ")+". Формулировки и формулы без изменений.")}
}
function reveal(){if(!state||!state.queue.length||revealed)return;revealed=true;render();save()}
function grade(ok){if(!state||!revealed||!state.queue.length)return;const id=state.queue.shift();state.attempts++;if(ok){state.done.push(id)}else{state.wrong++;state.queue.push(id)}shuffle(state.queue);revealed=false;render();save()}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>switchView(b.dataset.view));
document.querySelectorAll("[data-browse]").forEach(b=>b.onclick=()=>{browseMode=b.dataset.browse;openId=null;$("search").value="";renderLibrary();save()});
$("search").addEventListener("input",()=>{openId=null;renderLibrary()});
$("settingsForm").addEventListener("submit",e=>{e.preventDefault();start()});document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>selectMode(b.dataset.mode));
$("reveal").onclick=reveal;$("right").onclick=()=>grade(true);$("wrong").onclick=()=>grade(false);$("repeat").onclick=start;$("nextRange").onclick=()=>{const n=state.to-state.from+1;$("from").value=state.to+1;$("to").value=Math.min(BANK[mode].length,state.to+n);start()};
$("zoom").onclick=()=>{if(state&&state.queue.length)zoom(current())};$("closeZoom").onclick=()=>$("zoomDialog").close();
document.addEventListener("keydown",e=>{if(view!=="quiz"||["INPUT","TEXTAREA","BUTTON","SUMMARY"].includes(document.activeElement.tagName)||$("zoomDialog").open)return;if(e.code==="Space"&&!revealed){e.preventDefault();reveal()}else if(e.key==="1"&&revealed)grade(false);else if(e.key==="2"&&revealed)grade(true)});
$("theme").onclick=()=>{document.body.classList.toggle("dark");const dark=document.body.classList.contains("dark");$("theme").textContent=dark?"☀":"☾";try{localStorage.setItem("diffury-theme",dark?"dark":"light")}catch{}};
try{if(localStorage.getItem("diffury-theme")==="dark")$("theme").click();const old=JSON.parse(localStorage.getItem(key));if(old){sessions=old.sessions||{};migrateProofSession(sessions.proofs);mode=BANK[old.mode]?old.mode:"definitions";browseMode=BANK[old.browseMode]?old.browseMode:"definitions";view=old.view==="quiz"?"quiz":"library"}}catch{}
switchView(view);
