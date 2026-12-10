# CinePrime Record

Módulo independente de gravação e edição de áudio para o CinePrime.

## Recursos da primeira versão
- Captura do áudio de uma guia compartilhada pelo usuário (Chrome/Edge).
- Gravação em WebM/Opus quando suportado pelo navegador.
- Biblioteca local via IndexedDB.
- Player de pré-escuta.
- Corte de início/fim, equalização de graves/agudos, ganho, fades e normalização.
- Exportação de cópia editada em WAV.
- Redução experimental do canal central para tentar atenuar voz sobre música.

## Como usar
1. Abra o CinePrime em HTTPS e clique em **CinePrime Record**.
2. Clique em **Gravar rádio**.
3. Na janela do navegador, selecione a guia do CinePrime e habilite **Compartilhar áudio da guia**.
4. Clique em **Parar** para finalizar e guardar a captura neste navegador.
5. Escolha **Editar**, ajuste os controles e exporte WAV.

## Limitações
- A captura de áudio da guia exige gesto explícito do usuário e suporte do navegador.
- Algumas transmissões ou players podem impedir a captura de áudio.
- A biblioteca fica no armazenamento local do navegador/dispositivo; não sincroniza entre aparelhos nesta versão.
- O navegador não permite selecionar automaticamente uma música específica dentro do fluxo da rádio. É possível gravar a faixa enquanto ela toca e cortar os limites depois.
- Voz e música já misturadas não podem ser separadas perfeitamente. A redução central é apenas um efeito experimental e pode remover instrumentos. Separação de fontes por IA é uma etapa futura e pode exigir serviço externo.
- O módulo não contorna DRM, controles de acesso nem restrições de direitos autorais. Grave apenas conteúdo que você tenha autorização para capturar e utilizar.
