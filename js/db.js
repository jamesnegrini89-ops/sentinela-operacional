(() => {
  const DB_NAME="sentinela-operacional-db", DB_VERSION=1, HISTORY_STORE="histories", SETTINGS_STORE="settings";
  function openDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{const db=request.result;
      if(!db.objectStoreNames.contains(HISTORY_STORE)){const store=db.createObjectStore(HISTORY_STORE,{keyPath:"id",autoIncrement:true});store.createIndex("createdAt","createdAt");}
      if(!db.objectStoreNames.contains(SETTINGS_STORE)){db.createObjectStore(SETTINGS_STORE,{keyPath:"key"});}
    };
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });}
  async function withStore(name,mode,action){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(name,mode),store=tx.objectStore(name),req=action(store);
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();
  });}
  window.SentinelaDB={
    addHistory:v=>withStore(HISTORY_STORE,"readwrite",s=>s.add(v)),
    getHistories:()=>withStore(HISTORY_STORE,"readonly",s=>s.getAll()),
    deleteHistory:id=>withStore(HISTORY_STORE,"readwrite",s=>s.delete(id)),
    clearHistories:()=>withStore(HISTORY_STORE,"readwrite",s=>s.clear()),
    setSetting:(key,value)=>withStore(SETTINGS_STORE,"readwrite",s=>s.put({key,value})),
    async getSetting(key){const v=await withStore(SETTINGS_STORE,"readonly",s=>s.get(key));return v?.value??null;},
    deleteSetting:key=>withStore(SETTINGS_STORE,"readwrite",s=>s.delete(key))
  };
})();