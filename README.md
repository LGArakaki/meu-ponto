# ⏱️ Meu Ponto

Cartão de ponto pessoal em formato de app (PWA): registre entrada e saída, desconte intervalos automaticamente, acompanhe as horas do mês e veja uma **estimativa** do que você tem a receber.

**Abrir o app:** https://lgarakaki.github.io/meu-ponto/

> Ferramenta de apoio pessoal. Os valores são **estimativas** e não substituem o registro oficial do empregador nem o cálculo da folha de pagamento. Confira com o seu holerite.

## Recursos

- **Tela inicial enxuta:** ícones, botão **+** para registros manuais e menu lateral com os relatórios e exportações
- **Ponto com um toque:** registrar entrada e saída, nos turnos **dia** ou **noite**, inclusive quando o turno passa da meia-noite
- **Intervalos automáticos:** defina o início e o fim de cada intervalo por turno; eles são descontados das horas trabalhadas
- **Resumo do mês:** horas trabalhadas, dias trabalhados e lista de registros, com navegação entre os meses
- **Registros manuais:** adicionar, corrigir ou excluir, com observação em cada registro
- **Mais de um emprego:** cada emprego tem os próprios turnos, intervalos, valores e registros, e você alterna entre eles com um toque
- **Valores e adicionais:** valor da hora, hora extra, sábado, domingo, adicional noturno, bônus por hora e bônus mensal, sempre **brutos** (antes dos descontos)
- **Regra dos adicionais:** escolha entre **somar** os percentuais ou usar **só o maior** quando mais de um adicional coincide
- **Relatório de horas:** por mês, ano, últimos 7 ou 30 dias ou datas personalizadas, para um emprego ou todos, com tabela na tela, PDF e CSV
- **Dia de fechamento por emprego:** o “mês” de cada emprego pode terminar em qualquer dia (por exemplo, dia 20), e o calendário, os totais e os relatórios seguem esse período
- **Fechamento mensal:** congela os valores do período e trava os registros dele, até você reabrir
- **Metas:** meta de valor bruto ou de horas, com barra de progresso, projeção simples e limite de horas do mês
- **Histórico de pagamentos:** registre o que você recebeu em cada mês e compare com a estimativa bruta
- **Gráficos:** horas por dia, horas por mês e previsto × recebido nos últimos 12 meses
- **Aviso de ponto aberto:** ao abrir o app, ele avisa se a saída não foi registrada depois do tempo que você definir
- **Aparência:** tema claro, escuro ou automático, cor de destaque e tamanho da letra
- **PDF do mês:** calendário com os horários de cada dia, totais, cards de valores previstos e observações
- **Exportar CSV** do mês, que abre no Google Planilhas
- **Backup e restauração** dos dados
- **Saudação e nome:** “Bom dia”, “Boa tarde” ou “Boa noite” conforme o horário do celular
- Funciona **offline** depois do primeiro carregamento

## Como usar

1. Toque na **engrenagem** (Ajustes) e preencha o nome, o nome do emprego, os intervalos de cada turno e, se quiser, os valores e adicionais.
   - Para ter **outro emprego**, toque em **+ Adicionar outro emprego** nos Ajustes. Depois, troque de emprego pelos botões no topo da tela inicial.
2. Na tela inicial, escolha o **turno** e toque em **Registrar entrada**. Ao terminar, toque em **Registrar saída**.
3. Para corrigir um dia, toque no registro na lista. Para incluir um dia, toque no botão **+**.
4. Abra o **menu** (ícone de três linhas, no canto superior esquerdo) para ver **Relatório de horas, Gráficos, Pagamentos, PDF do mês, Exportar CSV** e **Ajustes**. Use as setas para escolher outro mês.
5. No menu, em **Pagamentos**, registre o valor líquido que recebeu e, em **Gráficos**, acompanhe horas e valores.

## Ajustes

| Campo | Para que serve |
|---|---|
| Seu nome | Aparece no topo da tela inicial (vale para todos os empregos) |
| Dia de fechamento do mês | Último dia do mês ou um dia de 1 a 28. O período de cada mês termina nesse dia (exemplo: dia 20 → o período de novembro vai de 21/10 a 20/11) |
| Metas do mês | Tipo (valor bruto ou horas), valor da meta e limite de horas no mês (opcional) |
| Aviso de ponto aberto | Quantas horas de ponto aberto geram o aviso (padrão: 12; 0 desliga) |
| Aparência | Tema, tamanho da letra e cor de destaque; a mudança vale na hora |
| Emprego | Nome, adicionar outro emprego ou excluir o atual. Os campos abaixo valem para o emprego indicado |
| Intervalos por turno | Início e fim de cada intervalo; vale para os próximos registros |
| Moeda | Iene (¥) ou real (R$) |
| Valor da hora | Base do cálculo |
| Hora extra (%) e “vale após” | Adicional para as horas acima do limite diário (padrão: 8 h) |
| Sábado e domingo (%) | Adicional para os turnos iniciados nesses dias |
| Noturno (%) e período | Adicional para as horas trabalhadas no período (padrão: 22:00 às 05:00) |
| Quando mais de um adicional coincide | **Somar os percentuais** ou **usar só o maior** (por exemplo, hora extra no sábado) |
| Bônus por hora | Valor fixo para cada hora trabalhada |
| Bônus mensal | Valor fixo, somado uma vez por mês com registros |

