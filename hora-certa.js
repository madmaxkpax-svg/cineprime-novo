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
    #cineHoraCerta{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:7px;padding:7px 9px;border:1px solid #b99a5844;border-radius:9px;background:#111116;color:#eee8dc;font:12px/1.4 inherit}
    #cineHoraCerta .hc-clock{font-variant-numeric:tabular-nums;color:#e3c477;font-weight:800;letter-spacing:.04em}
    #cineHoraCerta button{border:1px solid #b99a5866;border-radius:7px;background:#242128;color:#f5e8c5;padding:5px 8px;font:inherit;cursor:pointer}
    #cineHoraCerta button[aria-pressed="true"]{background:#59451d;border-color:#d6b15e}
    #cineHoraCerta .hc-note{flex-basis:100%;color:#aaa39a;font-size:10px}
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'cineHoraCerta';
  panel.setAttribute('aria-label', 'Hora Certa, horário de Brasília');
  panel.innerHTML = '<span class="hc-clock" id="cineHoraClock">--:--:--</span><span>BRASÍLIA</span><button type="button" id="cineHoraTest">Ouvir hora</button><button type="button" id="cineHoraAuto" aria-pressed="false">Automático: desligado</button><span class="hc-note" id="cineHoraNote">Na 1.FM, a transmissão não informa os silêncios entre faixas. O anúncio automático reduz o volume da rádio durante a fala, mas pode coincidir com o início da música.</span>';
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
    const utterance = new SpeechSynthesisUtterance('CinePrime informa: ' + timeInWords() + ', horário de Brasília.');
    utterance.lang = 'pt-BR';
    utterance.rate = 0.9;
    utterance.pitch = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => /^pt-BR$/i.test(v.lang)) || voices.find(v => /^pt/i.test(v.lang));
    if (voice) utterance.voice = voice;

    const originalVolume = audio.volume;
    const shouldDuck = isAutomatic && cinemaButton.classList.contains('is-active') && !audio.paused;
    if (shouldDuck) audio.volume = Math.min(originalVolume, 0.28);
    utterance.onend = () => { if (shouldDuck && !audio.paused) audio.volume = originalVolume; };
    utterance.onerror = () => { if (shouldDuck && !audio.paused) audio.volume = originalVolume; };
    window.speechSynthesis.speak(utterance);
    note.textContent = isAutomatic
      ? 'Hora anunciada pela voz do navegador. O volume da 1.FM é reduzido temporariamente; a música continua ao fundo.'
      : 'Teste de voz solicitado. A fala usa a voz em português disponível no navegador.';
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
