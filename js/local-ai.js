(() => {
  const MODEL_ID = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
  const CDN = "https://esm.run/@mlc-ai/web-llm@0.2.83";

  let webllmModule = null;
  let engine = null;
  let modelLoaded = false;
  let loadPromise = null;

  function readableError(error) {
    const message = String(error?.message || error || "Erro desconhecido.");

    if (/already been disposed|disposed|device lost|GPUDevice.*lost/i.test(message)) {
      return "O motor gráfico da IA foi encerrado pelo navegador. Recarregue a IA local e tente novamente. Se isso se repetir, use o gerador offline normal neste aparelho.";
    }

    if (/Unable to find a compatible GPU|requestAdapter|compatible GPU/i.test(message)) {
      return "Não foi encontrada uma GPU compatível com WebGPU. Ative a aceleração gráfica, atualize o driver ou use o gerador offline normal.";
    }

    if (/Model not loaded|model.*not.*loaded/i.test(message)) {
      return "O modelo ainda não está carregado. Abra a aba IA local, carregue o modelo e aguarde a confirmação.";
    }

    if (/out of memory|memory|allocation|buffer/i.test(message)) {
      return "O aparelho não possui memória gráfica suficiente para este modelo. Use o gerador offline normal ou outro aparelho.";
    }

    if (/WebGPU|GPUAdapter|navigator\.gpu/i.test(message)) {
      return "O navegador ou aparelho não oferece WebGPU compatível. Atualize o Chrome ou use o gerador offline normal.";
    }

    return message;
  }

  async function getWebLLM() {
    if (!webllmModule) {
      webllmModule = await import(CDN);
    }
    return webllmModule;
  }

  async function getAdapter() {
    if (!navigator.gpu) return null;

    try {
      return await navigator.gpu.requestAdapter({
        powerPreference: "high-performance"
      });
    } catch {
      return null;
    }
  }

  async function supported() {
    return Boolean(await getAdapter());
  }

  function forgetEngine() {
    // Não chama unload/dispose. Uma falha de GPU pode já ter descartado
    // os objetos internos; tentar descartá-los novamente causa
    // "Object has already been disposed".
    engine = null;
    modelLoaded = false;
  }

  async function createFreshEngine(onProgress = () => {}) {
    const adapter = await getAdapter();

    if (!adapter) {
      throw new Error("Unable to find a compatible GPU.");
    }

    const webllm = await getWebLLM();

    const available = webllm.prebuiltAppConfig?.model_list?.some(
      record => record.model_id === MODEL_ID
    );

    if (!available) {
      throw new Error(
        `O modelo ${MODEL_ID} não está disponível nesta versão do WebLLM.`
      );
    }

    onProgress({
      progress: 0,
      text: "Inicializando um novo motor da IA local…"
    });

    const newEngine = await webllm.CreateMLCEngine(MODEL_ID, {
      initProgressCallback: report => {
        onProgress({
          progress: Number.isFinite(report?.progress) ? report.progress : 0,
          text: report?.text || "Carregando o modelo…"
        });
      },
      logLevel: "INFO"
    });

    return newEngine;
  }

  async function load(onProgress = () => {}, forceFresh = false) {
    if (engine && modelLoaded && !forceFresh) {
      onProgress({
        progress: 1,
        text: "IA local já está carregada e pronta."
      });
      return engine;
    }

    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      try {
        if (forceFresh) forgetEngine();

        onProgress({
          progress: 0,
          text: "Carregando a biblioteca e verificando a GPU…"
        });

        const freshEngine = await createFreshEngine(onProgress);

        engine = freshEngine;
        modelLoaded = true;

        onProgress({
          progress: 1,
          text: "IA local pronta para uso."
        });

        return engine;
      } catch (error) {
        forgetEngine();
        throw new Error(readableError(error));
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  async function runCompletion(activeEngine, prompt) {
    // Geração sem streaming: reduz problemas de ciclo de vida do
    // AsyncGenerator em GPUs e drivers mais instáveis.
    const reply = await activeEngine.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "Siga estritamente as regras do usuário. Não invente fatos."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.15,
      max_tokens: 700,
      stream: false
    });

    return String(
      reply?.choices?.[0]?.message?.content || ""
    ).trim();
  }

  async function generate(prompt, onToken = () => {}) {
    if (!engine || !modelLoaded) {
      throw new Error(
        "A IA local não está pronta. Abra a aba IA local e carregue o modelo."
      );
    }

    try {
      const text = await runCompletion(engine, prompt);
      onToken(text);
      return text;
    } catch (firstError) {
      const message = String(
        firstError?.message || firstError || ""
      );

      const recoverable =
        /already been disposed|disposed|device lost|GPUDevice.*lost|Model not loaded|model.*not.*loaded/i.test(
          message
        );

      if (!recoverable) {
        throw new Error(readableError(firstError));
      }

      // A instância antiga não é reutilizada. Cria um motor inteiramente
      // novo e realiza apenas uma tentativa automática de recuperação.
      forgetEngine();
      await new Promise(resolve => setTimeout(resolve, 400));
      await load(() => {}, true);

      try {
        const text = await runCompletion(engine, prompt);
        onToken(text);
        return text;
      } catch (secondError) {
        forgetEngine();
        throw new Error(readableError(secondError));
      }
    }
  }

  window.SentinelaAI = {
    MODEL_ID,
    supported,
    load,
    generate,
    reset: forgetEngine,
    isReady: () => Boolean(engine && modelLoaded),
    status: () => ({
      hasEngine: Boolean(engine),
      modelLoaded,
      loading: Boolean(loadPromise)
    })
  };
})();