const formulario = document.querySelector("#formulario");
const campoOpcoes = document.querySelector("#opcoes");
const resultado = document.querySelector("#resultado");

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const opcoes = new Map();
  for (const linha of campoOpcoes.value.split("\n")) {
    const opcao = linha.trim();
    if (opcao) opcoes.set(opcao.toLocaleLowerCase("pt-BR"), opcao);
  }

  const lista = [...opcoes.values()];
  if (lista.length < 2) {
    resultado.textContent = "Escreva pelo menos duas opções diferentes.";
    campoOpcoes.focus();
    return;
  }

  const sorteada = lista[Math.floor(Math.random() * lista.length)];
  resultado.textContent = `Saiu: ${sorteada}!`;
});

document.querySelector("#sortear").disabled = false;