Campos vazios valem zero.

## Como o cálculo funciona

- **O turno pertence ao dia da entrada.** Um turno da noite que começa na sexta e termina no sábado conta como sexta, inclusive para sábado/domingo e para o mês.
- **Horas extras:** são as horas trabalhadas acima do limite diário, contadas **por turno**.
- **Adicional noturno:** vale só para as horas **realmente trabalhadas** dentro do período, sem contar os intervalos.
- **Quando mais de um adicional coincide** (por exemplo, hora extra no sábado), vale a regra escolhida nos Ajustes: **somar** os percentuais ou usar **só o maior**. A regra é definida por emprego, porque cada empresa decide de um jeito.
- **Os valores são brutos**, ou seja, antes de descontos como impostos e contribuições. O valor líquido que você recebe será menor.
- **Mudou um valor nos Ajustes?** Todos os meses do emprego são recalculados com os valores atuais.
- **Mais de um emprego:** a tela, o PDF e o CSV mostram um emprego por vez. Não é possível registrar dois empregos com horários que se sobrepõem.
- **Períodos:** o período recebe o nome do mês em que termina. O turno pertence ao período do dia da entrada. Para mudar o dia de fechamento, não pode haver períodos fechados no emprego.
- **Fechamento:** fica disponível a partir do último dia do período e só se não houver ponto em aberto. Fechar guarda os ajustes daquela época; reabrir volta a usar os ajustes atuais.
- **Metas:** a projeção supõe o mesmo ritmo dos dias já passados e só aparece depois do 3º dia do período.
- **O aviso de ponto aberto aparece quando você abre o app.** Com o app fechado, o celular não recebe notificações.
- **Pagamentos:** a diferença entre o bruto estimado e o valor recebido inclui descontos e outros ajustes. Se a empresa paga por um período diferente do mês do calendário, a comparação pode não bater.
- **Ainda não estão incluídos:** feriado, folga e hora extra semanal.

## Instalação

- **Android (Chrome):** menu ⋮ → **Instalar app** ou **Adicionar à tela inicial**
- **iPhone (Safari):** Compartilhar → **Adicionar à Tela de Início**

## Privacidade e backup

Os registros ficam **somente no seu aparelho**. O app não envia dados para servidores. Dados de versões anteriores são passados automaticamente para o primeiro emprego.

- O **backup** é um arquivo `.json` **sem senha**: guarde-o em local seguro. Ele contém seus registros, pagamentos, fechamentos, metas, nome, empregos, intervalos e valores. Backups antigos (de um único emprego) também podem ser restaurados.
- O **PDF do mês** mostra os valores e o seu valor da hora. Compartilhe com cuidado.
- **Restaurar um backup substitui todos os registros atuais.**
- Este app e o **Meu Scanner** usam o mesmo endereço principal (`lgarakaki.github.io`). **Apagar os dados do site no navegador pode apagar os dados dos dois apps.** Faça backup antes.

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Telas e estilo |
| `app.js` | Registro de ponto, cálculos, PDF e backup |
| `sw.js` | Funcionamento offline |
| `manifest.json` | Dados de instalação |
| `icon-192.png`, `icon-512.png` | Ícones |
| `README.md` | Este arquivo |

Feito com HTML, CSS e JavaScript, sem bibliotecas externas.

## Atualizações

**Envie sempre todos os arquivos juntos**, principalmente o `index.html` e o `app.js`, que precisam ser da mesma versão. O app se protege se isso falhar:
- se o envio estiver incompleto, o app **continua na versão anterior** em vez de quebrar;
- se a tela abrir com o aviso vermelho “Atualização incompleta”, envie de novo todos os arquivos do ZIP e toque em **Atualizar app**, que renova os arquivos guardados e **não apaga seus dados**.
- se o aviso disser que o `sw.js` publicado é de outra versão, o `sw.js` do repositório não foi substituído: envie de novo o `sw.js` do ZIP (ou edite o arquivo direto no GitHub, pelo lápis) e confira que a primeira linha dele tem `ponto-v15`.


Ao atualizar o app, envie **todos os arquivos juntos** ao repositório e confira em **Ajustes** o número da versão, no fim da tela. Os arquivos precisam ter os mesmos nomes (não pode haver cópias como `index (1).html`).

Para quem mantém o código: ao alterar o app, mude o número da versão em `index.html` (`app.js?v=`), em `sw.js` (nome do cache e `app.js?v=`) e no texto “Versão” dos Ajustes.

## Autor

Luiz Gustavo Arakaki ([@LGArakaki](https://github.com/LGArakaki))
