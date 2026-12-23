/* Zentrale CI-Asset-Registry.
 * Pfade stammen ausschließlich aus assets/ci/manifest.json.
 * Für neue UI-Grafiken bitte diese Keys verwenden, keine Asset-Kopien anlegen.
 */
window.FV_CI_ASSETS = Object.freeze({
  logo: './assets/ci/logo-signet-standard.svg',
  logoLilac: './assets/ci/logo-signet-auf-lila.svg',
  logoFir: './assets/ci/logo-signet-auf-tanne.svg',
  logoInk: './assets/ci/logo-signet-auf-tinte.svg',
  wordmark: './assets/ci/wortmarke-standard.svg',
  wordmarkLight: './assets/ci/wortmarke-hell-auf-dunkel.svg',
  signet: './assets/ci/signet.svg',
  house: './assets/ci/haus.svg',
  speechBubble: './assets/ci/sprechblase.svg',
  calendar: './assets/ci/kalender.svg',
  pen: './assets/ci/stift.svg',
  sun: './assets/ci/sonne.svg',
  heart: './assets/ci/herz.svg',
  cloud: './assets/ci/wolke.svg',
  flower: './assets/ci/blume.svg',
  sparkle: './assets/ci/funkel.svg',
  umbrella: './assets/ci/schirm.svg',
  smiley: './assets/ci/smiley.svg',
  heartOutline: './assets/ci/herz-kontur.svg',
  plusBubble: './assets/ci/plus-blase.svg',
  oeJoy: './assets/ci/oe-freude.svg',
  oeCheer: './assets/ci/oe-jubel.svg',
  oeExcited: './assets/ci/oe-aufgeregt.svg',
  oeWonder: './assets/ci/oe-staunen.svg',
  oeShy: './assets/ci/oe-verlegen.svg',
  oeAngel: './assets/ci/oe-engel.svg',
  oeReindeer: './assets/ci/oe-rentier.svg',
  oeSanta: './assets/ci/oe-weihnachtsmann.svg',
  oeElf: './assets/ci/oe-wichtel.svg'
});
window.fvCiAsset = function ciAsset(name) {
  return window.FV_CI_ASSETS[name] || '';
};

/* Resolve declarative CI references after the DOM exists. */
(function applyCiAssets(){
  function apply(){
    document.querySelectorAll('[data-ci-asset]').forEach(function(node){
      const path=window.fvCiAsset(node.getAttribute('data-ci-asset'));
      if(path) node.setAttribute('src',path);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
})();
