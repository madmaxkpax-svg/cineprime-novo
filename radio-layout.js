/* CinePrime — console organizado de rádios por estilo. */
(() => {
  'use strict';
  const player = document.getElementById('cineMusicPlayer');
  const controls = player?.querySelector('.cine-music-controls');
  const brand = player?.querySelector('.cine-music-brand');
  if (!player || !controls || !brand || player.querySelector('.cine-radio-console')) return;

  const categories = [
    { id: 'cinema', label: 'Cinema', stations: [
      { id: 'cineRadioCinema', mode: 'cinema', label: '1.FM Soundtracks', title: 'Trilhas sonoras de filmes' }
    ]},
    { id: 'romantic', label: 'Românticas', stations: [
      { id: 'cineRadioRomantic', mode: 'lovetimes', label: 'LoveTimes', title: 'Baladas românticas' },
      { mode: 'antena1poa', label: 'Antena 1 POA', title: 'Clássicos pop e adulto contemporâneo de Porto Alegre' },
      { mode: 'love80', label: 'Love 80', title: 'Love songs e baladas românticas' },
      { mode: 'classica993', label: 'Clássica 99,3', title: 'Baladas e clássicos românticos' },
      { mode: 'saudade', label: 'Saudade 99,7', title: 'Classic hits e flashbacks' },
      { mode: 'loveradio', label: 'LOVE.radio', title: 'Love songs dos anos 70, 80 e 90' },
      { mode: 'm80ballads', label: 'M80 Ballads', title: 'Baladas românticas dos anos 70, 80 e 90 · Portugal' }
    ]},
    { id: 'decades', label: '70s · 80s · 90s', stations: [
      { id: 'cineRadioFlashback', mode: 'soflashback', label: 'Só Flashback', title: 'Baladas e clássicos 70/80/90' },
      { mode: 'radioamigos', label: 'Amigos Flashback', title: 'Rádio Amigos do Flashback' },
      { mode: 'classicpan', label: 'Classic Pan', title: 'Grandes sucessos' },
      { mode: 'radioanos80', label: 'Rádio Anos 80', title: 'Clássicos nacionais e internacionais dos anos 80' },
      { mode: 'radioretro', label: 'Rádio Retrô', title: 'Flashback dos anos 70, 80 e 90' },
      { mode: 'flashback80', label: 'FlashBack 80', title: 'Clássicos e sucessos dos anos 80' },
      { mode: '80hits', label: '80 Hits Brasil', title: 'Grandes hits dos anos 80' },
      { mode: 'kgbclassic', label: 'KGB Classic', title: 'Pop, disco, synth-pop, Eurodance e Love Songs 70/80/90' },
      { mode: 'officeretro', label: 'Office Retro', title: 'Clássicos dos anos 60 a 2000' },
      { mode: 'bonstempos', label: 'Bons Tempos FM', title: 'Nostalgia, pop leve, rock clássico e baladas' },
      { mode: 'rdmix708090', label: 'RdMix 70/80/90', title: 'Seleção internacional de sucessos das décadas' }
    ]},
    { id: 'world', label: 'Internacionais', stations: [
      { mode: 'heart80s', label: 'Heart 80s', title: 'Pop e grandes sucessos dos anos 80 · Reino Unido' },
      { mode: 'heart90s', label: 'Heart 90s', title: 'Pop e grandes sucessos dos anos 90 · Reino Unido' },
      { mode: 'goldradio', label: 'Gold Radio', title: 'Classic hits · Reino Unido' },
      { mode: 'popstories80s', label: '80s80s Popstories', title: 'Pop e histórias musicais dos anos 80 · Alemanha' },
      { mode: 'somaunderground80s', label: 'SomaFM Underground 80s', title: 'Synthpop e New Wave do início dos anos 80 · Estados Unidos' },
      { mode: 'm80pop', label: 'M80 Pop', title: 'Pop dos anos 70, 80 e 90 · Portugal' },
      { mode: 'wonder80', label: 'Wonder 80s', title: 'Pop e grandes sucessos oitentistas · Portugal' }
    ]}
  ];

  const consolePanel = document.createElement('section');
  consolePanel.className = 'cine-radio-console';
  consolePanel.setAttribute('aria-label', 'Estações de rádio por estilo');

  const categoryBar = document.createElement('div');
  categoryBar.className = 'cine-radio-category-tabs';
  categoryBar.setAttribute('role', 'tablist');
  categoryBar.setAttribute('aria-label', 'Estilos musicais');

  const stationArea = document.createElement('div');
  stationArea.className = 'cine-radio-station-area';

  const stationButtons = new Map();
  const categoryButtons = new Map();
  let activeCategory = 'decades';
  let syncChannel = null;
  try { syncChannel = new BroadcastChannel('cineprime-radio-sync-v1'); } catch (_) {}

  function sendStation(mode) {
    // A página principal continua responsável pelo áudio, recuperação e sincronização.
    if (syncChannel) syncChannel.postMessage({ type: 'select', mode });
    else if (typeof window.cineRadioTune === 'function') window.cineRadioTune(mode);
  }

  function setActiveMode(mode) {
    stationButtons.forEach((button, key) => {
      const active = key === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function chooseCategory(id) {
    activeCategory = id;
    categories.forEach(category => {
      const tab = categoryButtons.get(category.id);
      const isActive = category.id === id;
      tab?.classList.toggle('is-selected', isActive);
      tab?.setAttribute('aria-selected', String(isActive));
      const row = stationArea.querySelector('[data-station-group="' + category.id + '"]');
      if (row) row.hidden = !isActive;
    });
  }

  categories.forEach(category => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'cine-radio-category';
    tab.textContent = category.label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(category.id === activeCategory));
    tab.addEventListener('click', () => chooseCategory(category.id));
    categoryBar.appendChild(tab);
    categoryButtons.set(category.id, tab);

    const row = document.createElement('div');
    row.className = 'cine-radio-stations';
    row.dataset.stationGroup = category.id;
    row.setAttribute('role', 'tabpanel');
    row.hidden = category.id !== activeCategory;

    category.stations.forEach(station => {
      let button = station.id ? document.getElementById(station.id) : null;
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'cine-radio-btn';
        button.addEventListener('click', () => sendStation(station.mode));
      }
      button.textContent = station.label;
      button.title = station.title;
      button.setAttribute('aria-label', 'Ouvir ' + station.title);
      button.dataset.radioMode = station.mode;
      button.setAttribute('aria-pressed', 'false');
      row.appendChild(button);
      stationButtons.set(station.mode, button);
    });

    stationArea.appendChild(row);
  });

  consolePanel.append(categoryBar, stationArea);
  player.appendChild(consolePanel);
  chooseCategory(activeCategory);

  // Estado recebido do player principal mantém a estação ativa destacada.
  if (syncChannel) {
    syncChannel.addEventListener('message', event => {
      const message = event.data || {};
      if (message.type === 'state' && message.mode) setActiveMode(message.mode);
    });
  }

  const style = document.createElement('style');
  style.textContent = `
    #cineMusicPlayer{
      position:relative!important;isolation:isolate!important;
      height:158px!important;min-height:158px!important;overflow:visible!important;
    }
    #cineMusicPlayer .cine-music-info{
      flex:0 0 30%!important;max-width:30%!important;min-width:255px!important;
      align-self:stretch!important;justify-content:center!important;z-index:3!important;
    }
    #cineMusicPlayer .cine-music-controls{
      display:flex!important;flex-wrap:wrap!important;align-items:center!important;
      gap:4px!important;max-width:100%!important;
    }
    #cineMusicPlayer .cine-radio-console{
      position:absolute!important;left:29%!important;right:13%!important;top:7px!important;
      bottom:53px!important;z-index:6!important;display:flex!important;
      flex-direction:column!important;justify-content:flex-start!important;gap:5px!important;
      min-width:0!important;
    }
    #cineMusicPlayer .cine-radio-category-tabs{
      display:flex!important;align-items:center!important;justify-content:center!important;
      gap:5px!important;min-width:0!important;flex:0 0 23px!important;
    }
    #cineMusicPlayer .cine-radio-category{
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 1 auto!important;width:auto!important;min-width:0!important;height:23px!important;
      padding:0 10px!important;border:1px solid #b99a5877!important;border-radius:7px!important;
      background:#17181d!important;color:#dfd3b5!important;font:700 9px/1 inherit!important;
      white-space:nowrap!important;cursor:pointer!important;
    }
    #cineMusicPlayer .cine-radio-category.is-selected{
      background:linear-gradient(135deg,#e0c16d,#b78939)!important;
      color:#17130b!important;border-color:#f4d987!important;
    }
    #cineMusicPlayer .cine-radio-stations{
      display:flex!important;align-items:center!important;justify-content:center!important;
      gap:5px!important;min-width:0!important;min-height:27px!important;max-width:100%!important;
      overflow-x:auto!important;overflow-y:hidden!important;white-space:nowrap!important;
      scrollbar-width:thin!important;scrollbar-color:#9b7b3f transparent!important;
    }
    #cineMusicPlayer .cine-radio-stations[hidden]{display:none!important}
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn{
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 auto!important;width:auto!important;min-width:max-content!important;
      height:25px!important;padding:0 9px!important;margin:0!important;
      border:1px solid #d6b15e77!important;border-radius:7px!important;
      background:#17181d!important;color:#f2e5c6!important;font:650 9px/1 inherit!important;
      white-space:nowrap!important;cursor:pointer!important;
    }
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn:hover,
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn.is-active{
      background:linear-gradient(135deg,#e0c16d,#b78939)!important;
      color:#17130b!important;border-color:#f4d987!important;font-weight:800!important;
    }
    #cineMusicPlayer .cine-music-brand{
      position:absolute!important;left:50%!important;right:auto!important;top:auto!important;
      bottom:4px!important;transform:translateX(-50%)!important;z-index:2!important;
      display:flex!important;align-items:center!important;justify-content:center!important;
      gap:8px!important;pointer-events:none!important;white-space:nowrap!important;
    }
    #cineMusicPlayer .cine-music-brand .brandmark{
      width:38px!important;height:38px!important;flex:0 0 38px!important;padding:3px!important;
    }
    #cineMusicPlayer .cine-music-brand h1{font-size:24px!important}
    #cineMusicPlayer .cine-music-visual{z-index:3!important}
    @media(max-width:1050px){
      #cineMusicPlayer .cine-radio-console{left:30%!important;right:14%!important;gap:4px!important}
      #cineMusicPlayer .cine-radio-category{padding:0 6px!important;font-size:8px!important}
      #cineMusicPlayer .cine-radio-stations .cine-radio-btn{padding:0 6px!important;font-size:8px!important}
      #cineMusicPlayer .cine-music-info{flex-basis:30%!important;max-width:30%!important;min-width:220px!important}
      #cineMusicPlayer .cine-music-brand h1{font-size:20px!important}
    }
    @media(max-width:760px){
      #cineMusicPlayer{height:178px!important;min-height:178px!important;padding:7px!important;flex-wrap:wrap!important}
      #cineMusicPlayer .cine-music-avatar{width:48px!important;height:72px!important;flex:0 0 48px!important}
      #cineMusicPlayer .cine-music-info{flex:1 1 calc(100% - 180px)!important;max-width:none!important;min-width:0!important;align-self:flex-start!important}
      #cineMusicPlayer .cine-radio-console{
        left:58px!important;right:116px!important;top:auto!important;bottom:6px!important;
        gap:4px!important;
      }
      #cineMusicPlayer .cine-radio-category-tabs{justify-content:flex-start!important;overflow-x:auto!important}
      #cineMusicPlayer .cine-radio-category{height:22px!important;padding:0 6px!important;font-size:8px!important}
      #cineMusicPlayer .cine-radio-stations{justify-content:flex-start!important}
      #cineMusicPlayer .cine-radio-stations .cine-radio-btn{height:22px!important;padding:0 6px!important;font-size:8px!important}
      #cineMusicPlayer .cine-music-brand{display:none!important}
      #cineMusicPlayer .cine-music-visual{flex:0 0 104px!important;width:104px!important;height:68px!important}
    }
  `;
  document.head.appendChild(style);
})();