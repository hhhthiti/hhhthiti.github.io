export function abrirBanco() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open("pokedex-de-gatos", 2);
    pedido.onupgradeneeded = () => {
      const banco = pedido.result;
      if (!banco.objectStoreNames.contains("gatos")) {
        banco.createObjectStore("gatos", { keyPath: "id", autoIncrement: true });
      }
      banco.createObjectStore("missoes", { keyPath: "dia" });
    };
    pedido.onsuccess = () => {
      pedido.result.onversionchange = () => pedido.result.close();
      resolve(pedido.result);
    };
    pedido.onblocked = () => reject(new Error("Feche outras abas da Pokédex e recarregue."));
    pedido.onerror = () => reject(pedido.error);
  });
}

export function listar(banco, tabela) {
  return new Promise((resolve, reject) => {
    const pedido = banco.transaction(tabela).objectStore(tabela).getAll();
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

export function gravar(banco, tabela, registro, editar = false) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction(tabela, "readwrite");
    const registros = transacao.objectStore(tabela);
    const pedido = editar ? registros.put(registro) : registros.add(registro);
    transacao.oncomplete = () => resolve(pedido.result);
    transacao.onabort = () => reject(pedido.error || transacao.error);
  });
}
