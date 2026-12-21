// QA: trade economy properties. Random buy/sell/haggle sequences across all merchants and hero builds:
// gold never negative or NaN, merchant gold never negative, an item bought and sold back never makes a profit, quantities respected, no NaN prices.
const G = require('./core_bundle.cjs');
let seed = +(process.argv[2] || 7); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const probs = new Map(); const note = (k, v) => { if (!probs.has(k)) probs.set(k, v); };
let ops = 0, buys = 0, sells = 0, haggles = 0;
const merchants = Object.keys(G.TR.M);
for (let h = 0; h < 60; h++) {
  G.setSeed(500 + h); const cls = Object.keys(G.R.CLASSES)[h % 12];
  const pc = G.E.newChar({ name: 'Т' + h, race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[h % 5], gender: 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) });
  const st = G.DM.newState(pc, h + 1); st.pc.gold = Math.floor(rnd() * 3000); st.pc.lvl = 1 + Math.floor(rnd() * 15);
  for (let k = 0; k < 120; k++) {
    const id = merchants[Math.floor(rnd() * merchants.length)]; st.region = G.TR.M[id].region; st.turn += Math.floor(rnd() * 5);
    if (st.rep && G.TR.M[id].faction && rnd() < 0.2) st.rep[G.TR.M[id].faction] = Math.floor(rnd() * 7) - 3;
    let s; try { s = G.TR.shop(st, id); } catch (e) { note('shop throws ' + id, e.stack); continue; }
    const g0 = st.pc.gold, mg0 = s.gold, r = rnd(); ops++;
    try {
      if (r < 0.45 && s.stock.length) {
        const i = Math.floor(rnd() * s.stock.length), row = s.stock[i], q = 1 + Math.floor(rnd() * 3), price = G.TR.buyPrice(st, id, { id: row.id, bonus: row.bonus });
        if (!isFinite(price) || price < 0) note('bad buy price', id + ' ' + row.id + ' ' + price);
        const qty0 = row.qty, inv0 = st.pc.inv.length, res = G.TR.buy(st, id, i, q);
        if (res.ok) { buys++; const paid = g0 - st.pc.gold; if (paid <= 0 && price > 0) note('bought for free', id + ' ' + row.id + ' paid ' + paid);
          if (g0 < paid) note('bought without money', id); if (row.qty !== undefined && qty0 !== undefined && q > qty0) note('bought more than stock', id + ' ' + row.id + ' ' + q + '>' + qty0);
          // sell it straight back: never a profit
          const ix = st.pc.inv.length - 1, it = st.pc.inv[ix]; if (it && it.id === row.id && !G.TR.canSell(st, id, it)) { const gb = st.pc.gold; const rs = G.TR.sell(st, id, ix, 1); if (rs.ok) { sells++; const got = st.pc.gold - gb; if (got > price) note('buy-sell profit', id + ' ' + row.id + ' buy ' + price + ' sell ' + got); } } }
        else if (st.pc.gold !== g0) note('failed buy changed gold', id + ' ' + JSON.stringify(res));
      } else if (r < 0.8 && st.pc.inv.length) {
        const ix = Math.floor(rnd() * st.pc.inv.length), it = st.pc.inv[ix], why = G.TR.canSell(st, id, it), p = G.TR.sellPrice(st, id, it);
        if (!isFinite(p) || p < 0) note('bad sell price', id + ' ' + it.id + ' ' + p);
        const cnt0 = it.qty || 1, q = 1 + Math.floor(rnd() * 4), res = G.TR.sell(st, id, ix, q);
        if (res.ok) { sells++; if (why) note('sold a forbidden item', id + ' ' + it.id + ' ' + why); if (q > cnt0 && st.pc.gold - g0 > p * cnt0) note('sold more than owned', id + ' ' + it.id); if (s.gold < 0) note('merchant gold negative', id + ' ' + s.gold); }
        else if (st.pc.gold !== g0) note('failed sell changed gold', id);
      } else if (G.TR.canHaggle(st, id)) {
        const sk = ['persuasion', 'deception', 'intimidation'][Math.floor(rnd() * 3)], res = G.TR.haggle(st, id, sk); if (res.ok) haggles++;
        if (res.ok && G.TR.canHaggle(st, id)) note('haggle twice in a row allowed', id);
      }
    } catch (e) { note('throws: ' + String(e.message).slice(0, 60), e.stack.split('\n').slice(0, 3).join(' | ')); }
    if (!(st.pc.gold >= 0) || !isFinite(st.pc.gold)) note('hero gold broken', id + ' ' + st.pc.gold);
    if (!(s.gold >= 0) || !isFinite(s.gold)) note('merchant gold broken', id + ' ' + s.gold + ' was ' + mg0);
    if (st.pc.inv.some(x => !x || (x.qty !== undefined && !(x.qty >= 1)))) note('inventory qty broken', JSON.stringify(st.pc.inv.filter(x => !x || !(x.qty >= 1)).slice(0, 2)));
  }
}
for (const [k, v] of probs) console.log('---', k, '\n   ', v);
console.log('ops', ops, 'buys', buys, 'sells', sells, 'haggles', haggles);
console.log(probs.size ? 'QA_TRADE FAILED ' + probs.size : 'QA_TRADE OK ' + ops);
process.exit(probs.size ? 1 : 0);
