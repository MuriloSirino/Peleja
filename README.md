# Peleja

Roguelike de ação com visual de xilogravura de cordel, para o Playloop. Os chefes são os últimos campeões de quem joga.
Três andares (o Sertão, a Mata e a Noite) com cinco salas cada, 16 poderes, cinco fusões e quatro heróis (Zefa, Damião, Tião e Quitéria).
Depois do terceiro chefe, a pessoa encerra ou continua na descida sem fim. No baú ficam os folhetos, as 15 proezas (que abrem heróis, poderes e fusões) e as seis Promessas (dificuldades extras).
HTML, CSS e JavaScript puros, sem build e sem bibliotecas.

## Rodar

```bash
node .dev/servidor.mjs
```

Abra `http://localhost:8080`. A página imita o Playloop, com botões de pausar, girar, som e falha do save.
No celular, na mesma rede, use o endereço do computador no lugar de `localhost`.

O `playloop.js` da raiz é de mentira e só serve para abrir o `index.html` fora do Playloop, que usa sempre o verdadeiro.
Ao criar um arquivo novo em `js/`, ponha-o também na lista `modulepreload` do `index.html`, menos o baú e o que só ele usa: eles chegam depois da abertura.

## Testar

```bash
node --test .dev/testes/*.test.mjs
```

```bash
node .dev/testes/navegador.mjs
```

```bash
npx -y -p typescript@5 tsc -p .dev/tsconfig.json
```

```bash
node .dev/testes/abertura.mjs
```

O último confere se `ready()` sai em até 8 s com internet, aparelho e save ruins; rode sozinho, sem outra carga.
O primeiro confere regras e save, o segundo abre o jogo no Chromium (precisa do Playwright) e o terceiro confere os tipos.

## Ajustar o equilíbrio

Todos os números estão em `js/regras/balanco.js`. Depois de mudar, veja o efeito com os robôs:

```bash
node .dev/robos.mjs 200
```

Referência atual, com tudo aberto: o robô iniciante chega ao primeiro chefe em 43–60% das partidas e vence os três andares em até 5%; o mediano vence em 25–28%; o bom, em 75–95%; o parado nunca chega ao primeiro chefe.
Com `--quarta`, mostra o resto: começando sem nenhuma proeza, o iniciante vence em cerca de 8% e o mediano em cerca de metade; com as seis Promessas, o bom cai para cerca de 60%; na descida sem fim ele costuma parar perto da sala 40.
Com `--fundo`, os robôs jogam também sem cada poder, para mostrar se algum virou obrigatório.

## Pastas

- `js/regras/`: o jogo sem tela nem som
- `js/desenho/`: as gravuras, feitas por código
- `js/ponte.js`: a única parte que fala com o Playloop
- `fonte/`: letras com licença livre (OFL)
- `.dev/`: servidor, robôs, testes e fotos (`node .dev/fotos.mjs pasta`)
