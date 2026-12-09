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
    #cineHoraCerta{box-sizing:border-box;display:flex!important;align-items:center;justify-content:space-between;gap:7px;width:100%;max-width:100%;min-width:0;margin:4px 0 0;padding:4px 6px;border:1px solid rgba(185,154,88,.25);border-radius:8px;background:rgba(17,17,22,.72);color:#eee8dc;font:11px/1.2 inherit;overflow:hidden}
    #cineHoraCerta .hc-top{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;white-space:nowrap}
    #cineHoraCerta .hc-label{color:#bdb3a0;font-size:9px;font-weight:700;letter-spacing:.08em;white-space:nowrap}
    #cineHoraCerta .hc-clock{font-variant-numeric:tabular-nums;color:#e3c477;font-size:14px;font-weight:800;letter-spacing:.03em;white-space:nowrap}
    #cineHoraCerta .hc-zone{color:#aaa39a;font-size:9px;white-space:nowrap}
    #cineHoraCerta .hc-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;flex:0 0 auto;white-space:nowrap}
    #cineHoraCerta button{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;min-width:0!important;max-width:none!important;height:23px!important;padding:0 7px!important;margin:0!important;border:1px solid rgba(185,154,88,.42)!important;border-radius:6px!important;background:#242128!important;color:#f5e8c5!important;font:10px/1 inherit!important;white-space:nowrap!important;word-break:normal!important;cursor:pointer}
    #cineHoraCerta button[aria-pressed="true"]{background:#59451d!important;border-color:#d6b15e!important}
    #cineHoraCerta .hc-note{display:none!important}
    @media(max-width:560px){#cineHoraCerta{gap:4px;padding:3px 4px}#cineHoraCerta .hc-label,#cineHoraCerta .hc-zone{display:none}#cineHoraCerta .hc-clock{font-size:12px}#cineHoraCerta button{padding:0 5px!important;font-size:9px!important}}
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'cineHoraCerta';
  panel.setAttribute('aria-label', 'Hora Certa, horário de Brasília');
  panel.innerHTML = '<div class="hc-top"><span class="hc-label">HORA CERTA</span><span class="hc-clock" id="cineHoraClock">--:--:--</span><span class="hc-zone">BRASÍLIA</span></div><span class="hc-actions"><button type="button" id="cineHoraTest">▶ Ouvir</button><button type="button" id="cineHoraAuto" aria-pressed="false">Auto: OFF</button></span><span class="hc-note" id="cineHoraNote">A 1.FM não informa os silêncios entre faixas; o anúncio pode coincidir com a música.</span>';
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
    autoButton.textContent = autoEnabled ? 'Auto: ON' : 'Auto: OFF';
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
