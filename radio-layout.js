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
  style.id = 'cineprime-radio-layout-refined';
  style.textContent = `
    /* O cabeçalho acompanha a altura real do player e mantém as ações abaixo dele. */
    .cinema-intro>.topbar{
      height:auto!important;
      min-height:0!important;
      align-content:flex-start!important;
      row-gap:12px!important;
      margin-bottom:14px!important;
    }
    .cinema-intro>.topbar .topbar-actions{
      flex:1 1 100%!important;
      width:100%!important;
      margin-top:0!important;
    }
    /* Player mais alto: cria uma faixa superior folgada para categorias e estações. */
    #cineMusicPlayer{
      position:relative!important;
      isolation:isolate!important;
      height:210px!important;
      min-height:210px!important;
      overflow:hidden!important;
      padding:12px 14px 66px!important;
      align-items:center!important;
      gap:10px!important;
    }
    /* Área de identificação e controles mantém sua coluna própria, sem invadir as estações. */
    #cineMusicPlayer .cine-music-avatar{
      width:66px!important;
      height:94px!important;
      flex:0 0 66px!important;
      object-fit:cover!important;
      object-position:center 38%!important;
    }
    #cineMusicPlayer .cine-music-info{
      flex:0 0 28%!important;
      max-width:28%!important;
      min-width:230px!important;
      align-self:stretch!important;
      justify-content:center!important;
      gap:4px!important;
      z-index:3!important;
      overflow:hidden!important;
    }
    #cineMusicPlayer .cine-music-controls{
      display:flex!important;
      flex-wrap:wrap!important;
      align-items:center!important;
      gap:4px!important;
      row-gap:5px!important;
      max-width:100%!important;
    }
    #cineMusicPlayer .cine-music-state{
      line-height:1.35!important;
      margin-top:2px!important;
    }
    /* Duas linhas limpas, afastadas dos controles à esquerda e da arte à direita. */
    #cineMusicPlayer .cine-radio-console{
      position:absolute!important;
      left:38%!important;
      right:19%!important;
      top:16px!important;
      bottom:72px!important;
      z-index:6!important;
      display:flex!important;
      flex-direction:column!important;
      justify-content:flex-start!important;
      gap:8px!important;
      min-width:0!important;
    }
    #cineMusicPlayer .cine-radio-category-tabs{
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      gap:7px!important;
      min-width:0!important;
      flex:0 0 28px!important;
      overflow-x:auto!important;
      scrollbar-width:thin!important;
      scrollbar-color:#9b7b3f transparent!important;
    }
    #cineMusicPlayer .cine-radio-category{
      display:inline-flex!important;
      align-items:center!important;
      justify-content:center!important;
      flex:0 0 auto!important;
      width:auto!important;
      min-width:0!important;
      height:27px!important;
      padding:0 11px!important;
      border:1px solid #b99a5877!important;
      border-radius:8px!important;
      background:#17181d!important;
      color:#dfd3b5!important;
      font:700 10px/1 Arial,sans-serif!important;
      white-space:nowrap!important;
      cursor:pointer!important;
      transition:background .18s ease,border-color .18s ease,color .18s ease!important;
    }
    #cineMusicPlayer .cine-radio-category.is-selected{
      background:linear-gradient(135deg,#e0c16d,#b78939)!important;
      color:#17130b!important;
      border-color:#f4d987!important;
      box-shadow:0 2px 10px #d6b15e25!important;
    }
    #cineMusicPlayer .cine-radio-stations{
      display:flex!important;
      align-items:center!important;
      justify-content:flex-start!important;
      gap:7px!important;
      min-width:0!important;
      min-height:30px!important;
      max-width:100%!important;
      overflow-x:auto!important;
      overflow-y:hidden!important;
      white-space:nowrap!important;
      padding:2px 1px 5px!important;
      scrollbar-width:thin!important;
      scrollbar-color:#9b7b3f transparent!important;
    }
    #cineMusicPlayer .cine-radio-stations[hidden]{display:none!important}
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn{
      display:inline-flex!important;
      align-items:center!important;
      justify-content:center!important;
      flex:0 0 auto!important;
      width:auto!important;
      min-width:max-content!important;
      height:28px!important;
      padding:0 10px!important;
      margin:0!important;
      border:1px solid #d6b15e66!important;
      border-radius:8px!important;
      background:#17181d!important;
      color:#f2e5c6!important;
      font:650 10px/1 Arial,sans-serif!important;
      white-space:nowrap!important;
      cursor:pointer!important;
      transition:background .18s ease,border-color .18s ease,color .18s ease!important;
    }
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn:hover,
    #cineMusicPlayer .cine-radio-stations .cine-radio-btn.is-active{
      background:linear-gradient(135deg,#e0c16d,#b78939)!important;
      color:#17130b!important;
      border-color:#f4d987!important;
      font-weight:800!important;
    }
    /* O selo oficial permanece centralizado na faixa inferior, separado da seleção de rádios. */
    #cineMusicPlayer .cine-music-brand{
      position:absolute!important;
      left:50%!important;
      right:auto!important;
      top:auto!important;
      bottom:8px!important;
      transform:translateX(-50%)!important;
      z-index:4!important;
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      gap:10px!important;
      pointer-events:none!important;
      white-space:nowrap!important;
    }
    #cineMusicPlayer .cine-music-brand .brandmark{
      width:46px!important;
      height:46px!important;
      flex:0 0 46px!important;
      padding:3px!important;
      border-radius:11px!important;
    }
    #cineMusicPlayer .cine-music-brand .brandmark img{
      display:block!important;
      width:100%!important;
      height:100%!important;
      object-fit:contain!important;
    }
    #cineMusicPlayer .cine-music-brand h1{
      margin:0!important;
      font-size:26px!important;
      letter-spacing:.06em!important;
      line-height:1!important;
    }
    #cineMusicPlayer .cine-music-visual{
      z-index:3!important;
      flex:0 0 164px!important;
      width:164px!important;
      height:124px!important;
      margin-left:auto!important;
    }
    @media(max-width:1050px) and (min-width:761px){
      #cineMusicPlayer{height:210px!important;min-height:210px!important}
      #cineMusicPlayer .cine-music-info{
        flex-basis:28%!important;
        max-width:28%!important;
        min-width:215px!important;
      }
      #cineMusicPlayer .cine-radio-console{
        left:38%!important;
        right:19%!important;
        gap:7px!important;
      }
      #cineMusicPlayer .cine-radio-category{padding:0 8px!important;font-size:9px!important}
      #cineMusicPlayer .cine-radio-stations .cine-radio-btn{padding:0 8px!important;font-size:9px!important}
      #cineMusicPlayer .cine-music-brand .brandmark{width:42px!important;height:42px!important;flex-basis:42px!important}
      #cineMusicPlayer .cine-music-brand h1{font-size:23px!important}
    }
    @media(max-width:760px){
      .cinema-intro>.topbar{
        height:auto!important;
        min-height:0!important;
        margin-bottom:10px!important;
      }
      #cineMusicPlayer{
        height:260px!important;
        min-height:260px!important;
        padding:10px 10px 66px!important;
        gap:7px!important;
        align-items:flex-start!important;
        flex-wrap:nowrap!important;
      }
      #cineMusicPlayer .cine-music-avatar{
        width:44px!important;
        height:70px!important;
        flex:0 0 44px!important;
      }
      #cineMusicPlayer .cine-music-info{
        flex:1 1 110px!important;
        max-width:none!important;
        min-width:0!important;
        align-self:flex-start!important;
      }
      #cineMusicPlayer .cine-music-title{white-space:normal!important}
      #cineMusicPlayer .cine-music-controls{gap:3px!important;row-gap:4px!important}
      #cineMusicPlayer .cine-radio-console{
        left:10px!important;
        right:10px!important;
        top:119px!important;
        bottom:64px!important;
        gap:7px!important;
      }
      #cineMusicPlayer .cine-radio-category-tabs{
        justify-content:flex-start!important;
        flex:0 0 25px!important;
        overflow-x:auto!important;
      }
      #cineMusicPlayer .cine-radio-category{height:24px!important;padding:0 8px!important;font-size:9px!important}
      #cineMusicPlayer .cine-radio-stations{justify-content:flex-start!important;min-height:29px!important}
      #cineMusicPlayer .cine-radio-stations .cine-radio-btn{height:27px!important;padding:0 9px!important;font-size:9px!important}
      #cineMusicPlayer .cine-music-brand{
        display:flex!important;
        bottom:7px!important;
        gap:7px!important;
        max-width:none!important;
      }
      #cineMusicPlayer .cine-music-brand .brandmark{
        width:34px!important;
        height:34px!important;
        flex-basis:34px!important;
      }
      #cineMusicPlayer .cine-music-brand h1{font-size:18px!important}
      #cineMusicPlayer .cine-music-visual{
        flex:0 0 78px!important;
        width:78px!important;
        height:58px!important;
        margin-left:auto!important;
      }
      #cineMusicPlayer .cine-music-visual img{width:100%!important;height:100%!important;object-fit:cover!important}
    }
    @media(prefers-reduced-motion:reduce){
      #cineMusicPlayer .cine-radio-category,
      #cineMusicPlayer .cine-radio-stations .cine-radio-btn{transition:none!important}
    }
  `;
  document.head.appendChild(style);
})();