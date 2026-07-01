(() => {
  const MODEL_ID="Llama-3.2-1B-Instruct-q4f16_1-MLC";
  const CDN="https://esm.run/@mlc-ai/web-llm@0.2.83";
  let engine=null,loading=false;

  function supported(){return !!navigator.gpu;}
  async function load(onProgress=()=>{}){
    if(engine)return engine;
    if(loading)throw new Error("O modelo já está sendo carregado.");
    if(!supported())throw new Error("Este navegador ou aparelho não oferece WebGPU.");
    loading=true;
    try{
      onProgress({progress:0,text:"Carregando biblioteca da IA local…"});
      const webllm=await import(CDN);
      const appConfig={...webllm.prebuiltAppConfig,cacheBackend:"cache"};
      engine=await webllm.CreateMLCEngine(MODEL_ID,{
        appConfig,
        initProgressCallback:(report)=>onProgress({
          progress:Number.isFinite(report.progress)?report.progress:0,
          text:report.text||"Carregando modelo…"
        })
      });
      onProgress({progress:1,text:"IA local pronta para uso."});
      return engine;
    }finally{loading=false;}
  }

  async function generate(prompt,onToken=()=>{}){
    if(!engine)throw new Error("Instale e carregue a IA local primeiro.");
    const chunks=await engine.chat.completions.create({
      messages:[
        {role:"system",content:"Siga estritamente as regras do usuário. Não invente fatos."},
        {role:"user",content:prompt}
      ],
      temperature:0.15,
      max_tokens:700,
      stream:true
    });
    let text="";
    for await(const chunk of chunks){
      text+=chunk.choices[0]?.delta?.content||"";
      onToken(text);
    }
    return text.trim();
  }

  window.SentinelaAI={MODEL_ID,supported,load,generate,isReady:()=>!!engine};
})();