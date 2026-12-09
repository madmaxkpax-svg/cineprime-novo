/* CinePrime — Hora Certa (fase 1: 1.FM Movie Soundtracks) */
(() => {
  'use strict';
  const audio = document.getElementById('cineRadioAudio');
  const titleNode = document.getElementById('cineMusicTitle');
  const cinemaButton = document.getElementById('cineRadioCinema');
  const stateNode = document.getElementById('cineMusicState');
  if (!audio || !titleNode || !cinemaButton || !stateNode || document.getElementById('cineHoraCerta')) return;

  const style = document.createElement('style');
  style.textContent = `
    #cineHoraCerta{box-sizing:border-box;display:block;width:100%;margin:9px 0 2px;padding:9px 11px;border:1px solid rgba(185,154,88,.28);border-radius:10px;background:linear-gradient(135deg,rgba(35,31,28,.96),rgba(17,17,22,.98));color:#eee8dc;font:12px/1.4 inherit}
    #cineHoraCerta .hc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    #cineHoraCerta .hc-label{color:#bdb3a0;font-size:10px;font-weight:700;letter-spacing:.12em}
    #cineHoraCerta .hc-clock{font-variant-numeric:tabular-nums;color:#e3c477;font-size:16px;font-weight:800;letter-spacing:.05em}
    #cineHoraCerta .hc-zone{color:#aaa39a;font-size:10px}
    #cineHoraCerta .hc-actions{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
    #cineHoraCerta button{border:1px solid rgba(185,154,88,.42);border-radius:7px;background:#242128;color:#f5e8c5;padding:6px 9px;font:inherit;cursor:pointer}
    #cineHoraCerta button[aria-pressed="true"]{background:#59451d;border-color:#d6b15e}
    #cineHoraCerta .hc-note{display:block;margin-top:6px;color:#aaa39a;font-size:10px}
    @media(max-width:520px){#cineHoraCerta .hc-actions{margin-left:0;width:100%}}
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'cineHoraCerta';
  panel.setAttribute('aria-label', 'Hora Certa, horário de Brasília');
  panel.innerHTML = '<div class="hc-top"><span class="hc-label">HORA CERTA</span><span class="hc-clock" id="cineHoraClock">--:--:--</span><span class="hc-zone">HORÁRIO DE BRASÍLIA</span><span class="hc-actions"><button type="button" id="cineHoraTest">▶ Ouvir hora</button><button type="button" id="cineHoraAuto" aria-pressed="false">Automático: desligado</button></span></div><span class="hc-note" id="cineHoraNote">Anúncio de voz disponível nesta estação. Como a 1.FM não informa os silêncios entre faixas, a fala pode coincidir com o início da música.</span>';
  stateNode.insertAdjacentElement('afterend', panel);

  const clock = document.getElementById('cineHoraClock');
  const testButton = document.getElementById('cineHoraTest');
  const autoButton = document.getElementById('cineHoraAuto');
  const note = document.getElementById('cineHoraNote');
  const storageKey = 'cineprime_hora_certa_auto_v1';
  let autoEnabled = false;
  try { autoEnabled = localStorage.getItem(storageKey) === '1'; } catch (_) {}

  const nowInBrasilia = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const timeParts = () => new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(new Date()).reduce((out, p) => (out[p.type] = p.value, out), {});
  const updateClock = () => {
    clock.textContent = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(new Date());
  };
  updateClock();
  window.setInterval(updateClock, 1000);

  function numberWords(n) {
    const units = ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove'];
    const teens = ['dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
    const tens = ['','','vinte','trinta','quarenta','cinquenta'];
    if (n < 10) return units[n];
    if (n < 20) return teens[n - 10];
    return tens[Math.floor(n / 10)] + (n % 10 ? ' e ' + units[n % 10] : '');
  }
  function timeInWords() {
    const p = timeParts();
    const h = Number(p.hour), m = Number(p.minute);
    if (m === 0) return 'agora são ' + numberWords(h) + (h === 1 ? ' hora' : ' horas') + ' em ponto';
    return 'agora são ' + numberWords(h) + (h === 1 ? ' hora e ' : ' horas e ') + numberWords(m) + ' minutos';
  }
  function speakTime(isAutomatic) {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      note.textContent = 'Este navegador não oferece voz sintetizada. O relógio continua funcionando.';
      return;
    }
    window.speechSynthesis.cancel();
    // "Praime" é a grafia fonética intencional para a voz dizer o nome da marca corretamente.
    const utterance = new SpeechSynthesisUtterance('Cine Praime informa: ' + timeInWords() + ', horário de Brasília.');
    utterance.lang = 'pt-BR';
    utterance.rate = 0.92;
    utterance.pitch = 1.08;
    const voices = window.speechSynthesis.getVoices().filter(v => /^pt(-|_)?BR$/i.test(v.lang) || /^pt/i.test(v.lang));
    const femaleHint = /female|feminina|francisca|luciana|helo[ií]sa|helena|camila|fernanda|maria|brasil.*(female|femin)/i;
    const brazilianVoices = voices.filter(v => /^pt(-|_)?BR$/i.test(v.lang));
    const voice = brazilianVoices.find(v => femaleHint.test(v.name))
      || voices.find(v => femaleHint.test(v.name))
      || brazilianVoices[0]
      || voices[0];
    if (voice) utterance.voice = voice;

    const originalVolume = audio.volume;
    const shouldDuck = isAutomatic && cinemaButton.classList.contains('is-active') && !audio.paused;
    if (shouldDuck) audio.volume = Math.min(originalVolume, 0.28);
    utterance.onend = () => { if (shouldDuck && !audio.paused) audio.volume = originalVolume; };
    utterance.onerror = () => { if (shouldDuck && !audio.paused) audio.volume = originalVolume; };
    window.speechSynthesis.speak(utterance);
    note.textContent = isAutomatic
      ? 'Anúncio realizado com a voz feminina em português disponível no navegador; a música continua ao fundo.'
      : 'Teste de voz solicitado. O sistema prioriza uma voz feminina em português do Brasil; a disponibilidade depende do navegador.';
  }

  function renderAuto() {
    autoButton.setAttribute('aria-pressed', String(autoEnabled));
    autoButton.textContent = autoEnabled ? 'Automático: ligado' : 'Automático: desligado';
    try { localStorage.setItem(storageKey, autoEnabled ? '1' : '0'); } catch (_) {}
  }
  renderAuto();
  testButton.addEventListener('click', () => speakTime(false));
  autoButton.addEventListener('click', () => {
    autoEnabled = !autoEnabled;
    renderAuto();
    note.textContent = autoEnabled
      ? 'Anúncio automático ativado para mudanças de faixa identificadas na 1.FM. Como não há detecção de silêncio, a voz pode coincidir com a música.'
      : 'Anúncio automático desligado. O relógio e o botão de teste continuam disponíveis.';
  });

  let previousTrack = '';
  let firstTrackSeen = false;
  const observer = new MutationObserver(() => {
    if (!cinemaButton.classList.contains('is-active')) { previousTrack = ''; firstTrackSeen = false; return; }
    const currentTrack = titleNode.textContent.trim();
    if (!currentTrack || currentTrack === previousTrack) return;
    const hadPreviousTrack = firstTrackSeen;
    previousTrack = currentTrack;
    firstTrackSeen = true;
    if (autoEnabled && hadPreviousTrack) window.setTimeout(() => {
      if (autoEnabled && cinemaButton.classList.contains('is-active') && !audio.paused) speakTime(true);
    }, 1200);
  });
  observer.observe(titleNode, { childList: true, characterData: true, subtree: true });
})();
