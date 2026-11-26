const formulario = document.querySelector("#formulario");
const tituloFormulario = document.querySelector("#titulo-formulario");
const camera = document.querySelector("#camera");
const arquivo = document.querySelector("#arquivo");
const campoNome = document.querySelector("#nome");
const campoDescricao = document.querySelector("#descricao");
const salvar = document.querySelector("#salvar");
const cancelar = document.querySelector("#cancelar");
const aviso = document.querySelector("#aviso");
const colecao = document.querySelector("#colecao");
const vazio = document.querySelector("#vazio");
const fotosExibidas = [];

let banco;
let gatoEmEdicao;

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open("pokedex-de-gatos", 1);
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore("gatos", { keyPath: "id", autoIncrement: true });
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function listarGatos() {
  return new Promise((resolve, reject) => {
    const pedido = banco.transaction("gatos").objectStore("gatos").getAll();
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function gravarGato(gato) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction("gatos", "readwrite");
    const gatos = transacao.objectStore("gatos");
    const pedido = gato.id ? gatos.put(gato) : gatos.add(gato);
    transacao.oncomplete = () => resolve(pedido.result);
    transacao.onabort = () => reject(transacao.error);
  });
}

function formatarNumero(id) {
  return "#" + String(id).padStart(3, "0");
}

function editarGato(gato) {
  if (salvar.disabled) return;
  gatoEmEdicao = gato;
  formulario.reset();
  tituloFormulario.textContent = `Editar gato ${formatarNumero(gato.id)}`;
  campoNome.value = gato.nome;
  campoDescricao.value = gato.descricao;
  cancelar.hidden = false;
  aviso.textContent = "A foto atual será mantida se você deixar os campos de foto em branco.";
  campoNome.focus();
}

function encerrarEdicao() {
  gatoEmEdicao = undefined;
  formulario.reset();
  tituloFormulario.textContent = "Adicionar gato";
  cancelar.hidden = true;
}

function exibirGatos(gatos) {
  for (const url of fotosExibidas.splice(0)) {
    URL.revokeObjectURL(url);
  }
  colecao.replaceChildren();
  vazio.textContent = "Ainda não tem nenhum gato por aqui.";
  vazio.hidden = gatos.length > 0;

  for (const gato of gatos) {
    const ficha = document.createElement("article");
    ficha.className = "gato";
    const titulo = document.createElement("h3");
    titulo.textContent = `${formatarNumero(gato.id)} · ${gato.nome || "Gato sem nome"}`;
    const foto = document.createElement("img");
    foto.loading = "lazy";
    foto.src = URL.createObjectURL(gato.foto);
    fotosExibidas.push(foto.src);
    foto.alt = gato.nome ? `Foto de ${gato.nome}` : "Foto do gato";
    const descricao = document.createElement("p");
    descricao.textContent = gato.descricao;
    const editar = document.createElement("button");
    editar.type = "button";
    editar.textContent = "Editar ficha";
    editar.setAttribute("aria-label", `Editar ficha ${formatarNumero(gato.id)}`);
    editar.addEventListener("click", () => editarGato(gato));
    ficha.append(titulo, foto, descricao, editar);
    colecao.append(ficha);
  }
}

async function validarFoto(foto) {
  const url = URL.createObjectURL(foto);
  try {
    const imagem = new Image();
    imagem.src = url;
    await imagem.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
}

camera.addEventListener("change", () => {
  if (camera.files.length) arquivo.value = "";
});

arquivo.addEventListener("change", () => {
  if (arquivo.files.length) camera.value = "";
});

cancelar.addEventListener("click", () => {
  encerrarEdicao();
  aviso.textContent = "Edição cancelada.";
  campoNome.focus();
});

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const novoArquivo = camera.files[0] || arquivo.files[0];
  const ficha = {
    ...gatoEmEdicao,
    nome: campoNome.value.trim(),
    descricao: campoDescricao.value.trim(),
    foto: novoArquivo || gatoEmEdicao?.foto,
  };

  if (!ficha.descricao || !ficha.foto) {
    aviso.textContent = "Adicione uma foto e escreva uma descrição.";
    return;
  }

  salvar.disabled = true;
  cancelar.disabled = true;
  try {
    if (novoArquivo) {
      try {
        await validarFoto(novoArquivo);
      } catch {
        aviso.textContent = "Essa foto não abriu. Tente uma imagem em formato JPG ou PNG.";
        return;
      }
    }

    let id;
    try {
      id = await gravarGato(ficha);
    } catch {
      aviso.textContent = "Não deu para salvar a ficha neste navegador. Tente novamente.";
      return;
    }

    encerrarEdicao();
    aviso.textContent = `Ficha ${formatarNumero(id)} salva.`;
    try {
      exibirGatos(await listarGatos());
    } catch {
      aviso.textContent += " Recarregue a página para atualizar a lista.";
    }
  } finally {
    salvar.disabled = false;
    cancelar.disabled = false;
  }
});

async function iniciar() {
  try {
    banco = await abrirBanco();
    exibirGatos(await listarGatos());
    salvar.disabled = false;
  } catch {
    vazio.textContent = "Não foi possível abrir o catálogo neste navegador.";
  }
}

iniciar();
