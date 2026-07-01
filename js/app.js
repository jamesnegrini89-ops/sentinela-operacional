(() => {
  const DEFAULT_BASE_URL="./data/base-procedimentos.json";
  const LEGAL_BASE_URL="./data/base-juridica.json";
  let currentBase=null,currentLegalBase=null,deferredInstallPrompt=null,lastAnalysis=null,lastType="outros";
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];

  function toast(message){const e=$("#toast");e.textContent=message;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2800);}
  function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}
  async function fetchJSON(url){const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw new Error(`Falha ao carregar ${url}`);return r.json();}
  function validateBase(base){if(!base||!Array.isArray(base.items))throw new Error("O arquivo não possui uma lista 'items'.");for(const i of base.items){if(!i.id)throw new Error("Há um item sem identificador.");}return true;}

  async function initBases(){
    try{
      const saved=await SentinelaDB.getSetting("procedureBase");
      currentBase=saved||await fetchJSON(DEFAULT_BASE_URL);validateBase(currentBase);renderBaseStatus();renderBaseItems();
    }catch(e){$("#baseStatus").textContent=`Erro: ${e.message}`;}
    try{currentLegalBase=await fetchJSON(LEGAL_BASE_URL);renderLawStatus();renderLaws();}
    catch(e){$("#lawList").innerHTML=`<p>Erro: ${esc(e.message)}</p>`;}
  }

  function isPopActive(){return (currentBase?.items||[]).some(i=>i.popNumber);}
  function renderBaseStatus(){
    const count=currentBase?.items?.length||0;
    $("#procedureBaseBadge").textContent=isPopActive()?`POP ativo · ${count} itens`:"Base demonstrativa";
    $("#baseStatus").innerHTML=`<strong>Base:</strong> ${esc(currentBase?.source||"não identificada")}<br><strong>Versão:</strong> ${esc(currentBase?.version||"sem versão")}<br><strong>Itens:</strong> ${count}${currentBase?.classificationNotice?`<br><strong>Aviso:</strong> ${esc(currentBase.classificationNotice)}`:""}`;
  }
  function renderBaseItems(query=""){
    const n=SentinelaRules.normalize(query),items=(currentBase?.items||[]).filter(i=>!n||SentinelaRules.normalize([i.popNumber,i.title,...(i.keywords||[]),...(i.procedures||[])].join(" ")).includes(n)).slice(0,n?30:10);
    $("#baseList").innerHTML=items.length?items.map(i=>`<details class="law-card procedure-card"><summary><strong>${i.popNumber?`POP ${esc(i.popNumber)} — `:""}${esc(i.title||i.id)}</strong><span class="law-number">${i.startPage?`p. ${i.startPage}${i.endPage&&i.endPage!==i.startPage?`-${i.endPage}`:""}`:""}</span></summary>${i.updated?`<p class="hint">${esc(i.updated)}</p>`:""}<h4>Providências</h4><ol>${(i.procedures||[]).slice(0,12).map(p=>`<li>${esc(p.replace(/^\d+\.\s*/,""))}</li>`).join("")||"<li>Sem itens estruturados.</li>"}</ol>${(i.observations||[]).length?`<h4>Observações</h4><ul>${i.observations.slice(0,10).map(p=>`<li>${esc(p.replace(/^\d+\.\s*/,""))}</li>`).join("")}</ul>`:""}${(i.avoid||[]).length?`<h4>Práticas a evitar</h4><ul class="alert-list">${i.avoid.slice(0,10).map(p=>`<li>${esc(p.replace(/^\d+\.\s*/,""))}</li>`).join("")}</ul>`:""}</details>`).join(""):"<p>Nenhum procedimento encontrado.</p>";
  }

  function renderLawStatus(){$("#lawBaseStatus").textContent=`${currentLegalBase?.items?.length||0} fontes`;}
  function renderLaws(query=""){
    const n=SentinelaRules.normalize(query),items=(currentLegalBase?.items||[]).filter(i=>!n||SentinelaRules.normalize([i.title,i.number,i.kind,...(i.tags||[]),...(i.references||[]).flatMap(r=>[r.ref,r.summary])].join(" ")).includes(n));
    $("#lawList").innerHTML=items.length?items.map(i=>`<article class="law-card"><h3>${esc(i.title)}</h3><div class="law-number">${esc(i.number)}</div><span class="law-kind">${esc(i.kind)}</span><ul class="law-reference">${(i.references||[]).map(r=>`<li><strong>${esc(r.ref)}</strong> — ${esc(r.summary)}</li>`).join("")}</ul>${(i.cautions||[]).length?`<p class="hint"><strong>Cuidado:</strong> ${esc(i.cautions.join(" "))}</p>`:""}<a class="official-link" href="${esc(i.officialUrl)}" target="_blank" rel="noopener noreferrer">Abrir fonte oficial quando online</a></article>`).join(""):"<p>Nenhuma referência encontrada.</p>";
  }

  function getData(){
    return {
      type:$("#occurrenceType").value,serviceOrigin:$("#serviceOrigin").value,requester:$("#requester").value,
      dateTime:$("#dateTime").value,location:$("#location").value,team:$("#team").value,
      rawNarrative:$("#rawNarrative").value,reportedFacts:$("#reportedFacts").value,observedFacts:$("#observedFacts").value,
      objects:$("#objects").value,diligences:$("#diligences").value,diligenceResult:$("#diligenceResult").value,
      measures:$("#measures").value,notConfirmed:$("#notConfirmed").value,outputMode:$("#outputMode").value,
      title:$("#historyTitle").value,facts:$$(".fact-check:checked").map(e=>e.value)
    };
  }
  function setList(sel,items,empty){const el=$(sel);el.innerHTML="";(items?.length?items:[empty]).forEach(v=>{const li=document.createElement("li");li.textContent=v;el.appendChild(li);});}
  function applyAnalysis(data,type,analysis){
    lastAnalysis=analysis;lastType=type;
    setList("#questionsOutput",analysis.questions,"Nenhuma pergunta adicional identificada.");
    setList("#popReferencesOutput",analysis.popReferences,"Nenhum POP específico relacionado. Importe a base local.");
    setList("#proceduresOutput",analysis.procedures,"Nenhum procedimento encontrado na base ativa.");
    setList("#legalOutput",analysis.legalReferences,"Nenhuma referência jurídica específica relacionada.");
    setList("#alertsOutput",analysis.alerts,"Nenhum alerta adicional.");
  }

  function analyzeNarrative(){
    const raw=$("#rawNarrative").value.trim();
    if(!raw)return toast("Escreva o relato rápido primeiro.");
    const detected=SentinelaRules.detectType(raw);
    if($("#occurrenceType").value==="auto")$("#occurrenceType").value=detected;
    const c=SentinelaRules.classifySentences(raw);
    if(!$("#reportedFacts").value&&c.reported.length)$("#reportedFacts").value=c.reported.join(" ");
    if(!$("#observedFacts").value&&c.observed.length)$("#observedFacts").value=c.observed.join(" ");
    if(!$("#diligences").value&&c.diligences.length)$("#diligences").value=c.diligences.join(" ");
    if(!$("#diligenceResult").value&&c.result.length)$("#diligenceResult").value=c.result.join(" ");
    if(!$("#measures").value&&c.measures.length)$("#measures").value=c.measures.join(" ");
    if(!$("#notConfirmed").value&&c.notConfirmed.length)$("#notConfirmed").value=c.notConfirmed.join(" ");
    const data=getData(),type=data.type==="auto"?detected:data.type,analysis=SentinelaRules.analyze(currentBase,currentLegalBase,data,type);
    applyAnalysis(data,type,analysis);
    $("#generationStatus").textContent=`Tipo sugerido: ${SentinelaRules.TYPE_LABELS[type]||type}. Confira os campos antes de gerar.`;
    toast("Relato analisado. Confira o preenchimento sugerido.");
  }

  function generateOffline(){
    const data=getData();
    if(!data.rawNarrative.trim()&&!data.reportedFacts.trim()&&!data.observedFacts.trim())return toast("Informe o relato rápido ou os fatos no formulário.");
    const result=SentinelaRules.buildHistory(data);
    const analysis=SentinelaRules.analyze(currentBase,currentLegalBase,data,result.type);
    $("#historyOutput").value=result.text;updateCount();applyAnalysis(data,result.type,analysis);
    $("#generationStatus").textContent=`Histórico gerado pelo assistente offline. Tipo utilizado: ${SentinelaRules.TYPE_LABELS[result.type]||result.type}.`;
    toast("Histórico completo gerado. Revise cada frase.");
  }

  async function generateAI(){
    if(!SentinelaAI.isReady()){activateTab("localai");return toast("Primeiro carregue a IA local na aba indicada.");}
    const data=getData();
    if(!data.rawNarrative.trim()&&!data.reportedFacts.trim()&&!data.observedFacts.trim())return toast("Informe os fatos antes de gerar.");
    const standard=SentinelaRules.buildHistory(data),analysis=SentinelaRules.analyze(currentBase,currentLegalBase,data,standard.type);
    applyAnalysis(data,standard.type,analysis);
    const prompt=SentinelaRules.buildAIPrompt(data,standard.type,analysis,standard.text);
    $("#historyOutput").value="";updateCount();$("#generationStatus").textContent="A IA local está redigindo. Não feche a tela.";
    $("#generateAIButton").disabled=true;
    try{
      const final=await SentinelaAI.generate(prompt,text=>{$("#historyOutput").value=text;updateCount();});
      $("#historyOutput").value=data.outputMode==="500"?SentinelaRules.to500(final):final;
      updateCount();$("#generationStatus").textContent="Texto gerado pela IA local. Faça revisão rigorosa antes de utilizar.";toast("Geração local concluída.");
    }catch(e){
      $("#generationStatus").textContent=`Falha na IA local: ${e.message}`;
      toast(`Falha: ${e.message}`);
      if(!SentinelaAI.isReady()){
        $("#installAIButton").disabled=false;
        $("#installAIButton").textContent="Recarregar IA local";
        $("#aiProgressText").textContent="O motor foi reiniciado. Recarregue a IA local antes de tentar novamente.";
      }
    }
    finally{$("#generateAIButton").disabled=false;}
  }

  function updateCount(){$("#charCount").textContent=`${$("#historyOutput").value.length} caracteres`;}
  function make500(){const t=$("#historyOutput").value.trim();if(!t)return toast("Não há texto para resumir.");$("#historyOutput").value=SentinelaRules.to500(t);updateCount();toast("Versão de até 500 caracteres criada.");}
  function clearForm(){
    $$("input[type='text'],input[type='datetime-local'],textarea").forEach(e=>e.value="");$$("input[type='checkbox']").forEach(e=>e.checked=false);
    $("#occurrenceType").value="auto";$("#serviceOrigin").value="";$("#outputMode").value="complete";$("#historyOutput").value="";updateCount();
    setList("#questionsOutput",[],"Analise o relato para receber perguntas de conferência.");setList("#popReferencesOutput",[],"Importe a base POP local para receber referências específicas.");
    setList("#proceduresOutput",[],"Os procedimentos serão selecionados conforme o relato.");setList("#legalOutput",[],"As referências jurídicas serão relacionadas conforme a ocorrência.");
    setList("#alertsOutput",[],"Não acrescente fatos, diligências ou orientações que não tenham ocorrido.");$("#generationStatus").textContent="Aguardando o relato.";
  }

  async function copyText(){const t=$("#historyOutput").value.trim();if(!t)return toast("Não há histórico para copiar.");try{await navigator.clipboard.writeText(t);}catch{$("#historyOutput").select();document.execCommand("copy");}toast("Histórico copiado.");}
  function downloadFile(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
  function exportText(){const t=$("#historyOutput").value.trim();if(!t)return toast("Não há histórico para exportar.");downloadFile("historico-sentinela-operacional.txt",t,"text/plain;charset=utf-8");}
  async function saveHistory(){
    const t=$("#historyOutput").value.trim();if(!t)return toast("Gere ou escreva um histórico antes de salvar.");
    const d=getData();await SentinelaDB.addHistory({title:d.title.trim()||`Histórico ${new Date().toLocaleDateString("pt-BR")}`,history:t,type:lastType,createdAt:new Date().toISOString(),baseVersion:currentBase?.version||"não informada"});
    await renderSaved();toast("Histórico salvo neste aparelho.");
  }
  async function renderSaved(){
    const records=(await SentinelaDB.getHistories()).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),box=$("#savedList");
    if(!records.length){box.innerHTML="<p>Nenhum histórico salvo.</p>";return;}
    box.innerHTML=records.map(r=>`<article class="saved-item"><h3>${esc(r.title)}</h3><div class="saved-meta">${new Date(r.createdAt).toLocaleString("pt-BR")} · Base ${esc(r.baseVersion)}</div><p class="saved-preview">${esc(r.history)}</p><div class="button-row"><button class="button secondary" data-act="open" data-id="${r.id}">Abrir</button><button class="button ghost" data-act="copy" data-id="${r.id}">Copiar</button><button class="button danger" data-act="delete" data-id="${r.id}">Excluir</button></div></article>`).join("");
    box.querySelectorAll("[data-act]").forEach(b=>b.onclick=async()=>{const r=records.find(x=>x.id===Number(b.dataset.id));if(!r)return;if(b.dataset.act==="open"){$("#historyOutput").value=r.history;$("#historyTitle").value=r.title;updateCount();activateTab("assistant");}if(b.dataset.act==="copy"){await navigator.clipboard.writeText(r.history);toast("Copiado.");}if(b.dataset.act==="delete"&&confirm("Excluir este histórico?")){await SentinelaDB.deleteHistory(r.id);renderSaved();}});
  }

  async function importBase(){
    const f=$("#baseFile").files[0];if(!f)return toast("Selecione o JSON da base POP.");
    try{const data=JSON.parse(await f.text());validateBase(data);await SentinelaDB.setSetting("procedureBase",data);currentBase=data;renderBaseStatus();renderBaseItems($("#baseSearch").value);toast("Base POP importada e ativada localmente.");}
    catch(e){toast(`Arquivo inválido: ${e.message}`);}
  }
  async function restoreBase(){if(!confirm("Remover a base importada deste aparelho?"))return;await SentinelaDB.deleteSetting("procedureBase");currentBase=await fetchJSON(DEFAULT_BASE_URL);renderBaseStatus();renderBaseItems();toast("Base demonstrativa restaurada.");}
  function exportBase(){if(!currentBase)return;downloadFile("base-procedimentos-ativa.json",JSON.stringify(currentBase,null,2),"application/json;charset=utf-8");}

  function activateTab(id){$$(".tab").forEach(t=>t.classList.toggle("active",t.dataset.tab===id));$$(".tab-panel").forEach(p=>p.classList.toggle("active",p.id===id));}
  function connection(){const online=navigator.onLine,e=$("#connectionBadge");e.textContent=online?"Online — funções offline disponíveis":"Offline";e.classList.toggle("offline",!online);}
  function registerSW(){if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(console.error));}
  function installPrompt(){window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;$("#installButton").hidden=false;});$("#installButton").onclick=async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;$("#installButton").hidden=true;};}

  async function checkAI(){
    const ok=await SentinelaAI.supported();
    $("#aiCompatibility").innerHTML=ok
      ?"<strong>Compatível:</strong> uma GPU WebGPU foi detectada. O modelo ainda pode falhar por memória ou driver."
      :"<strong>Não compatível:</strong> nenhuma GPU WebGPU utilizável foi encontrada. Use o gerador offline normal.";
    $("#installAIButton").disabled=!ok;
  }
  async function installAI(){
    $("#installAIButton").disabled=true;$("#aiProgress").value=0;
    try{await SentinelaAI.load(r=>{$("#aiProgress").value=Math.max(0,Math.min(1,r.progress||0));$("#aiProgressText").textContent=r.text;});$("#installAIButton").textContent="IA local carregada";$("#generationStatus").textContent="IA local pronta para gerar textos.";toast("IA local pronta.");}
    catch(e){$("#aiProgressText").textContent=`Falha: ${e.message}`;$("#installAIButton").disabled=false;toast(`Falha ao carregar IA: ${e.message}`);}
  }

  function loadExample(){
    $("#rawNarrative").value="O senhor Juarez fez contato com a guarnição e informou que emprestou seu aparelho celular para um indivíduo utilizar momentaneamente. Após receber o telefone de volta, passou a suspeitar que o indivíduo teria acessado informações armazenadas no aparelho. Foram efetuadas buscas nas proximidades e verificadas placas de veículos que o comunicante indicou como possivelmente vinculados ao suspeito, não sendo possível identificá-lo. O comunicante informou não possuir comprovação de acesso aos dados ou prejuízo financeiro e foi orientado a alterar senhas e registrar qualquer movimentação indevida.";
    $("#occurrenceType").value="dados_celular";$("#serviceOrigin").value="contato_direto";$("#requester").value="Sr. Juarez";analyzeNarrative();
  }

  function bind(){
    $$(".tab").forEach(t=>t.onclick=()=>activateTab(t.dataset.tab));
    $("#analyzeNarrativeButton").onclick=analyzeNarrative;$("#loadExampleButton").onclick=loadExample;$("#generateOfflineButton").onclick=generateOffline;$("#generateAIButton").onclick=generateAI;$("#clearButton").onclick=clearForm;
    $("#historyOutput").oninput=updateCount;$("#copyButton").onclick=copyText;$("#saveButton").onclick=saveHistory;$("#exportButton").onclick=exportText;$("#make500Button").onclick=make500;
    $("#importBaseButton").onclick=importBase;$("#restoreBaseButton").onclick=restoreBase;$("#exportBaseButton").onclick=exportBase;$("#baseSearch").oninput=e=>renderBaseItems(e.target.value);$("#lawSearch").oninput=e=>renderLaws(e.target.value);
    $("#deleteAllButton").onclick=async()=>{if(confirm("Apagar todos os históricos deste aparelho?")){await SentinelaDB.clearHistories();renderSaved();}};
    $("#installAIButton").onclick=installAI;window.addEventListener("online",connection);window.addEventListener("offline",connection);
  }

  async function init(){bind();connection();registerSW();installPrompt();await checkAI();await initBases();await renderSaved();updateCount();}
  document.addEventListener("DOMContentLoaded",init);
})();