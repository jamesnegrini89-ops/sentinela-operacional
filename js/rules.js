(() => {
  const TYPE_LABELS={
    dados_celular:"suspeita de acesso indevido a aparelho ou dados",abordagem:"abordagem ou busca pessoal",
    atitude_suspeita:"verificação de pessoa em atitude suspeita",prisao:"prisão em flagrante",
    mandado:"cumprimento de mandado",preservacao_local:"preservação de local",apoio_area:"apoio de área",
    encerramento:"encerramento de ocorrência",homicidio:"homicídio",feminicidio:"feminicídio",
    roubo:"roubo",furto:"furto",trafico:"tráfico de drogas",drogas_consumo:"posse de drogas",
    arma_fogo:"arma de fogo ou munição",lesao_corporal:"lesão corporal",vias_fato:"vias de fato ou rixa",
    dano:"dano",ameaca_injuria:"ameaça, injúria ou difamação",perseguicao_perturbacao:"perseguição ou perturbação",
    desacato:"desacato",desobediencia:"desobediência",violencia_domestica:"violência doméstica",
    crianca_adolescente:"ocorrência envolvendo criança ou adolescente",henry_borel:"Lei Henry Borel",
    saude_mental:"emergência em saúde mental",crise_suicida:"pessoa em crise suicida",pessoa_perdida:"pessoa perdida",
    transito_danos:"acidente de trânsito com danos materiais",transito_sem_habilitacao:"direção sem habilitação",
    transito_alcool:"condução sob influência de álcool ou alteração da capacidade psicomotora",
    transito_lesao:"lesão corporal no trânsito",transito_homicidio:"homicídio culposo no trânsito",
    encontro_cadaver:"encontro de cadáver",objeto_encontrado:"objeto encontrado ou recuperado",
    animais_via:"animais em via pública",apoio_samu:"apoio ao SAMU",outros:"ocorrência policial"
  };

  const TYPE_KEYWORDS={
    dados_celular:["celular","telefone","aparelho","dados","senha","conta","informacoes","informações","acessou","clonou"],
    violencia_domestica:["esposa","companheira","marido","violencia domestica","violência doméstica","medida protetiva"],
    drogas_consumo:["posse de droga","uso pessoal","maconha","cannabis","porção","porcao"],
    trafico:["trafico","tráfico","venda de droga","balança","balanca","diversas porções","porcoes"],
    roubo:["roubo","assalto","mediante grave ameaça","subtraiu com violencia"],
    furto:["furto","subtraiu","objeto furtado","arrombamento"],
    ameaca_injuria:["ameaça","ameaca","injúria","injuria","difamação","difamacao"],
    dano:["dano","quebrou","danificou","avariou"],
    transito_danos:["colisão","colisao","acidente","danos materiais","veículo","veiculo"],
    abordagem:["abordagem","busca pessoal","fundada suspeita","revista"],
    atitude_suspeita:["atitude suspeita","suspeito na via","pessoa suspeita"],
    apoio_area:["apoio","recobrimento","policiamento em outra cidade"],
    saude_mental:["surto","saúde mental","saude mental","psiquiátrica","psiquiatrica"],
    crise_suicida:["suicídio","suicidio","tirar a própria vida","propria vida"],
    encontro_cadaver:["cadáver","cadaver","corpo sem vida"],
    objeto_encontrado:["objeto encontrado","material encontrado","objeto recuperado"]
  };

  const TYPE_QUESTIONS={
    dados_celular:[
      "Quando e em quais circunstâncias o aparelho foi emprestado?",
      "O suspeito foi identificado ou existem apenas características?",
      "Quais dados poderiam ter sido acessados e há algum indício concreto?",
      "Houve movimentação bancária, alteração de senha ou prejuízo?",
      "Quais diligências foram realizadas para localizar ou identificar o suspeito?"
    ],
    abordagem:[
      "Quais elementos objetivos existiam antes da abordagem e da busca?",
      "Onde e em que circunstâncias o abordado foi visualizado?",
      "Qual foi o resultado da identificação, consulta e busca?"
    ],
    drogas_consumo:[
      "Qual a quantidade, o acondicionamento e o local exato da localização?",
      "A substância foi descrita como semelhante ou houve constatação técnica?",
      "Quais outras circunstâncias objetivas foram observadas?"
    ],
    trafico:[
      "Quais fatos concretos indicavam comércio, entrega, guarda ou distribuição?",
      "Onde cada objeto ou porção foi localizado?",
      "Havia dinheiro, balança, comunicações ou outros elementos efetivamente constatados?"
    ],
    violencia_domestica:[
      "A vítima estava em segurança e havia risco atual?",
      "Havia lesões aparentes, armas, crianças ou descumprimento de medida protetiva?",
      "Foi necessário atendimento médico ou proteção imediata?"
    ],
    transito_danos:[
      "Foram registrados posição, danos, sinalização e condições da via?",
      "Os condutores foram identificados e apresentaram versões?",
      "Havia feridos, alteração psicomotora ou necessidade de remoção?"
    ],
    ameaca_injuria:[
      "Quais palavras, gestos ou mensagens foram relatados?",
      "Havia testemunhas ou registros digitais?",
      "A vítima manifestou temor e interesse em representação quando aplicável?"
    ],
    apoio_area:[
      "Quem solicitou o apoio, qual o período e o objetivo?",
      "Qual atividade deixou de ser realizada em razão do recobrimento?",
      "Qual foi o resultado do apoio?"
    ]
  };

  function normalize(text=""){return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();}
  function tidy(text=""){return String(text).replace(/\s+/g," ").replace(/\s+([,.;:!?])/g,"$1").trim();}
  function cap(text=""){const t=tidy(text);return t?t.charAt(0).toUpperCase()+t.slice(1):"";}
  function sentence(text=""){const t=cap(text);return t&&!/[.!?]$/.test(t)?t+".":t;}
  function safeName(value=""){
    const t=tidy(value);
    if(!t)return "o comunicante";
    if(/^sr\.?\s/i.test(t))return `o ${t}`;
    if(/^sra\.?\s/i.test(t))return `a ${t}`;
    return t;
  }
  function hasAny(text,arr){const n=normalize(text);return arr.some(k=>n.includes(normalize(k)));}
  function unique(arr){return [...new Set(arr.filter(Boolean).map(v=>tidy(v)))];}

  function detectType(text=""){
    let best="outros",score=0;
    Object.entries(TYPE_KEYWORDS).forEach(([type,keys])=>{
      const hits=keys.filter(k=>normalize(text).includes(normalize(k))).length;
      if(hits>score){best=type;score=hits;}
    });
    return best;
  }

  function classifySentences(raw=""){
    const chunks=String(raw).split(/(?<=[.!?;])\s+|\n+/).map(tidy).filter(Boolean);
    const out={reported:[],observed:[],diligences:[],result:[],measures:[],notConfirmed:[]};
    chunks.forEach(s=>{
      const n=normalize(s);
      if(/orient|encaminh|apreend|conduz|lavrad|registr/.test(n)) out.measures.push(s);
      else if(/dilig|consulta|busca|verific|pesquis|placa|contato/.test(n)) out.diligences.push(s);
      else if(/nao foi possivel|não foi possível|nao localizado|não localizado|sem exito|sem êxito/.test(n)) out.result.push(s);
      else if(/suspeit|nao possui|não possui|nao comprov|não comprov|sem comprov/.test(n)) out.notConfirmed.push(s);
      else if(/relat|inform|declar|comunic/.test(n)) out.reported.push(s);
      else out.observed.push(s);
    });
    return out;
  }

  function formalizeText(text="",type="outros"){
    let t=tidy(text);
    const replacements=[
      [/\broubou informações\b/gi,"teria acessado indevidamente informações"],
      [/\broubou dados\b/gi,"teria acessado indevidamente dados"],
      [/\bemprestou (?:o )?celular para\b/gi,"havia emprestado seu aparelho telefônico celular a"],
      [/\bfez contato com a guarnição\b/gi,"fez contato com a guarnição"],
      [/\bindivíduo\b/gi,"indivíduo"],
      [/\bnão achou\b/gi,"não foi localizado"],
      [/\bfoi atrás\b/gi,"realizou diligências"]
    ];
    replacements.forEach(([a,b])=>t=t.replace(a,b));
    if(type==="dados_celular"){
      t=t.replace(/suspeita que (?:o )?indivíduo/gi,"passou a suspeitar que o referido indivíduo");
      t=t.replace(/suspeita de que (?:o )?indivíduo/gi,"passou a suspeitar que o referido indivíduo");
    }
    return sentence(t);
  }

  function originOpening(data,type){
    const who=safeName(data.requester);
    const loc=data.location?` no local informado como ${tidy(data.location)}`:"";
    const date=data.dateTime?` em ${new Date(data.dateTime).toLocaleString("pt-BR")}`:"";
    const team=data.team?` (${tidy(data.team)})`:"";
    switch(data.serviceOrigin){
      case "contato_direto": return `Fez contato com a guarnição${team} ${who}${loc}${date}.`;
      case "acionamento": return `A guarnição${team} foi acionada para atendimento${loc}${date}.`;
      case "patrulhamento": return `Durante patrulhamento${loc}${date}, a guarnição${team} deparou-se com a situação descrita.`;
      case "apoio": return `A guarnição${team} deslocou em atendimento a solicitação de apoio${loc}${date}.`;
      case "apresentacao": return `${cap(who)} apresentou-se espontaneamente à guarnição${team}${loc}${date}.`;
      default: return `A guarnição${team} realizou atendimento referente a ${TYPE_LABELS[type]||"ocorrência policial"}${loc}${date}.`;
    }
  }

  function buildFromGuided(data,type){
    const paragraphs=[];
    paragraphs.push(originOpening(data,type));

    if(data.reportedFacts){
      const who=safeName(data.requester);
      if(type==="dados_celular"){
        paragraphs.push(`${cap(who)} relatou que ${formalizeText(data.reportedFacts,type).replace(/\.$/,"")}.`);
      }else{
        paragraphs.push(`${cap(who)} relatou que ${sentence(data.reportedFacts).replace(/\.$/,"")}.`);
      }
    }
    if(data.observedFacts) paragraphs.push(`No atendimento, a guarnição constatou que ${sentence(data.observedFacts).replace(/\.$/,"")}.`);
    if(data.objects) paragraphs.push(`Quanto aos objetos, documentos, vestígios ou materiais relacionados, foi registrado que ${sentence(data.objects).replace(/\.$/,"")}.`);
    if(data.diligences) paragraphs.push(`Foram realizadas diligências, consistentes em ${sentence(data.diligences).replace(/\.$/,"")}.`);
    if(data.diligenceResult) paragraphs.push(`Como resultado das diligências, ${sentence(data.diligenceResult).replace(/\.$/,"")}.`);
    if(data.notConfirmed) paragraphs.push(`Ressalta-se que permaneceu sem confirmação que ${sentence(data.notConfirmed).replace(/\.$/,"")}.`);
    if(data.measures) paragraphs.push(`Diante dos fatos, foram adotadas as seguintes providências e orientações: ${sentence(data.measures).replace(/\.$/,"")}.`);

    return paragraphs.map(p=>p.replace(/\.\./g,".")).join("\n\n");
  }

  function buildFromRaw(data,type){
    const raw=formalizeText(data.rawNarrative,type);
    const c=classifySentences(raw);
    const d={...data,
      reportedFacts:c.reported.join(" "),
      observedFacts:c.observed.join(" "),
      diligences:c.diligences.join(" "),
      diligenceResult:c.result.join(" "),
      measures:c.measures.join(" "),
      notConfirmed:c.notConfirmed.join(" ")
    };
    if(!d.reportedFacts && !d.observedFacts) d.reportedFacts=raw;
    return buildFromGuided(d,type);
  }

  function compactObjective(text){
    return String(text).split(/\n\s*\n/).map(tidy).filter(Boolean).join(" ");
  }

  function to500(text){
    const t=compactObjective(text);
    if(t.length<=500)return t;
    let cut=t.slice(0,497),last=cut.lastIndexOf(" ");
    if(last>430)cut=cut.slice(0,last);
    return cut.trim()+"...";
  }

  function buildHistory(data){
    const sourceText=[data.rawNarrative,data.reportedFacts,data.observedFacts,data.diligences,data.diligenceResult,data.measures].join(" ");
    const type=data.type==="auto"?detectType(sourceText):data.type;
    let text=(data.reportedFacts||data.observedFacts||data.diligences||data.measures)?buildFromGuided(data,type):buildFromRaw(data,type);
    if(data.outputMode==="objective")text=compactObjective(text);
    if(data.outputMode==="500")text=to500(text);
    return {text,type};
  }

  function collectPop(base,data,type){
    const hay=normalize([data.rawNarrative,data.reportedFacts,data.observedFacts,data.objects,data.diligences,data.measures,...data.facts].join(" "));
    return (base?.items||[]).map(item=>{
      const typeMatch=item.types?.includes(type)||item.types?.includes("*")||item.primaryType===type;
      const hits=(item.matchKeywords||item.keywords||[]).filter(k=>hay.includes(normalize(k))).length;
      let score=(typeMatch?5:0)+hits*2;
      if(data.facts.includes("busca_pessoal")&&item.popNumber==="1.2")score+=10;
      if(data.facts.includes("algemas")&&item.popNumber==="1.3")score+=10;
      if(data.facts.includes("abordagem")&&item.popNumber==="1.4")score+=8;
      if(data.facts.includes("ingresso_domicilio")&&hasAny(item.fullText||"",["edificação","domicílio"]))score+=6;
      return {item,score};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.item);
  }

  function collectLegal(legalBase,data,type){
    const hay=normalize([data.rawNarrative,data.reportedFacts,data.observedFacts,data.diligences,data.measures,...data.facts].join(" "));
    return (legalBase?.items||[]).map(item=>{
      const typeMatch=item.occurrenceTypes?.includes("*")||item.occurrenceTypes?.includes(type);
      const hits=(item.tags||[]).filter(k=>hay.includes(normalize(k))).length;
      let score=(typeMatch?2:0)+hits*3;
      if(data.facts.includes("ingresso_domicilio")&&hasAny((item.tags||[]).join(" "),["domicilio"]))score+=8;
      if(data.facts.includes("busca_pessoal")&&hasAny((item.tags||[]).join(" "),["busca pessoal"]))score+=8;
      if(data.facts.includes("algemas")&&hasAny((item.tags||[]).join(" "),["algema"]))score+=8;
      return {item,score};
    }).filter(x=>x.score>1).sort((a,b)=>b.score-a.score).slice(0,7).map(x=>x.item);
  }

  function analyze(base,legalBase,data,type){
    const pops=collectPop(base,data,type), laws=collectLegal(legalBase,data,type);
    const questions=[...(TYPE_QUESTIONS[type]||[])],procedures=[],alerts=[
      "Revise o histórico e retire qualquer frase que não corresponda a fato informado, constatado ou providência efetivamente realizada.",
      "Diferencie expressamente declarações de terceiros das constatações da guarnição."
    ];
    pops.forEach(item=>{
      questions.push(...(item.questions||[]));
      procedures.push(...(item.procedures||[]).slice(0,3));
      alerts.push(...(item.alerts||[]),...(item.avoid||[]).slice(0,2));
    });
    if(data.facts.includes("busca_pessoal")) questions.push("A motivação objetiva da fundada suspeita foi registrada antes do resultado da busca?");
    if(data.facts.includes("algemas")) questions.push("Foi registrada a situação concreta que justificou o uso de algemas?");
    if(data.facts.includes("uso_forca")) questions.push("Foram descritos necessidade, proporcionalidade, meio empregado, resultado e eventual atendimento?");
    if(data.facts.includes("ingresso_domicilio")){
      questions.push("Quais razões concretas existiam antes do ingresso e como foram registradas?");
      alerts.push("Não trate denúncia genérica ou descoberta posterior como fundamento automático para ingresso em domicílio.");
    }
    if(type==="dados_celular") alerts.push("Não afirme que houve furto, subtração ou acesso a dados sem elementos concretos; utilize linguagem de suspeita e registre a ausência de comprovação.");

    return {
      questions:unique(questions).slice(0,14),
      procedures:unique(procedures).slice(0,12),
      alerts:unique(alerts).slice(0,12),
      popReferences:pops.map(i=>`POP ${i.popNumber} — ${i.title}${i.startPage?` (p. ${i.startPage}${i.endPage&&i.endPage!==i.startPage?`-${i.endPage}`:""})`:""}`),
      legalReferences:laws.map(i=>`${i.title} (${i.number}) — ${(i.references||[]).slice(0,2).map(r=>`${r.ref}: ${r.summary}`).join(" | ")}`),
      pops,laws
    };
  }

  function buildAIPrompt(data,type,analysis,standardDraft){
    const popContext=(analysis.pops||[]).slice(0,4).map(i=>`POP ${i.popNumber} ${i.title}: ${(i.procedures||[]).slice(0,2).join(" ")}`).join("\n");
    const legalContext=(analysis.laws||[]).slice(0,4).map(i=>`${i.title}: ${(i.references||[]).slice(0,2).map(r=>r.ref+" - "+r.summary).join("; ")}`).join("\n");
    return `Você é um revisor de redação policial brasileira. Produza SOMENTE o histórico policial final, em português do Brasil, sem título, sem tópicos e sem explicações.
REGRAS OBRIGATÓRIAS:
1. Não invente nenhum fato, nome, objeto, diligência, orientação, prejuízo, autoria, prisão, apreensão ou encaminhamento.
2. Diferencie declarações de terceiros das constatações da guarnição.
3. Use linguagem técnica, impessoal, cronológica e cautelosa.
4. Para suspeitas ou fatos não comprovados, use expressões como "relatou", "teria", "passou a suspeitar" e "não foi possível confirmar".
5. Não faça enquadramento jurídico definitivo.
6. Mantenha todas as informações úteis fornecidas.
7. Não copie instruções operacionais sensíveis para o histórico; use o POP apenas para conferir o que precisa ser documentado.
8. Formato solicitado: ${data.outputMode==="500"?"até 500 caracteres":data.outputMode==="objective"?"objetivo":"completo e bem organizado"}.

TIPO IDENTIFICADO: ${TYPE_LABELS[type]||type}

FATOS INFORMADOS:
Origem do atendimento: ${data.serviceOrigin||"não informada"}
Comunicante: ${data.requester||"não informado"}
Data/hora: ${data.dateTime||"não informada"}
Local: ${data.location||"não informado"}
Relato bruto: ${data.rawNarrative||"não informado"}
Declarações: ${data.reportedFacts||"não informado"}
Constatações: ${data.observedFacts||"não informado"}
Objetos: ${data.objects||"não informado"}
Diligências: ${data.diligences||"não informado"}
Resultado: ${data.diligenceResult||"não informado"}
Providências: ${data.measures||"não informado"}
Não confirmado: ${data.notConfirmed||"não informado"}

RASCUNHO SEGURO GERADO POR REGRAS:
${standardDraft}

REFERÊNCIAS DO POP PARA CONFERÊNCIA:
${popContext||"base POP não importada"}

REFERÊNCIAS JURÍDICAS PARA CONFERÊNCIA:
${legalContext||"sem referências específicas"}

Redija agora somente o histórico final.`;
  }

  window.SentinelaRules={normalize,detectType,classifySentences,formalizeText,buildHistory,to500,analyze,buildAIPrompt,TYPE_LABELS};
})();