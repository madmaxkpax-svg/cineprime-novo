/* CinePrime — reorganiza os canais de rádio para liberar a marca central. */
(() => {
  'use strict';
  const player = document.getElementById('cineMusicPlayer');
  const controls = player?.querySelector('.cine-music-controls');
  const brand = player?.querySelector('.cine-music-brand');
  if (!player || !controls || !brand || player.querySelector('.cine-radio-channels')) return;

  const channelIds = ['cineRadioCinema', 'cineRadio80s', 'cineRadioRomantic', 'cineRadioFlashback'];
  const channelButtons = channelIds.map(id => document.getElementById(id)).filter(Boolean);
  if (!channelButtons.length) return;

  const strip = document.createElement('nav');
  strip.className = 'cine-radio-channels';
  strip.setAttribute('aria-label', 'Estações de rádio CinePrime');
  channelButtons.forEach(button => strip.appendChild(button));
  player.appendChild(strip);

  const style = document.createElement('style');
  style.textContent = `
    /* Faixa exclusiva para as estações: acima da assinatura central. */
    #cineMusicPlayer{position:relative!important;isolation:isolate!important;min-height:148px!important;height:148px!important;overflow:visible!important}
    #cineMusicPlayer .cine-music-info{flex:0 0 32%!important;max-width:32%!important;min-width:270px!important;align-self:stretch!important;justify-content:center!important;padding:2px 0 0 2px!important;z-index:3!important}
    #cineMusicPlayer .cine-music-controls{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:4px!important;max-width:100%!important}
    #cineMusicPlayer .cine-radio-channels{position:absolute!important;left:32%!important;right:14%!important;top:7px!important;z-index:5!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;min-width:0!important;white-space:nowrap!important}
    #cineMusicPlayer .cine-radio-channels .cine-radio-btn{flex:0 1 auto!important;width:auto!important;min-width:max-content!important;height:25px!important;padding:0 10px!important;font-size:10px!important;white-space:nowrap!important}
    #cineMusicPlayer .cine-music-brand{position:absolute!important;left:50%!important;right:auto!important;top:auto!important;bottom:8px!important;transform:translateX(-50%)!important;z-index:2!important;display:flex!important;align-items:center!important;justify-content:center!important;pointer-events:none!important;white-space:nowrap!important}
    #cineMusicPlayer .cine-music-brand .brandmark{width:48px!important;height:48px!important;flex:0 0 48px!important}
    #cineMusicPlayer .cine-music-brand h1{font-size:clamp(20px,2vw,30px)!important}
    #cineMusicPlayer .cine-music-visual{z-index:3!important}
    #cineMusicPlayer .cine-music-state,#cineMusicPlayer .cine-music-open{position:relative!important;z-index:3!important}
    @media(max-width:1050px){
      #cineMusicPlayer .cine-radio-channels{left:31%!important;right:15%!important;gap:4px!important}
      #cineMusicPlayer .cine-radio-channels .cine-radio-btn{padding:0 6px!important;font-size:9px!important}
      #cineMusicPlayer .cine-music-info{flex-basis:30%!important;max-width:30%!important;min-width:235px!important}
      #cineMusicPlayer .cine-music-brand h1{font-size:20px!important}
    }
    @media(max-width:760px){
      #cineMusicPlayer{height:166px!important;min-height:166px!important;padding:7px!important;flex-wrap:wrap!important}
      #cineMusicPlayer .cine-music-avatar{width:48px!important;height:72px!important;flex:0 0 48px!important}
      #cineMusicPlayer .cine-music-info{flex:1 1 calc(100% - 180px)!important;max-width:none!important;min-width:0!important;align-self:flex-start!important}
      #cineMusicPlayer .cine-radio-channels{left:58px!important;right:116px!important;top:auto!important;bottom:7px!important;justify-content:flex-start!important;overflow-x:auto!important;max-width:calc(100% - 180px)!important}
      #cineMusicPlayer .cine-radio-channels .cine-radio-btn{height:23px!important;padding:0 6px!important;font-size:8px!important}
      #cineMusicPlayer .cine-music-brand{display:none!important}
      #cineMusicPlayer .cine-music-visual{flex:0 0 104px!important;width:104px!important;height:68px!important}
    }
  `;
  document.head.appendChild(style);
})();