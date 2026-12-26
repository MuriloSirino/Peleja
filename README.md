# Peleja

Roguelike de ação com visual de xilogravura de cordel, para o Playloop. Os chefes são os últimos campeões de quem joga.
Nesta etapa: dois andares (o Sertão e a Mata), cinco salas em cada, e dois heróis (Zefa e Damião).
HTML, CSS e JavaScript puros, sem build e sem bibliotecas.

## Rodar

```bash
node .dev/servidor.mjs
```

Abra `http://localhost:8080`. A página imita o Playloop, com botões de pausar, girar, som e falha do save.
No celular, na mesma rede, use o endereço do computador no lugar de `localhost`.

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

O primeiro confere regras e save, o segundo abre o jogo no Chromium (precisa do Playwright) e o terceiro confere os tipos.

## Ajustar o equilíbrio

Todos os números estão em `js/regras/balanco.js`. Depois de mudar, veja o efeito com os robôs:

```bash
node .dev/robos.mjs 200
```

Referência atual: o robô mediano chega ao primeiro chefe em cerca de 40% das partidas e à Mata em 17% e vence os dois andares em 5–9%; o bom vence em cerca de 73%; o parado nunca chega ao chefe.
Com `--fundo`, os robôs jogam também sem cada poder, para mostrar se algum virou obrigatório.

## Pastas

- `js/regras/`: o jogo sem tela nem som
- `js/desenho/`: as gravuras, feitas por código
- `js/ponte.js`: a única parte que fala com o Playloop
- `fonte/`: letras com licença livre (OFL)
- `.dev/`: servidor, robôs, testes e fotos (`node .dev/fotos.mjs pasta`)
