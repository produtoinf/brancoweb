# Reels Collab — Cartão fidelidade digital DarkSheep × ClubPay

Vídeo: `video/cartao-fidelidade-darksheep-clubpay.mp4`, vertical 9:16 (1080×1920), 30 fps, 44 s, com narração, legendas na tela e efeitos sonoros.
Animação reproduzível: `video/cartao.html` (abra no navegador; clique para recomeçar).
Legendas em arquivo: `video/cartao/legendas.srt` · Narração: `video/cartao/narracao.mp3` (voz "Everton", ElevenLabs).

## Roteiro (tempos no vídeo)

| Tempo | Cena | Na tela | Narração |
|---|---|---|---|
| 0–3 s | Abertura | Logos ClubPay e DarkSheep girando uma em volta da outra, flash e "×" | — |
| 3–8 s | Abertura | "Novidade na DarkSheep!" / "Seu cartão fidelidade agora é digital." | Novidade na DarkSheep! Seu cartão fidelidade agora é digital. |
| 8–14 s | Apresentação | Logos sobem para o topo; celular entra mostrando o cartão digital | Em parceria com a ClubPay, a DarkSheep trouxe uma nova maneira de você aproveitar suas compras. |
| 14–16 s | Passo a passo | "Funciona assim:" e os números 1 a 4 | Funciona assim. |
| 16–21 s | Passo 1 | Ícone da loja + seta; o cartão é ativado no celular; destaque no cartão | Um: peça o seu cartão na loja e acesse direto pelo celular. |
| 21–26 s | Passo 2 | Ícone de sacola + seta; aviso "Compra elegível registrada"; barra avança; destaque | Dois: a cada compra elegível, ela é registrada no seu cartão. |
| 26–30 s | Passo 3 | Zoom no celular; barra "Seu progresso" enchendo; histórico de registros | Três: acompanhe o seu progresso na tela, sempre que quiser. |
| 30–37 s | Passo 4 | Botão "Resgatar recompensa" acende; toque; "Recompensa liberada! Resgate na loja, de acordo com as regras do programa." | Quatro: completou o cartão? É só resgatar a sua recompensa na loja, de acordo com as regras do programa. |
| 37–44 s | Encerramento | Logos das duas marcas; "Conheça o cartão fidelidade digital da DarkSheep." e "Peça o seu na loja!" | Conheça o cartão fidelidade digital da DarkSheep. Peça o seu na loja! |

## O que é ilustrativo e precisa ser confirmado

Não recebi telas do ClubPay nem o regulamento do programa, e não encontrei informação pública sobre ele. Por isso a interface do celular é **ilustrativa** (está escrito "IMAGENS ILUSTRATIVAS" na tela) e o vídeo não cita números, valores nem prêmios. Para deixar fiel à realidade, confirme:

1. **Telas reais do ClubPay:** prints do cartão no celular (cartão, progresso, histórico, resgate) para trocar a interface desenhada.
2. **Como o cliente pega e acessa o cartão:** é pedido na loja? Por app, link, QR Code ou carteira do celular (Apple/Google Wallet)? Precisa de cadastro?
3. **Como a compra é registrada:** QR Code no caixa, CPF/telefone, automático no pagamento?
4. **O que é uma "compra elegível":** valor mínimo, produtos, limite por dia?
5. **Como o progresso aparece:** selos/carimbos (quantos?), pontos ou barra?
6. **Qual é a recompensa e como se resgata:** o que o cliente ganha, onde e como resgata, se há prazo de validade.
7. **Nome oficial do programa** e se é "cartão fidelidade digital" mesmo.
8. **Cores oficiais:** usei as das logos enviadas (marrom #4F1803 e laranja #F07A10 da ClubPay; preto e branco da DarkSheep). Se houver manual de marca, mando ajustar.

Quando tiver essas informações, os textos dos passos ficam na lista `PASSOS` e as telas no bloco `#tela` de `video/cartao.html`; a narração pode ser gerada de novo com o texto final.

## Para publicar como Collab

- Publique pela conta da DarkSheep ou da ClubPay e convide a outra como colaboradora (Collab).
- Não há música de fundo: só narração e efeitos. Se quiserem uma música do Instagram, coloquem em volume baixo para não cobrir a voz.
- As legendas já estão gravadas no vídeo. O `.srt` serve para YouTube, TikTok ou para revisão.

## Exportar de novo

```bash
sh video/build/cartao.sh
```

(precisa de node + playwright, python3 + numpy e ffmpeg; gera `video/cartao-fidelidade-darksheep-clubpay.mp4`)
