# Peleja

Roguelike de ação com visual de xilogravura de cordel, para o Playloop. Os chefes são os últimos campeões de quem joga.
Três andares (o Sertão, a Mata e a Noite) com cinco salas cada, 16 poderes, cinco fusões e quatro heróis (Zefa, Damião, Tião e Quitéria).
Antes de cada descida a pessoa escolhe o herói e a peleja: Mansa (sempre igual), Braba (aperta conforme a fama) ou Assombrada (já começa apertada). A fama sobe a cada sala limpa sem se ferir e desce para quem apanha.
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

```bash
node .dev/robos.mjs 30 --pelejas
```

Referência na Braba, com tudo aberto (40 partidas por robô): o iniciante chega ao primeiro chefe em 28–43% e não vence; o mediano chega em 60–93% e vence os três andares em 0–10%; o bom vence em 8–58%, conforme o herói; o parado nunca chega ao primeiro chefe.
O segundo comando compara as pelejas começando do zero (`--heroi=damiao` troca o herói, `--fundo` segue na descida sem fim). Com Zefa: na Mansa o mediano vence em cerca de 47%; na Braba o mediano fica em cerca de 7% e o bom em 73%; na Assombrada o bom fica em 37% e o mestre em 80%.
`--quarta` mede as Promessas.
Com `--fundo`, os robôs jogam também sem cada poder, para mostrar se algum virou obrigatório.

## Pastas

- `js/regras/`: o jogo sem tela nem som
- `js/desenho/`: as gravuras, feitas por código
- `js/ponte.js`: a única parte que fala com o Playloop
- `fonte/`: letras com licença livre (OFL)
- `.dev/`: servidor, robôs, testes e fotos (`node .dev/fotos.mjs pasta`)
