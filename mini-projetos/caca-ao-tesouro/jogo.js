const lado = 5;
const maxTentativas = 7;
const tabuleiro = document.querySelector("#tabuleiro");
const resultado = document.querySelector("#resultado");
const reiniciar = document.querySelector("#reiniciar");
const casas = [];
let tesouro;
let tentativas;

function distancia(umaCasa, outraCasa) {
  const linhas = Math.abs(Math.floor(umaCasa / lado) - Math.floor(outraCasa / lado));
  const colunas = Math.abs(umaCasa % lado - outraCasa % lado);
  return linhas + colunas;
}

function mostrarTesouro(mensagem) {
  casas[tesouro].textContent = "💎";
  casas[tesouro].classList.add("tesouro");
  casas[tesouro].setAttribute("aria-label", `Casa ${tesouro + 1}, tesouro`);
  for (const casa of casas) casa.disabled = true;
  resultado.textContent = mensagem;
  reiniciar.focus();
}

function abrirCasa(indice) {
  tentativas += 1;
  if (indice === tesouro) {
    const unidade = tentativas === 1 ? "tentativa" : "tentativas";
    mostrarTesouro(`Achou o tesouro em ${tentativas} ${unidade}!`);
    return;
  }

  const passos = distancia(indice, tesouro);
  const pista = passos <= 2 ? "Quente" : passos <= 4 ? "Morno" : "Frio";
  casas[indice].textContent = { Quente: "Q", Morno: "M", Frio: "F" }[pista];
  casas[indice].setAttribute("aria-label", `Casa ${indice + 1}, ${pista.toLowerCase()}`);
  casas[indice].disabled = true;

  const restantes = maxTentativas - tentativas;
  if (restantes === 0) {
    mostrarTesouro(`Fim de jogo! O tesouro estava na casa ${tesouro + 1}.`);
    return;
  }
  resultado.textContent = restantes === 1
    ? `${pista}! Resta 1 tentativa.`
    : `${pista}! Restam ${restantes} tentativas.`;
}

for (let indice = 0; indice < lado * lado; indice += 1) {
  const casa = document.createElement("button");
  casa.type = "button";
  casa.addEventListener("click", () => abrirCasa(indice));
  casas.push(casa);
  tabuleiro.append(casa);
}

function novoJogo() {
  tesouro = Math.floor(Math.random() * casas.length);
  tentativas = 0;
  casas.forEach((casa, indice) => {
    casa.textContent = indice + 1;
    casa.setAttribute("aria-label", `Casa ${indice + 1}`);
    casa.classList.remove("tesouro");
    casa.disabled = false;
  });
  resultado.textContent = `Restam ${maxTentativas} tentativas.`;
}

reiniciar.addEventListener("click", () => {
  novoJogo();
  casas[0].focus();
});
novoJogo();
