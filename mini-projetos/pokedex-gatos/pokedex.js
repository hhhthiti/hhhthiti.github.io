import { abrirBanco, gravar, listar } from "./banco.js";
import { exibirPrevia, prepararFoto } from "./fotos.js";
import { iniciarMissoes } from "./missoes.js";

const editor = document.querySelector("#editor");
const formulario = document.querySelector("#formulario");
const tituloFormulario = document.querySelector("#titulo-formulario");
const camera = document.querySelector("#camera");
const arquivo = document.querySelector("#arquivo");
const previa = document.querySelector("#previa-gato");
const campoNome = document.querySelector("#nome");
const campoDescricao = document.querySelector("#descricao");
const novo = document.querySelector("#novo");
const primeiroGato = document.querySelector("#primeiro-gato");
const salvar = document.querySelector("#salvar");
const cancelar = document.querySelector("#cancelar");
const fechar = document.querySelector("#fechar");
const aviso = document.querySelector("#aviso");
const erroGato = document.querySelector("#erro-gato");
const dicaGato = document.querySelector("#dica-gato");
const colecao = document.querySelector("#colecao");
const vazio = document.querySelector("#vazio");
const textoVazio = document.querySelector("#texto-vazio");
const contadorGatos = document.querySelector("#contador-gatos");
const fotosExibidas = [];

if (location.hostname === "appassets.androidplatform.net") {
  document.documentElement.classList.add("android");
}

let banco;
let gatoEmEdicao;

function formatarNumero(id) {
  return "#" + String(id).padStart(3, "0");
}

function abrirEditor(gato) {
  gatoEmEdicao = gato;
  formulario.reset();
  erroGato.textContent = "";
  tituloFormulario.textContent = gato ? `Editar gato ${formatarNumero(gato.id)}` : "Adicionar gato";
  campoNome.value = gato?.nome || "";
  campoDescricao.value = gato?.descricao || "";
  dicaGato.textContent = gato ? "Você pode manter a foto atual ou escolher outra." : "Tire uma foto ou escolha uma da galeria.";
  exibirPrevia(previa, gato?.foto);
  editor.showModal();
}

function exibirGatos(gatos) {
  for (const url of fotosExibidas.splice(0)) URL.revokeObjectURL(url);
  colecao.replaceChildren();
  contadorGatos.textContent = gatos.length === 1 ? "1 ficha" : `${gatos.length} fichas`;
  textoVazio.textContent = "Ainda não tem nenhum gato por aqui.";
  primeiroGato.hidden = false;
  vazio.hidden = gatos.length > 0;

  for (const gato of gatos) {
    const ficha = document.createElement("article");
    ficha.className = "gato";
    const dados = document.createElement("div");
    dados.className = "gato-dados";
    const numero = document.createElement("span");
    numero.className = "numero";
    numero.textContent = formatarNumero(gato.id);
    const titulo = document.createElement("h3");
    titulo.textContent = gato.nome || "Gato sem nome";
    const foto = document.createElement("img");
    foto.loading = "lazy";
    foto.src = URL.createObjectURL(gato.foto);
    fotosExibidas.push(foto.src);
    foto.alt = gato.nome ? `Foto de ${gato.nome}` : "Foto do gato";
    const descricao = document.createElement("p");
    descricao.textContent = gato.descricao;
    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "botao discreto";
    editar.textContent = "Editar ficha";
    editar.setAttribute("aria-label", `Editar ficha ${formatarNumero(gato.id)}`);
    editar.addEventListener("click", () => abrirEditor(gato));
    dados.append(numero, titulo, descricao, editar);
    ficha.append(foto, dados);
    colecao.append(ficha);
  }
}

for (const entrada of [camera, arquivo]) {
  entrada.addEventListener("change", () => {
    const foto = entrada.files[0];
    if (!foto) return;
    (entrada === camera ? arquivo : camera).value = "";
    erroGato.textContent = "";
    exibirPrevia(previa, foto);
  });
}

novo.addEventListener("click", () => abrirEditor());
primeiroGato.addEventListener("click", () => abrirEditor());
cancelar.addEventListener("click", () => editor.close());
fechar.addEventListener("click", () => editor.close());
editor.addEventListener("close", () => exibirPrevia(previa));
editor.addEventListener("cancel", evento => {
  if (salvar.disabled) evento.preventDefault();
});

formulario.addEventListener("submit", async evento => {
  evento.preventDefault();
  if (salvar.disabled) return;
  const novoArquivo = camera.files[0] || arquivo.files[0];
  const ficha = {
    ...gatoEmEdicao,
    nome: campoNome.value.trim(),
    descricao: campoDescricao.value.trim(),
  };

  if (!ficha.descricao || (!novoArquivo && !ficha.foto)) {
    erroGato.textContent = "Adicione uma foto e escreva uma descrição.";
    return;
  }

  const controles = [salvar, cancelar, fechar, camera, arquivo, campoNome, campoDescricao];
  controles.forEach(controle => { controle.disabled = true; });
  try {
    if (novoArquivo) {
      try {
        ficha.foto = await prepararFoto(novoArquivo, 1440);
      } catch {
        erroGato.textContent = "Essa imagem não abriu. Tente escolher um JPG ou PNG.";
        return;
      }
    }
    let id;
    try {
      id = await gravar(banco, "gatos", ficha, Boolean(ficha.id));
    } catch {
      erroGato.textContent = "Não deu para salvar a ficha. Tente novamente.";
      return;
    }
    editor.close();
    aviso.textContent = `Ficha ${formatarNumero(id)} salva.`;
    try {
      exibirGatos(await listar(banco, "gatos"));
      const fichaSalva = colecao.querySelector(`[aria-label="Editar ficha ${formatarNumero(id)}"]`);
      fichaSalva?.focus({ preventScroll: true });
    } catch {
      aviso.textContent += " Recarregue para atualizar o catálogo.";
    }
  } finally {
    controles.forEach(controle => { controle.disabled = false; });
  }
});

async function iniciar() {
  try {
    banco = await abrirBanco();
    exibirGatos(await listar(banco, "gatos"));
    novo.disabled = false;
  } catch (erro) {
    textoVazio.textContent = erro.message === "Feche outras abas da Pokédex e recarregue."
      ? erro.message
      : "Não deu para abrir o catálogo neste aparelho.";
  }
  iniciarMissoes(banco);
}

iniciar();
