import { gravar, listar } from "./banco.js";
import { exibirPrevia, lerComoDataUrl, prepararFoto } from "./fotos.js";

const itens = [
  { id: "novelo", nome: "Novelo de lã", icone: "🧶" },
  { id: "arranhador", nome: "Arranhador", icone: "" },
  { id: "ratinho", nome: "Ratinho de borracha", icone: "🐭" },
];

// Os índices são os rótulos do modelo padrão do ML Kit.
const alvos = [
  { titulo: "Fotografe uma xícara", dica: "Pode ser a caneca que você usa para o café.", rotulos: [315] },
  { titulo: "Fotografe um gato", dica: "Vale um gato dormindo, olhando pela janela ou fazendo arte.", rotulos: [118] },
  { titulo: "Fotografe um brinquedo", dica: "Vale um ratinho de borracha ou outro brinquedo pequeno.", rotulos: [8, 125, 138] },
  { titulo: "Fotografe uma flor", dica: "Uma flor do jardim ou do vaso já serve.", rotulos: [362] },
  { titulo: "Fotografe um sapato", dica: "Um tênis também vale. Enquadre só um par.", rotulos: [293, 343] },
  { titulo: "Fotografe um novelo de lã", dica: "Coloque o novelo em um fundo liso e chegue perto.", rotulos: [344] },
  { titulo: "Fotografe uma almofada", dica: "Escolha uma do sofá e deixe ela no centro da foto.", rotulos: [29] },
  { titulo: "Fotografe uma cadeira", dica: "Pode ser a cadeira que o gato sempre rouba.", rotulos: [92] },
  { titulo: "Fotografe uma planta", dica: "Tente pegar as folhas de perto.", rotulos: [266] },
];

const titulo = document.querySelector("#titulo-missao");
const data = document.querySelector("#data-missao");
const dica = document.querySelector("#dica-missao");
const recompensa = document.querySelector("#recompensa");
const fotoMissao = document.querySelector("#foto-missao");
const seletor = document.querySelector("#seletor-missao");
const previa = document.querySelector("#previa-missao");
const camera = document.querySelector("#camera-missao");
const arquivo = document.querySelector("#arquivo-missao");
const confirmar = document.querySelector("#confirmar-missao");
const estado = document.querySelector("#estado-missao");
const mochila = document.querySelector("#itens");
const contadorItens = document.querySelector("#contador-itens");
const visao = window.PokedexVision;

let banco;
let missaoAtual;
let pendente;
let ocupado = false;
let sequencia = 0;

function missaoDoDia(agora = new Date()) {
  const meiaNoite = new Date(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()));
  const dias = Math.floor(meiaNoite.getTime() / 86400000);
  return {
    ...alvos[(dias * 4 + 1) % alvos.length],
    dia: meiaNoite.toISOString().slice(0, 10),
    item: itens[(dias + 2) % itens.length],
    data: new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(agora),
  };
}

function exibirMochila(historico) {
  const quantidades = new Map();
  for (const registro of historico) {
    quantidades.set(registro.item, (quantidades.get(registro.item) || 0) + 1);
  }
  contadorItens.textContent = `${quantidades.size}/${itens.length}`;
  mochila.replaceChildren();

  for (const item of itens) {
    const quantidade = quantidades.get(item.id) || 0;
    const espaco = document.createElement("li");
    espaco.className = "item";
    espaco.toggleAttribute("data-liberado", quantidade > 0);
    const icone = document.createElement("span");
    icone.className = `item-icone ${item.id}`;
    icone.setAttribute("aria-hidden", "true");
    icone.textContent = item.icone;
    const nome = document.createElement("span");
    nome.className = "item-nome";
    nome.textContent = item.nome;
    const total = document.createElement("span");
    total.className = "item-quantidade";
    total.textContent = quantidade ? `×${quantidade}` : "Bloqueado";
    espaco.append(icone, nome, total);
    mochila.append(espaco);
  }
}

function exibirMissaoCompleta(missao, registro) {
  pendente = undefined;
  confirmar.hidden = true;
  seletor.hidden = true;
  exibirPrevia(previa, registro.foto);
  estado.setAttribute("data-completa", "");
  estado.textContent = `Missão cumprida! Você ganhou ${missao.item.nome.toLowerCase()}.`;
}

