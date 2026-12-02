/* Concession counter: real product photography, browse only. */
(() => {
'use strict';
const E = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P = (id, name, h) => ({ id, name, img: `art/shop/${id}.png`, h });
const fizzy = [P('t_coke','Coca-Cola'),P('t_cokevanilla','Coke Vanilla'),P('t_dietcoke','Diet Coke'),P('t_pepsi','Pepsi'),P('t_pepsimax','Pepsi Max'),P('t_fantalemon','Fanta Lemon'),P('t_fantaorange','Fanta Orange'),P('t_sevenup','7UP'),P('t_sevenupcherry','7UP Cherry'),P('t_sprite','Sprite'),P('t_tanora','Tanora'),P('t_lilt','Lilt'),P('t_lucozade','Lucozade'),P('t_sanpell','San Pellegrino'),P('t_cluborange','Club Orange'),P('t_clubrock','Club Rock Shandy'),P('drpepper','Dr Pepper 6 pack')];
const bottles = [P('club_trio','Club bottles'),P('t_cadet','Cadet Cola'),P('t_tk','Red TK'),P('t_football','Football Special'),P('t_barr','Barr Cream Soda'),P('coke_can','Coca-Cola can')];
const energy = ['absolutely','dragon','khaos','mojuice','monster','paradise','ultraviolet','zero'].map(k => P('mon_' + k, 'Monster ' + k));
const bars = [['crunchie','Crunchie'],['dairymilk','Dairy Milk'],['wispagold','Wispa Gold'],['wispa','Wispa'],['chomp','Chomp'],['twirl','Twirl'],['timeout','Time Out'],['doubledecker','Double Decker'],['fudge','Fudge'],['picnic','Picnic']].map(([k,n]) => P(k, n));
const crisps = [['taytoco','Tayto Cheese & Onion'],['taytosv','Tayto Salt & Vinegar'],['taytobacon','Tayto Smoky Bacon'],['hunkybuff','Hunky Dorys Buffalo'],['hunkysv','Hunky Dorys Salt & Vinegar'],['hunkycheese','Hunky Dorys Cheese'],['skips','Skips'],['snax','Snax'],['chipsticks','Chipsticks'],['mighty','Mighty Munch'],['meanies','Mega Meanies'],['onion','Jonnie Onion Rings'],['rancheros','Rancheros'],['waffles','Waffles'],['chickatees','Chickatees']].map(([k,n]) => P('tay_' + k, n));
const products = [...fizzy, ...bottles, ...energy, ...bars, ...crisps];
const tray = (list, cls) => `<div class="shelfTray ${cls}"><div class="trayItems">${list.map(p => `<img src="${p.img}" alt="${E(p.name)}" title="${E(p.name)}" loading="lazy" decoding="async">`).join('')}</div><i class="trayLip"></i></div>`;
const html = () => `
<p>Glass-fronted cinema-style concession counter with hot popcorn in paper bags, a Slush Puppie machine, cold drinks and a short shelf of crisps and chocolate. Browse only — nothing is for sale.</p>
<section class="snackCounter">
 <div class="snackTop"><span class="eyebrow">Concession counter / 01</span><h3>Hot popcorn</h3>
  <div class="popcornRig glassCounter">
    <div class="popcornGlass">
      <div class="popcornBag"><i></i><b>XTRA<br>POP</b><em>SALTED</em></div>
      <div class="paperBags">
        <span class="bag">🍿</span><span class="bag">🍿</span><span class="bag">🍿</span>
      </div>
    </div>
    <div class="popcornWarm"></div>
  </div>
  <p class="fine">Salted or sweet · paper bags · €3.00</p></div>
 <div class="snackTop slushTop"><span class="eyebrow">Slush Puppie / 02</span><h3>Iced slush</h3>
  <div class="slushMachine">
    <div class="slushTank red"><span>RED</span><em>Cherry</em></div>
    <div class="slushTank blue"><span>BLUE</span><em>Raspberry</em></div>
    <div class="slushBase">SLUSH PUPPIE</div>
  </div>
  <p class="fine">Red cherry · Blue raspberry · €2.50</p></div>
 <div class="snackShelfHead"><span class="eyebrow">Cold drinks / Fridge</span><h3>Fizzy &amp; energy</h3></div>
 <div class="snackShelf fridge shelves">${tray(energy,'cans')}${tray(fizzy.slice(0,8),'cans')}${tray(fizzy.slice(8),'cans')}${tray(bottles,'bottles')}</div>
 <div class="snackShelfHead"><span class="eyebrow">Confectionery gondola</span><h3>Chocolate bars</h3></div>
 <div class="snackShelf shelves bars">${tray(bars.slice(0,5),'bar')}${tray(bars.slice(5),'bar')}</div>
 <div class="snackShelfHead"><span class="eyebrow">Snack wall</span><h3>Irish crisps</h3></div>
 <div class="snackShelf shelves bags">${tray(crisps.slice(0,5),'bag')}${tray(crisps.slice(5,10),'bag')}${tray(crisps.slice(10),'bag')}</div>
 <div class="pickMix"><div class="mixArt"><img src="art/snacks/mms-pile.png" alt="Pick and mix sweets" loading="lazy" decoding="async"></div><div><span class="eyebrow">Pick &amp; mix</span><h3>50c a scoop</h3><p>Cola bottles, jellies and chocolate buttons, scooped into a paper bag. Display only.</p></div></div>
</section>
<div class="actions"><button data-action="close" class="primary">Back to the shop</button></div>`;
window.xvSnacks = { products, html };
})();
