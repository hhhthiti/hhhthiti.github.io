"""Calculadora básica de terminal, sem dependências externas."""

import math
import operator


OPERACOES = {
    "+": operator.add,
    "-": operator.sub,
    "*": operator.mul,
    "/": operator.truediv,
}


def ler_numero(pergunta):
    numero = float(input(pergunta).strip().replace(",", "."))
    if not math.isfinite(numero):
        raise ValueError("Digite um número finito.")
    return numero


def main():
    print("Calculadora")

    while True:
        operacao = input("Escolha +, -, *, / ou S para sair: ").strip().lower()
        if operacao == "s":
            return
        if operacao not in OPERACOES:
            print("Operação inválida.")
            continue

        try:
            primeiro = ler_numero("Primeiro número: ")
            segundo = ler_numero("Segundo número: ")
            resultado = OPERACOES[operacao](primeiro, segundo)
        except ValueError:
            print("Digite números válidos, como 2 ou 2,5.")
            continue
        except ZeroDivisionError:
            print("Não dá para dividir por zero.")
            continue

        if math.isfinite(resultado):
            texto = format(resultado, ".12g").replace(".", ",")
            print(f"Resultado: {texto}")
        else:
            print("Resultado fora do intervalo da calculadora.")


if __name__ == "__main__":
    try:
        main()
    except (EOFError, KeyboardInterrupt):
        print("\nCalculadora encerrada.")