async function atualizarMissao(missao) {
  missaoAtual = missao;
  pendente = undefined;
  estado.removeAttribute("data-completa");
  titulo.textContent = missao.titulo;
  data.dateTime = missao.dia;
  data.textContent = missao.data;
  dica.textContent = missao.dica;
  recompensa.textContent = `Recompensa: ${missao.item.nome}`;
  fotoMissao.hidden = true;
  seletor.hidden = false;
  confirmar.hidden = true;
  exibirPrevia(previa);
  try {
    if (!banco) throw new Error("Banco indisponível");
    const historico = await listar(banco, "missoes");
    exibirMochila(historico);
    fotoMissao.hidden = false;
    const registro = historico.find(item => item.dia === missao.dia);
    if (registro) {
      exibirMissaoCompleta(missao, registro);
    } else {
      estado.textContent = visao ? "O app analisa a foto no aparelho." : "No site, confira a foto e confirme a missão.";
    }
  } catch {
    estado.textContent = "Não deu para abrir as missões. Recarregue e tente de novo.";
  }
}

async function analisarFoto(foto) {
  const imagem = await lerComoDataUrl(foto);
  const id = ++sequencia;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      visao.removeEventListener("message", receber);
      reject(new Error("Análise demorou"));
    }, 15000);
    function receber(evento) {
      const resposta = JSON.parse(evento.data);
      if (resposta.id !== id) return;
      clearTimeout(timeout);
      visao.removeEventListener("message", receber);
      if (resposta.erro) reject(new Error(resposta.erro));
      else resolve(resposta.rotulos);
    }
    visao.addEventListener("message", receber);
    visao.postMessage(JSON.stringify({ id, imagem: imagem.split(",")[1] }));
  });
}

function controlarEnvio(bloqueado) {
  ocupado = bloqueado;
  for (const controle of [camera, arquivo, confirmar]) controle.disabled = bloqueado;
}

async function concluir(missao, foto, verificada) {
  const registro = { dia: missao.dia, item: missao.item.id, foto, verificada };
  try {
    await gravar(banco, "missoes", registro);
    exibirMissaoCompleta(missao, registro);
  } catch (erro) {
    if (erro.name !== "ConstraintError") {
      confirmar.hidden = false;
      estado.textContent = "Não deu para salvar. Tente confirmar a foto outra vez.";
      return;
    }
    // Outra aba já salvou a missão deste dia.
    await atualizarMissao(missao);
    return;
  }
  try {
    exibirMochila(await listar(banco, "missoes"));
  } catch {
    estado.textContent += " Recarregue para atualizar a mochila.";
  }
}

async function receberFoto(entrada) {
  const arquivoEscolhido = entrada.files[0];
  entrada.value = "";
  if (!arquivoEscolhido || ocupado) return;
  controlarEnvio(true);
  try {
    const missao = missaoDoDia();
    if (missao.dia !== missaoAtual.dia) await atualizarMissao(missao);
    if (seletor.hidden || fotoMissao.hidden) return;
    pendente = undefined;
    confirmar.hidden = true;
    exibirPrevia(previa);
    let foto;
    try {
      foto = await prepararFoto(arquivoEscolhido, 768);
    } catch {
      estado.textContent = "Essa imagem não abriu. Tente escolher um JPG ou PNG.";
      return;
    }
    pendente = { missao, foto, verificada: false };
    exibirPrevia(previa, foto);
    if (visao) {
      estado.textContent = "Analisando foto…";
      try {
        const rotulos = await analisarFoto(foto);
        pendente.verificada = rotulos.some(rotulo =>
          missao.rotulos.includes(rotulo.indice) && rotulo.confianca >= .5
        );
      } catch {
        // A confirmação manual permite continuar se a análise estiver indisponível.
      }
      if (pendente.verificada) {
        await concluir(missao, foto, true);
        return;
      }
      estado.textContent = "O app não identificou o alvo com segurança. Tente outra foto ou confirme se ela estiver certa.";
    } else {
      estado.textContent = "Se a foto mostrar o que a missão pede, confirme para ganhar o item.";
    }
    confirmar.hidden = false;
  } finally {
    controlarEnvio(false);
  }
}

for (const entrada of [camera, arquivo]) {
  entrada.addEventListener("change", () => receberFoto(entrada));
}

confirmar.addEventListener("click", async () => {
  if (!pendente || ocupado) return;
  controlarEnvio(true);
  try {
    const { missao, foto, verificada } = pendente;
    await concluir(missao, foto, verificada);
  } finally {
    controlarEnvio(false);
  }
});

export function iniciarMissoes(bancoLocal) {
  banco = bancoLocal;
  exibirMochila([]);
  atualizarMissao(missaoDoDia());
  function acompanharVirada() {
    const missao = missaoDoDia();
    if (!ocupado && missao.dia !== missaoAtual.dia) atualizarMissao(missao);
  }
  document.addEventListener("visibilitychange", acompanharVirada);
  setInterval(acompanharVirada, 60000);
}
