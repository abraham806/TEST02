{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const M = window.Motion;
const HOVER = matchMedia("(hover:hover)").matches;
const EASE = "cubic-bezier(.2,.8,.2,1)";
const ready = M && !RM;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const DEMO = "https://claude.ai/artifact/XsGQ8L7QZjoc9SLQyj13fW";
const fmtF = n => n.toLocaleString("fr-FR").replace(/ | /g, " ");

/* Déclencheur « à l'écran » stable, partagé par toutes les animations.
   Mesure la position réelle dans la page (offsetTop), que les animations ne déplacent jamais,
   et utilise deux seuils : on démarre quand `amount` de l'élément est visible, on n'arrête
   qu'une fois l'élément complètement sorti. Plus de boucle ni de clignotement au bord de l'écran. */
const watchView = (() => {
  const items = [];
  const docTop = el => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };
  const check = () => {
    const vt = scrollY, vb = vt + innerHeight;
    for (const it of items) {
      const el = it.el; if (!el.isConnected || !el.offsetParent) continue;
      const top = docTop(el), h = el.offsetHeight || 1, bot = top + h;
      const vis = Math.max(0, Math.min(bot, vb) - Math.max(top, vt)) / Math.min(h, innerHeight);
      if (!it.on && vis >= it.amount) { it.on = true; it.leave = it.enter({target:el, from:top > vt ? "bas" : "haut"}); }
      else if (it.on && vis <= 0) { it.on = false; typeof it.leave === "function" && it.leave({target:el, to:bot <= vt ? "haut" : "bas"}); }
    }
  };
  let pend = 0;
  const req = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; check(); }); };
  addEventListener("scroll", req, {passive:true}); addEventListener("resize", req);
  addEventListener("load", req);
  new ResizeObserver(req).observe(document.documentElement);
  return (target, enter, {amount = .12} = {}) => {
    const els = typeof target === "string" ? $$(target) : target instanceof Element ? [target] : [...target];
    els.forEach(el => items.push({el, enter, amount, on:false, leave:null}));
    req();
  };
})();

/* =============== Contenu =============== */
const TESTI = [
  {i:"AD", bg:"#0F0F10", n:"Aïcha D.", r:"Monteuse vidéo", q:"Cette plateforme a réuni tous mes téléchargements au même endroit : suivre chaque fichier est devenu facile, et je prépare mes contenus plus vite, sans perdre de temps sur des sites pleins de pubs."},
  {i:"MK", bg:"linear-gradient(135deg,#B3161D,#FF7A6B)", n:"Moussa K.", r:"Créateur TikTok", q:"Avant, je téléchargeais des vidéos d'une heure pour en garder trente secondes. Maintenant je choisis la partie avant de lancer, et mes extraits sont prêts pour le montage en quelques secondes."},
  {i:"SB", bg:"#55555C", n:"Sophie B.", r:"Formatrice", q:"Je prépare mes formations hors ligne sans dépendre du Wi-Fi de la salle. L'interface est claire, la qualité est au rendez-vous et il n'y a aucune pub."}
];
const PLANS = [
  {h:"Gratuit", d:"Pour découvrir Récup et dépanner de temps en temps.", m:0, y:0, b:"Commencer gratuitement", li:["5 téléchargements par jour","Qualité jusqu'en 720p","Audio MP3 inclus","Extraits jusqu'à 1 minute","Test de connexion"]},
  {h:"Pro", tag:"Populaire", d:"Pour les créateurs qui téléchargent chaque semaine.", m:2500, y:2000, b:"Passer à Pro", li:["Tout le plan Gratuit","Téléchargements illimités","Qualité jusqu'en 4K","Extraits illimités, coupe précise","Playlists entières"], hl:1},
  {h:"Studio", d:"Pour les équipes et les gros volumes.", m:6500, y:5200, b:"Choisir Studio", li:["Tout le plan Pro","3 téléchargements en parallèle","Jusqu'à 3 ordinateurs","Historique et dossiers","Support prioritaire"]}
];
const FAQ = [
  ["Est-ce qu'il y a une formule gratuite ?", "Oui. Le plan Gratuit permet 5 téléchargements par jour jusqu'en 720p, MP3 compris. Pro et Studio débloquent l'illimité, la 4K, les playlists et la coupe précise."],
  ["Je peux l'utiliser depuis mon téléphone ?", "Oui. Lance Récup sur ton PC et ouvre l'adresse affichée depuis ton téléphone, sur le même Wi-Fi. « Enregistrer » envoie le fichier sur le téléphone."],
  ["Comment je l'installe ?", "Installe Python une fois (en cochant « Add python.exe to PATH »), puis double-clique sur « Lancer Recup.bat ». Tout le reste s'installe et se met à jour tout seul."],
  ["Coupe rapide ou coupe précise ?", "La rapide est instantanée et sans perte, calée sur l'image clé la plus proche (1 à 2 s près). La précise coupe à l'image près en réencodant l'extrait."],
  ["Mes fichiers passent-ils par un serveur ?", "Non. La vidéo va directement de la plateforme vers ton dossier « Telechargements »."],
  ["J'ai le droit de tout télécharger ?", "Récup est pensé pour un usage personnel : tes propres vidéos, les contenus libres de droits ou ceux pour lesquels tu as l'autorisation."],
  ["Une playlist entière, c'est possible ?", "Oui, avec Pro ou Studio. Colle le lien de la playlist et active « Playlist entière » : toutes les vidéos arrivent d'un coup, dans le format et la qualité choisis."],
  ["Ça marche avec d'autres sites que YouTube ?", "Oui, avec la plupart des sites vidéo publics : Vimeo, Dailymotion, X, Facebook… Il suffit de coller le lien de la page de la vidéo."]
];
const CH = [["MP4","4K 2160p",1],["MP3","192 kbps"],["MP4","1080p",1],["✂","Extraits"],["▶","Playlists"],["MP4","720p",1],["t=","Liens ?t="],["MP3","Podcasts"],["MP4","480p",1],["✂","Coupe précise"]];
const DAYS = [["Lun",.38],["Mar",.52],["Mer",.44],["Jeu",.66],["Ven",.48],["Sam",.92],["Dim",.6],["Lun",.4],["Mar",.57],["Mer",.35]];

$("#plans").innerHTML = PLANS.map((p,k) => `<article class="plan up${p.hl?" hl":""}"><div class="top"><h4>${p.h}${p.tag?`<em>${p.tag}</em>`:""}</h4><p class="d">${p.d}</p><div class="v"><span class="amt" data-k="${k}">${fmtF(p.m)}</span> F <small>/ mois</small></div><div class="yr" data-k="${k}">${p.m ? "" : "Pour toujours"}</div><a class="go" href="${DEMO}">${p.b}</a></div><ul><li class="t">Inclus :</li>${p.li.map(l => `<li><i>${CHECK}</i>${l}</li>`).join("")}</ul></article>`).join("");
{ const card = (f,i) => `<div class="q up${i===2?" open":""}"><button type="button" aria-expanded="${i===2}"><span class="n">${String(i+1).padStart(2,"0")}</span><span class="t">${f[0]}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button><div class="a"><p>${f[1]}</p></div></div>`;
  const half = Math.ceil(FAQ.length / 2);   // deux colonnes indépendantes : ouvrir une question ne décale que sa colonne
  $("#faqList").innerHTML = [FAQ.slice(0, half), FAQ.slice(half)].map((col, c) => `<div class="faqcol">${col.map((f, k) => card(f, c * half + k)).join("")}</div>`).join(""); }
$("#word").innerHTML = `<span class="wi">${"Récup".split("").map(c => `<span>${c}</span>`).join("")}</span>`;
const chip = c => `<span class="chip${c[2]?" r":""}"><b>${c[0]}</b>${c[1]}</span>`;
$("#chips").innerHTML = [0,1].map(r => { const list = r ? [...CH].reverse() : CH; return `<div class="crow">${[...list, ...list, ...list].map(chip).join("")}</div>`; }).join("");
$("#bars").insertAdjacentHTML("beforeend", DAYS.map((d,i) => `<div class="bar${i===5?" on":""}" data-v="${(d[1]*4.6).toFixed(1).replace(".",",")} Go" style="--h:${d[1]*100}%;--i:${i}"><i></i><span>${d[0]}</span></div>`).join(""));
$("#cols").innerHTML = Array.from({length:36}, () => "<i></i>").join("");
$("#wave").innerHTML = Array.from({length:48}, (_,i) => `<i style="--d:${(Math.sin(i*1.7)*.5+.5).toFixed(2)};height:${30 + Math.abs(Math.sin(i*.42))*70}%"></i>`).join("");
$("#tq").innerHTML = TESTI.map((t,i) => `<p class="${i?"":"on"}"><q>${t.q}</q></p>`).join("");
$("#who").innerHTML = TESTI.map((t,i) => `<button type="button" role="tab" aria-selected="${!i}" aria-label="Avis de ${t.n}" class="${t.bg.includes("gradient") ? "r" : ""}" style="background:${t.bg}">${t.i}</button>`).join("");

/* =============== Nav : fond au scroll + indicateur =============== */
/* barre de navigation : reste dans l'en-tête et part avec le scroll (pas de superposition) */
{
  const pill = $("#navPill"), ind = $("#navInd"), links = $$("#navPill a");
  let active = links[0];
  const place = a => { ind.style.left = a.offsetLeft + "px"; ind.style.width = a.offsetWidth + "px"; links.forEach(l => l.classList.toggle("on", l === a)); };
  requestAnimationFrame(() => place(active));
  links.forEach(a => { a.addEventListener("pointerenter", () => place(a)); a.addEventListener("focus", () => place(a)); });
  pill.addEventListener("pointerleave", () => place(active));
  addEventListener("resize", () => place(active));
  const secs = links.map(a => { const h = a.getAttribute("href"); return h.startsWith("#") ? $(h) : null; });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { active = links[secs.indexOf(e.target)]; place(active); } }), {rootMargin:"-45% 0px -50% 0px"});
  secs.forEach(sc => sc && io.observe(sc));
}

/* =============== Survol fluide (une seule boucle par élément) =============== */
function smooth(el, apply, k = .14) {
  const cur = {}, tgt = {}; let raf = 0;
  const tick = () => {
    let moving = false;
    for (const key in tgt) { const d = tgt[key] - (cur[key] ?? 0); cur[key] = (cur[key] ?? 0) + d * k; if (Math.abs(d) > .002) moving = true; }
    apply(cur);
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  return vals => { Object.assign(tgt, vals); if (!raf) raf = requestAnimationFrame(tick); };
}
if (!RM) {
  [...$$(".tilt"), $("#fcard"), $("#hcard")].forEach(el => {
    const set = smooth(el, c => { el.style.transform = `perspective(900px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) translateY(${c.ty}px)`; el.style.setProperty("--sx", c.sx + "%"); el.style.setProperty("--sy", c.sy + "%"); });
    set({rx:0, ry:0, ty:0, sx:30, sy:20});
    const host = el.id === "fcard" ? el.closest(".panel") : el.id === "hcard" ? el.closest(".mock-zone") : el;
    host.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const s = el.id === "fcard" ? 16 : el.id === "hcard" ? 10 : 7;
      set({rx:(.5 - y) * s, ry:(x - .5) * s, ty:-4, sx:x * 100, sy:y * 100});
    });
    host.addEventListener("pointerleave", () => set({rx:0, ry:0, ty:0, sx:30, sy:20}));
  });
  if (HOVER) $$(".magnetic").forEach(b => {
    const set = smooth(b, c => b.style.transform = `translate(${c.x}px,${c.y}px)`, .18);
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); set({x:(e.clientX - r.left - r.width/2) * .22, y:(e.clientY - r.top - r.height/2) * .3}); });
    b.addEventListener("pointerleave", () => set({x:0, y:0}));
  });
  ["#fcard", "#hcard"].forEach(id => $(id).animate([{translate:"0 0"},{translate:"0 -8px"},{translate:"0 0"}], {duration:4200, iterations:Infinity, easing:"ease-in-out"}));
}

/* =============== Apparitions réversibles =============== */
if (ready) {
  document.documentElement.classList.add("anim");
  const {animate, inView, scroll} = M;
  // Deux seuils (hystérésis) : apparaît à 12 % visible, ne disparaît qu'une fois complètement sorti.
  // Sans ça, le glissement de l'apparition fait ressortir l'élément de l'écran → clignotement en boucle.
  const show = (el, down) => {
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains("up")) : [];
    const delay = Math.min(sib.indexOf(el), 5) * 70;
    el.getAnimations().forEach(a => a.id === "rv" && a.cancel());
    const a = el.animate([{opacity:0, translate:`0 ${down ? 34 : -34}px`, filter:"blur(4px)"},{opacity:1, translate:"0 0", filter:"blur(0)"}], {duration:750, delay, easing:EASE, fill:"forwards"}); a.id = "rv";
    el.querySelectorAll("[data-count]").forEach(c => {
      const to = +c.dataset.count, dec = +c.dataset.dec || 0, fmt = v => v.toFixed(dec).replace(".", ",");
      c._cnt && c._cnt.stop && c._cnt.stop();
      c._cnt = animate(0, to, {duration:1.5, delay:delay / 1000, easing:[.2,.8,.2,1], onUpdate:v => c.textContent = fmt(v)});
    });
  };
  const hide = (el, up) => {
    el.getAnimations().forEach(x => x.id === "rv" && x.cancel());
    const b = el.animate([{opacity:1, translate:"0 0"},{opacity:0, translate:`0 ${up ? -34 : 34}px`}], {duration:300, easing:"ease-in", fill:"forwards"}); b.id = "rv";
    el.querySelectorAll("[data-count]").forEach(c => { c._cnt && c._cnt.stop && c._cnt.stop(); c.textContent = (0).toFixed(+c.dataset.dec || 0); });
  };
  watchView(".up", ({target, from}) => { show(target, from === "bas"); return ({to}) => hide(target, to === "haut"); });
  watchView("#heroTitle", () => {
    $$("#heroTitle .ln>span").forEach((s,i) => s.animate([{transform:"translateY(110%) rotate(3deg)"},{transform:"none"}], {duration:950, delay:120 + i*120, easing:EASE, fill:"both"}));
    return () => $$("#heroTitle .ln>span").forEach(s => s.animate([{transform:"none"},{transform:"translateY(110%)"}], {duration:300, fill:"both"}));
  });
  // la capture se redresse avec le scroll
  scroll(animate("#browser", {transform:["rotateX(22deg) scale(.9) translateY(30px)","rotateX(0deg) scale(1) translateY(0)"]}, {ease:"linear"}), {target:$("#browser"), offset:["start end","start 0.3"]});
  $$(".gtext").forEach(t => scroll(p => t.style.backgroundPosition = `${100 - p*100}% 0`, {target:t, offset:["start end","end start"]}));
  { const ls = $$("#word .wi>span"); scroll(p => ls.forEach((l,i) => { const q = Math.min(1, Math.max(0, p * 1.8 - i * .12)); l.style.transform = `translateY(${(1-q)*70}%)`; l.style.opacity = .25 + q * .75; }), {target:$("footer"), offset:["start end","end end"]}); }
  // compteurs : suivent l'apparition de leur carte (voir show / hide plus haut)
}
const replay = (el, on, off, amount = .35) => { if (!el) return; if (!ready) { on(); return; } watchView(el, () => { on(); return off; }, {amount}); };

/* =============== Capture : scénario humain — clic, clic droit, Coller, Analyser =============== */
{
  const shot = $("#shot"), cur = $("#cursor"), ring = $("#ring"), fld = $("#fld"), txt = $("#fldTxt"), ph = $("#fldPh"),
        fring = $("#fring"), ctx = $("#ctx"), paste = $("#ctxPaste"), bp = $("#bpress");
  const URL_TXT = "https://youtu.be/dQw4w9WgXcQ?t=754";
  const P = {x:62, y:97};                        // position en % de la capture
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const place = () => { cur.style.transform = `translate(${P.x / 100 * shot.clientWidth}px, ${P.y / 100 * shot.clientHeight}px)`; };
  const pct = el => { const r = el.getBoundingClientRect(), s = shot.getBoundingClientRect(); return {x:(r.left - s.left + r.width * .45) / s.width * 100, y:(r.top - s.top + r.height * .55) / s.height * 100}; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  // déplacement « à la main » : arc léger, accélère puis freine, petit dépassement puis correction
  const move = (tx, ty) => new Promise(done => {
    const x0 = P.x, y0 = P.y, dx = tx - x0, dy = ty - y0, dist = Math.hypot(dx, dy * .56);
    const side = Math.random() < .5 ? -1 : 1, bend = (.12 + Math.random() * .1) * side;
    const c1 = {x:x0 + dx * .3 - dy * bend, y:y0 + dy * .3 + dx * bend * .56};
    const c2 = {x:x0 + dx * .78 - dy * bend * .4, y:y0 + dy * .78 + dx * bend * .2};
    const over = {x:tx + dx / (dist || 1) * 1.1, y:ty + dy / (dist || 1) * 1.1};   // dépasse un peu la cible
    const T = 420 + dist * 13 + Math.random() * 120, T2 = 170, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / T);
      if (k < 1) {
        const e = ease(k), u = 1 - e;
        P.x = u*u*u*x0 + 3*u*u*e*c1.x + 3*u*e*e*c2.x + e*e*e*over.x + Math.sin(now / 37) * .08;
        P.y = u*u*u*y0 + 3*u*u*e*c1.y + 3*u*e*e*c2.y + e*e*e*over.y + Math.cos(now / 41) * .12;
        place(); requestAnimationFrame(step);
      } else {
        const t1 = performance.now();
        const settle = n => { const q = Math.min(1, (n - t1) / T2), e = 1 - Math.pow(1 - q, 3);
          P.x = over.x + (tx - over.x) * e; P.y = over.y + (ty - over.y) * e; place();
          q < 1 ? requestAnimationFrame(settle) : done(); };
        requestAnimationFrame(settle);
      }
    };
    requestAnimationFrame(step);
  });
  const click = async () => {
    cur.firstElementChild.animate([{transform:"scale(1)"},{transform:"scale(.86)"},{transform:"scale(1)"}], {duration:180, easing:"ease-out"});
    ring.style.left = P.x + "%"; ring.style.top = P.y + "%";
    ring.animate([{opacity:.9, transform:"scale(.45)"},{opacity:0, transform:"scale(1.5)"}], {duration:520, easing:"ease-out"});
    await sleep(160);
  };
  const reset = () => { txt.textContent = ""; ph.style.display = ""; fld.classList.remove("focus"); fring.classList.remove("on"); ctx.classList.remove("on"); paste.classList.remove("hv"); };
  const run = async () => {
    place();
    while (true) {
      reset();
      await sleep(700);
      // 1. clic dans le champ
      await move(36 + Math.random() * 4, 57.4 + Math.random() * 1); await sleep(120);
      await click(); fld.classList.add("focus"); fring.classList.add("on");
      await sleep(650);
      // 2. clic droit → menu contextuel (s'ouvre vers le bas, comme dans Chrome)
      await click();
      ctx.style.left = P.x + "%"; ctx.style.bottom = "auto"; ctx.style.top = P.y + "%";
      ctx.classList.add("on");
      await sleep(380);
      // 3. survol puis clic sur « Coller »
      const c = pct(paste); await move(c.x, c.y);
      paste.classList.add("hv"); await sleep(260);
      await click(); ctx.classList.remove("on");
      ph.style.display = "none"; txt.textContent = URL_TXT; txt.classList.add("sel");
      await sleep(420); txt.classList.remove("sel");
      await sleep(500);
      // 4. « Analyser »
      await move(73.8 + Math.random() * 1.4, 57.4 + Math.random() * 1); await sleep(160);
      await click();
      bp.animate([{opacity:0},{opacity:1, offset:.25},{opacity:1, offset:.6},{opacity:0}], {duration:620, easing:"ease-out"});
      bp.firstElementChild.animate([{transform:"scale(1)", boxShadow:"0 0 0 rgba(227,38,46,0)"},{transform:"scale(.95)", boxShadow:"0 .6cqw 2.2cqw rgba(227,38,46,.75)", offset:.35},{transform:"scale(1)", boxShadow:"0 .4cqw 1.4cqw rgba(227,38,46,.45)"}], {duration:620, easing:"cubic-bezier(.3,1.4,.5,1)"});
      fld.classList.remove("focus"); fring.classList.remove("on");
      await sleep(1300);
      // 5. retour au repos, en bas
      await move(58 + Math.random() * 8, 96); await sleep(900);
    }
  };
  addEventListener("resize", place);
  if (RM) { ph.style.display = "none"; txt.textContent = URL_TXT; P.x = 74; P.y = 58; place(); }
  else requestAnimationFrame(run);
}

/* =============== Bento : barres, formats, courbe =============== */
replay($("#bars"), () => { $$("#bars .bar").forEach(b => b.style.setProperty("--k", 1)); setTimeout(() => window.__pickBar && window.__pickBar(), 950); }, () => $$("#bars .bar").forEach(b => b.style.setProperty("--k", 0)));
if (ready) $$("#bars .bar").forEach(b => b.style.setProperty("--k", 0));
replay($("#anPanel"), () => $("#anPanel").classList.add("in"), () => $("#anPanel").classList.remove("in"));
{
  const bars = $$("#bars .bar"), tip = $("#tip"), box = $("#bars");
  const pick = b => {
    bars.forEach(x => x.classList.toggle("on", x === b));
    tip.textContent = b.dataset.v;
    const r = b.getBoundingClientRect(), R = box.getBoundingClientRect();
    tip.style.left = (r.left - R.left + r.width / 2) + "px";
    tip.style.top = (b.querySelector("i").getBoundingClientRect().top - R.top - 40) + "px";
  };
  bars.forEach(b => { b.addEventListener("pointerenter", () => pick(b)); b.addEventListener("pointerdown", () => pick(b)); });
  $("#barsPanel").addEventListener("pointerleave", () => pick(bars[5]));
  window.__pickBar = () => pick(bars[5]);
  setTimeout(window.__pickBar, 1100); addEventListener("resize", window.__pickBar);
}
{
  const rows = $$("#chips .crow"); let dir = 1, lastY = scrollY, boost = 0; const x = [0, 0];
  addEventListener("scroll", () => { const d = scrollY - lastY; if (d) { dir = d > 0 ? 1 : -1; boost = Math.min(10, Math.abs(d) * .3); } lastY = scrollY; }, {passive:true});
  let hover = false; $("#chips").addEventListener("pointerenter", () => hover = true); $("#chips").addEventListener("pointerleave", () => hover = false);
  rows.forEach((r,i) => x[i] = i ? -r.scrollWidth / 3 : 0);
  const loop = () => {
    if (!RM) {
      const v = (hover ? .15 : .55) + boost; boost *= .92;
      rows.forEach((r,i) => { const w = r.scrollWidth / 3; x[i] += (i ? 1 : -1) * dir * v; if (x[i] < -w) x[i] += w; if (x[i] > 0) x[i] -= w; r.style.transform = `translateX(${x[i]}px)`; });
    }
    requestAnimationFrame(loop);
  };
  loop();
}
{
  const pts = [8,12,10,18,15,26,22,30,27,38,33,42,36,48,44,40,52,47,58,54];
  const W = 300, H = 90, X = i => i / (pts.length - 1) * W, Y = v => H - 8 - v / 62 * (H - 16);
  let d = `M${X(0)} ${Y(pts[0])}`;
  for (let i = 1; i < pts.length; i++) { const xm = (X(i-1) + X(i)) / 2; d += ` C${xm} ${Y(pts[i-1])} ${xm} ${Y(pts[i])} ${X(i)} ${Y(pts[i])}`; }
  $("#anL").setAttribute("d", d); $("#anF").setAttribute("d", d + ` L${W} ${H} L0 ${H}Z`);
  const svg = $("#anSvg"), dot = $("#anDot"), lab = $("#anLab"), panel = $("#anPanel");
  const show = fx => {
    const i = Math.round(Math.min(1, Math.max(0, fx)) * (pts.length - 1));
    const r = svg.getBoundingClientRect(), P = panel.getBoundingClientRect();
    const px = r.left - P.left + X(i) / W * r.width, py = r.top - P.top + Y(pts[i]) / H * r.height;
    dot.style.left = lab.style.left = px + "px"; dot.style.top = lab.style.top = py + "px";
    lab.textContent = (pts[i] / 2.2).toFixed(1).replace(".", ",") + " Mbit/s";
  };
  const move = e => { const r = svg.getBoundingClientRect(); show((e.clientX - r.left) / r.width); };
  panel.addEventListener("pointermove", move); panel.addEventListener("pointerdown", move);
  panel.addEventListener("pointerleave", () => show(.9));
  setTimeout(() => show(.9), 300); addEventListener("resize", () => show(.9));
}

/* =============== Étapes : une petite animation qui mime chaque geste =============== */
{
  const steps = $$("#steps .step"), scs = $$("#hstage .sc");
  // étape 3 : une image qui devient de plus en plus nette
  const s3 = scs[2], cv = s3.querySelector("canvas"), cx = cv.getContext("2d");
  const off = document.createElement("canvas"), ox = off.getContext("2d");
  const scene = (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1c2541"); g.addColorStop(.5, "#7a3c55"); g.addColorStop(.78, "#E3262E"); g.addColorStop(1, "#f2a541");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    for (let i = 0; i < 40; i++) { const x = (i * 97 % 101) / 101 * w, y = (i * 53 % 47) / 47 * h * .45; c.globalAlpha = .35 + (i % 4) * .15; c.fillRect(x, y, w / 320 * 1.6, w / 320 * 1.6); }
    c.globalAlpha = 1; c.fillStyle = "#FFD58A"; c.beginPath(); c.arc(w * .62, h * .62, h * .2, 0, 7); c.fill();
    const ridge = (base, amp, col, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= 60; x++) c.lineTo(w * x / 60, h * (base - amp * Math.abs(Math.sin(x * f) + .5 * Math.sin(x * f * 2.7)))); c.lineTo(w, h); c.fill(); };
    ridge(.78, .22, "#4b1f35", .23); ridge(.9, .16, "#2a1222", .31);
    c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = w / 320;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w * (.08 + i * .03), h * .86); c.lineTo(w * (.08 + i * .03), h * .97); c.stroke(); }
  };
  const draw = res => { off.width = res; off.height = Math.round(res * 9 / 16); scene(ox, off.width, off.height);
    cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, 320, 180); cx.drawImage(off, 0, 0, 320, 180); };
  s3.querySelector(".wv").innerHTML = Array.from({length:28}, (_, i) => `<i style="--d:${(i * .37) % 1}"></i>`).join("");
  draw(16);
  // étape 4 : progression, débit et courbe
  const s4 = scs[3], pc = s4.querySelector(".pc"), sp = s4.querySelector(".sp"), ar = s4.querySelector(".ar"), bar = s4.querySelector(".pbar i"), sm = s4.querySelector(".nm small");
  const resetDl = () => { pc.textContent = "0 %"; pc.classList.remove("ok"); bar.style.width = "0"; sp.setAttribute("d", ""); ar.setAttribute("d", ""); sm.textContent = "Démarrage…"; };
  const runDl = () => {
    const t0 = performance.now(), D = 2400, pts = []; let raf;
    const f = now => {
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 1.6);
      const v = 38 + Math.sin(now / 170) * 4 + Math.sin(now / 67) * 2.5;
      pts.push([k * 300, 40 - (v - 28) * 1.6]);
      const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
      sp.setAttribute("d", d); ar.setAttribute("d", d + `L${pts.at(-1)[0].toFixed(1)} 46L0 46Z`);
      bar.style.width = (e * 100) + "%"; pc.textContent = Math.round(e * 100) + " %";
      sm.textContent = `${v.toFixed(1).replace(".", ",")} Mbit/s · ${Math.round(410 * e)} / 410 Mo`;
      if (k < 1) raf = requestAnimationFrame(f); else { pc.textContent = "Terminé ✓"; pc.classList.add("ok"); sm.textContent = "410 Mo · dans Téléchargements"; }
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  };
  // chronologie de chaque scène : [instant en ms, action] ; la dernière valeur relance la boucle
  const Q = ["360p", "720p", "1080p", "4K"], RES = [16, 40, 96, 320];
  const quality = i => () => { draw(RES[i]); s3.querySelector(".qb").textContent = Q[i]; s3.querySelectorAll(".qrow3 span").forEach((s, k) => s.classList.toggle("act", k === i)); };
  const T = [
    {end:5600, at:[[350,"k1"],[650,"k2"],[1500,"k3"],[2250,"k4"],[2450,"k5"],[3100,"k6"]]},
    {end:6400, at:[[300,"k1"],[800,"k2"],[1450,"k3"],[2550,"k4"],[3200,"k5"],[4300,"k6"]]},
    {end:6800, at:[[300,quality(0)],[1150,quality(1)],[2000,quality(2)],[2850,quality(3)],[4300,"mp3"]],
     reset:() => { draw(16); s3.querySelector(".qb").textContent = "360p"; s3.querySelectorAll(".qrow3 span").forEach(s => s.classList.remove("act")); }},
    {end:7200, at:[[300,runDl],[3000,"k1"],[3300,"k2"],[3900,"k3"],[4550,"k4"],[4780,"k5"]], reset:resetDl}
  ];
  let cur = -1, timers = [], stops = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; stops.forEach(f => f && f()); stops = []; };
  const start = i => {
    const el = scs[i], t = T[i];
    el.classList.add("rs"); el.className = el.className.replace(/\b(k\d|mp3|out)\b/g, "").trim(); t.reset && t.reset();
    void el.offsetWidth; el.classList.remove("rs");
    if (RM) { t.at.forEach(([, a]) => typeof a === "string" ? el.classList.add(a) : null); return; }
    t.at.forEach(([ms, a]) => timers.push(setTimeout(() => { if (typeof a === "string") el.classList.add(a); else stops.push(a()); }, ms)));
    timers.push(setTimeout(() => el.classList.add("out"), t.end - 380));
    timers.push(setTimeout(() => { clear(); start(i); }, t.end));
  };
  const go = i => {
    if (i === cur) return; cur = i; clear();
    steps.forEach((s, k) => { s.classList.toggle("on", k === i); s.setAttribute("aria-pressed", k === i); });
    scs.forEach((s, k) => s.classList.toggle("on", k === i));
    start(i);
  };
  steps.forEach((s, i) => {
    s.setAttribute("tabindex", "0"); s.setAttribute("role", "button");
    s.addEventListener("pointerenter", () => go(i));
    s.addEventListener("click", () => go(i));
    s.addEventListener("focus", () => go(i));
  });
  go(0);
}

/* =============== Cartes de chiffres : survol, toucher, et lecture auto sur mobile =============== */
{
  const play = c => { c.classList.add("hov"); clearTimeout(c._t); c._t = setTimeout(() => c.classList.remove("hov"), 2600); };
  $$(".stat").forEach(c => c.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") play(c); }));
  if (!HOVER && ready) watchView(".stat", ({target}) => { setTimeout(() => play(target), 500); }, {amount:.7});
}

/* =============== Carte 4K : comparaison avant / après =============== */
{
  const box = $("#k4"), lo = box.querySelector("canvas.lo"), hi = box.querySelector("canvas.hi"), card = box.closest(".stat");
  // une petite scène pleine de détails fins, pour que la netteté se voie
  const scene = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1c2541"); g.addColorStop(.55, "#b52d3a"); g.addColorStop(.8, "#f2a541"); g.addColorStop(1, "#f6c27a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = (Math.sin(i * 91.7) * .5 + .5) * w, y = (Math.cos(i * 37.3) * .5 + .5) * h * .45; ctx.fillStyle = `rgba(255,255,255,${.35 + (i % 4) * .15})`; ctx.fillRect(x, y, Math.max(1, w / 260), Math.max(1, w / 260)); }
    ctx.fillStyle = "#ffd9a0"; ctx.beginPath(); ctx.arc(w * .68, h * .6, h * .16, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,220,170,.55)"; ctx.lineWidth = Math.max(1, w / 300);
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(w * .68 - h * .22, h * .6 + i * h * .025); ctx.lineTo(w * .68 + h * .22, h * .6 + i * h * .025); ctx.stroke(); }
    const ridge = (base, amp, col, seed) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= 40; x++) ctx.lineTo(w * x / 40, h * (base - Math.abs(Math.sin(x * .45 + seed)) * amp - Math.sin(x * 1.7 + seed) * amp * .2));
      ctx.lineTo(w, h); ctx.fill(); };
    ridge(.8, .2, "#5a2034", 1); ridge(.9, .14, "#2b1424", 3); ridge(.98, .08, "#140b12", 5);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = Math.max(1, w / 400);
    for (let i = 0; i < 9; i++) { const x = w * (.08 + i * .1); ctx.beginPath(); ctx.moveTo(x, h * .9); ctx.lineTo(x, h * .82); ctx.stroke(); }
  };
  const draw = () => {
    const r = box.getBoundingClientRect(), d = devicePixelRatio || 1, w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w || !h) return;
    hi.width = lo.width = w; hi.height = lo.height = h;
    scene(hi.getContext("2d"), w, h);
    const t = document.createElement("canvas"); t.width = Math.max(8, Math.round(w / 10)); t.height = Math.max(5, Math.round(h / 10));
    scene(t.getContext("2d"), t.width, t.height);
    const c = lo.getContext("2d"); c.imageSmoothingEnabled = false; c.drawImage(t, 0, 0, w, h);
  };
  draw(); addEventListener("resize", draw);
  let cur = 55, tgt = 55, follow = false, sweep = 0;
  card.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = box.getBoundingClientRect(); follow = true; tgt = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)); });
  card.addEventListener("pointerleave", () => follow = false);
  card.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") sweep = performance.now(); });
  const loop = now => {
    if (!follow) {
      if (sweep && now - sweep < 2600) { const p = (now - sweep) / 2600; tgt = 100 - 92 * Math.sin(p * Math.PI); }
      else { sweep = 0; tgt = RM ? 55 : 55 + Math.sin(now / 1400) * 14; }
    }
    cur += (tgt - cur) * (follow ? .25 : .08);
    box.style.setProperty("--x", cur.toFixed(2) + "%");
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // sur mobile, le balayage se lance aussi quand la carte apparaît
  if (!HOVER && ready) watchView(card, () => { sweep = performance.now() + 400; }, {amount:.7});
}

/* =============== Carte 100 % local : les fichiers arrivent dans le dossier du PC =============== */
{
  const list = $("#locList"), disk = $("#locDisk"), card = list.closest(".stat");
  const FILES = [
    ["MP4","Le discours qui a changé ma vision.mp4","48 Mo"],
    ["MP3","Podcast — épisode 12.mp3","62 Mo"],
    ["MP4","Tutoriel montage [extrait].mp4","21 Mo"],
    ["MP3","Voix off — intro.mp3","3 Mo"],
    ["MP4","Cours hors ligne — partie 3.mp4","186 Mo"],
    ["MP4","Clip 4K [extrait 00m12s].mp4","96 Mo"]
  ];
  const row = (f, done) => {
    const li = document.createElement("li");
    li.innerHTML = `<i class="${f[0] === "MP3" ? "a" : ""}">${f[0]}</i><span>${f[1]}</span>` + (done ? `<em class="ok">✓ ${f[2]}</em>` : `<span class="pg"><b></b></span>`);
    return li;
  };
  // état de départ : deux fichiers déjà là
  [FILES[1], FILES[0]].forEach(f => list.appendChild(row(f, true)));
  let k = 2, used = 42, busy = false;
  const fast = () => card.matches(":hover") || card.classList.contains("hov");
  const add = () => {
    if (busy) return; busy = true;
    const f = FILES[k++ % FILES.length], li = row(f, false);
    list.prepend(li);
    const cap = Math.max(2, Math.floor(list.clientHeight / 30));
    while (list.children.length > cap) list.lastElementChild.remove();
    const dur = fast() ? 650 : 1500;
    if (!RM) li.animate([{opacity:0, transform:"translateY(-100%)"},{opacity:1, transform:"none"}], {duration:350, easing:EASE});
    const bar = li.querySelector(".pg b");
    const a = bar.animate([{width:"0%"},{width:"100%"}], {duration:RM ? 1 : dur, easing:"cubic-bezier(.4,0,.2,1)", fill:"forwards"});
    a.onfinish = () => {
      li.querySelector(".pg").outerHTML = `<em class="ok">✓ ${f[2]}</em>`;
      if (!RM) li.animate([{background:"#FDECEC"},{background:"#fff"}], {duration:700});
      used = used >= 78 ? 38 : used + 6; disk.style.width = used + "%";
      busy = false;
    };
  };
  let last = 0;
  const loop = now => {
    const gap = fast() ? 800 : 2100;
    if (now - last > gap && !busy) { last = now; add(); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* =============== Avis : carrousel =============== */
{
  const ps = $$("#tq p"), bs = $$("#who button"), name = $("#whoName");
  let i = 0, timer = 0;
  const show = k => {
    i = k;
    ps.forEach((p,j) => p.classList.toggle("on", j === k));
    bs.forEach((b,j) => { b.classList.toggle("on", j === k); b.setAttribute("aria-selected", j === k); });
    name.innerHTML = `${TESTI[k].n}<small>${TESTI[k].r}</small>`;
  };
  const start = () => { clearInterval(timer); if (!RM) timer = setInterval(() => show((i + 1) % TESTI.length), 5200); };
  bs.forEach((b,k) => b.addEventListener("click", () => { show(k); start(); }));
  show(0); start();
}

/* =============== Modes =============== */
{
  const opts = $$("#mlist .mopt"), views = $$(".mv");
  let cur = 0, t0 = performance.now(), paused = false, inview = true;
  const DUR = 2100;
  const set = k => {
    cur = k; t0 = performance.now();
    opts.forEach((o,j) => { o.classList.toggle("on", j === k); o.setAttribute("aria-selected", j === k); o.querySelector(".bar").style.transform = "scaleX(0)"; });
    views.forEach((v,j) => v.classList.toggle("on", j === k));
  };
  opts.forEach((o,k) => { o.addEventListener("click", () => set(k)); o.addEventListener("pointerenter", () => HOVER && set(k)); });
  $(".modes").addEventListener("pointerenter", () => paused = true);
  $(".modes").addEventListener("pointerleave", () => { paused = false; t0 = performance.now(); });
  if (ready) watchView(".modes", () => { inview = true; set(0); return () => inview = false; }, {amount:.3});
  // qualité qui défile dans le mode « vidéo »
  const qs = $$("#mqrow span"); let qi = 0;
  // poignées de l'extrait qui respirent
  const mA = $("#mtlA"), mB = $("#mtlB"), mSel = $("#mtlSel");
  const fmt = t => `${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,"0")}`;
  let qTimer = 0;
  const loop = now => {
    if (!paused && inview && !RM) {
      const p = (now - t0) / DUR;
      opts[cur].querySelector(".bar").style.transform = `scaleX(${Math.min(1, p)})`;
      if (p >= 1) set((cur + 1) % opts.length);
    }
    if (cur === 0 && now - qTimer > 900 && !RM) { qTimer = now; qs.forEach(q => q.classList.remove("act")); qi = (qi + 1) % qs.length; qs[qi].classList.add("act"); $("#mq").textContent = qs[qi].textContent; $("#mfsize").textContent = ["2160p · 1,2 Go","1440p · 640 Mo","1080p · 410 Mo","720p · 186 Mo","480p · 92 Mo","360p · 54 Mo"][qi]; }
    if (cur === 1) {
      const w = RM ? 0 : (Math.sin(now / 900) + 1) / 2;
      const a = 20 + w * 18, b = 80 - w * 14, D = 1325;
      mA.style.left = a + "%"; mB.style.left = b + "%"; mSel.style.left = a + "%"; mSel.style.width = (b - a) + "%";
      $("#mtlAt").textContent = fmt(a / 100 * D); $("#mtlBt").textContent = fmt(b / 100 * D);
      $("#mdur").textContent = fmt((b - a) / 100 * D);
      $("#msave").textContent = Math.round(100 - (b - a)) + " %";
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* =============== Tarifs : mensuel / annuel =============== */
{
  const bill = $("#billing"), ind = $("#billInd"), btns = $$("#billing button");
  let mode = "m";
  const place = b => { ind.style.left = b.offsetLeft + "px"; ind.style.width = b.offsetWidth + "px"; };
  const setMode = m => {
    mode = m;
    btns.forEach(b => { const on = b.dataset.p === m; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); if (on) place(b); });
    $$(".plan .amt").forEach(el => {
      const p = PLANS[+el.dataset.k], to = m === "y" ? p.y : p.m, from = +el.dataset.v || (m === "y" ? p.m : p.y);
      el.dataset.v = to;
      if (ready && from !== to) M.animate(from, to, {duration:.6, easing:[.2,.8,.2,1], onUpdate:v => el.textContent = fmtF(Math.round(v / 100) * 100)});
      else el.textContent = fmtF(to);
      if (ready) el.closest(".v").animate([{transform:"translateY(-6px)", opacity:.4},{transform:"none", opacity:1}], {duration:450, easing:EASE});
    });
    $$(".plan .yr").forEach(el => { const p = PLANS[+el.dataset.k]; el.textContent = !p.m ? "Pour toujours" : m === "y" ? `Facturé ${fmtF(p.y * 12)} F par an` : `Soit ${fmtF(p.m * 12)} F par an`; });
  };
  btns.forEach(b => b.addEventListener("click", () => setMode(b.dataset.p)));
  requestAnimationFrame(() => setMode("m")); addEventListener("resize", () => place(btns.find(b => b.dataset.p === mode)));
}

/* =============== Bandeau : colonnes qui suivent la souris =============== */
{
  const cta = $("#cta"), cols = $$("#cols i"), n = cols.length;
  const cur = cols.map(() => .45);
  let mx = -1, tx = -1, on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(loop); }).observe(cta);
  const setX = e => { const r = cta.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; };
  cta.addEventListener("pointermove", setX);
  cta.addEventListener("pointerdown", setX);
  cta.addEventListener("pointerleave", () => tx = -1);
  cta.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") tx = -1; });
  function loop(now) {
    if (!on) return;
    if (tx >= 0) mx = mx < 0 ? tx : mx + (tx - mx) * .2;
    else mx = -1;
    const t = (now || 0) / 1000;
    for (let i = 0; i < n; i++) {
      const x = (i + .5) / n;
      let target;
      if (mx >= 0) { const d = (x - mx) / .13; target = .22 + .78 * Math.exp(-d * d / 2); }
      else target = RM ? .45 : .38 + .14 * Math.sin(t * 1.4 + i * .45);
      cur[i] += (target - cur[i]) * .12;
      cols[i].style.transform = `scaleY(${cur[i].toFixed(3)})`;
    }
    requestAnimationFrame(loop);
  }
}

/* =============== Pied de page : « RÉCUP » sur toute la largeur =============== */
{
  const word = $("#word"), inner = word.querySelector(".wi");
  const fit = () => {
    word.style.fontSize = "200px";
    const avail = word.clientWidth - 28, w = inner.scrollWidth;
    if (w) word.style.fontSize = (200 * avail / w) + "px";
  };
  fit(); addEventListener("resize", fit);
  document.fonts && document.fonts.ready.then(fit);
}

/* =============== FAQ : accordéon (une question ouverte à la fois) =============== */
{
  const qs = $$("#faqList .q");
  const setH = (q, open, anim) => {
    const a = q.querySelector(".a"), to = open ? a.scrollHeight : 0;
    q.classList.toggle("open", open); q.querySelector("button").setAttribute("aria-expanded", open);
    if (!anim || RM) { a.style.transition = "none"; a.style.height = open ? "auto" : "0px"; return; }
    a.style.transition = "none"; a.style.height = a.offsetHeight + "px"; void a.offsetHeight;
    a.style.transition = "height .45s cubic-bezier(.2,.8,.2,1)"; a.style.height = to + "px";
    a.addEventListener("transitionend", function e() { a.removeEventListener("transitionend", e); if (q.classList.contains("open")) a.style.height = "auto"; });
  };
  qs.forEach(q => setH(q, q.classList.contains("open"), false));
  qs.forEach(q => q.querySelector("button").addEventListener("click", () => {
    const open = !q.classList.contains("open");
    qs.forEach(o => { if (o !== q && o.classList.contains("open")) setH(o, false, true); });
    setH(q, open, true);
  }));
}

/* =============== Débris vidéo : flottent sur place, et dérivent avec le scroll (dans les deux sens) =============== */
{
  const I = {
    play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
    pause:'<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor"/>',
    like:'<path d="M7 10v10H4V10zm3 10h7.4a2 2 0 0 0 2-1.6l1.2-6A2 2 0 0 0 18.6 10H14V6a2 2 0 0 0-2-2l-2 6z" fill="currentColor"/>',
    down:'<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    share:'<path d="M14 5l6 6-6 6v-3.5c-5 0-8 1.5-10 5 .5-6 3.5-9.5 10-10.5z" fill="currentColor"/>',
    vol:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    film:'<rect x="4" y="5" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4" stroke="currentColor" stroke-width="2"/>',
    cut:'<circle cx="7" cy="17" r="2.8" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="17" cy="17" r="2.8" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 15 17.5 4M15 15 6.5 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    note:'<path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor"/>',
    chat:'<path d="M5 6h14v9H10l-4 3.5V15H5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>'
  };
  const TAGS = [["4K", 1], ["MP3"], ["HD"], ["1080p"], ["CC"], ["▶ 22:05", 1], ["MP4"], ["60 fps"]];
  const kinds = ["k-w","k-w","k-w","k-r","k-d","k-w","k-r","k-d"];
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const icons = Object.keys(I);
  const mk = (host, n, front) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const z = front ? .85 + rnd() * .15 : rnd();           // 0 = loin, 1 = près
      let x;
      if (front) x = rnd() < .5 ? 1 + rnd() * 7 : 92 + rnd() * 7;
      else x = rnd() < .82 ? (rnd() < .5 ? 1 + rnd() * 21 : 78 + rnd() * 21) : 30 + rnd() * 40;
      const central = !front && x > 25 && x < 75;
      const s = front ? 58 + rnd() * 30 : (central ? 34 + rnd() * 14 : 40 + z * 40);
      const el = document.createElement("div"); el.className = "d";
      const r = rnd();
      let inner;
      el.classList.add(pick(kinds)); inner = `<svg viewBox="0 0 24 24">${I[pick(icons)]}</svg>`;
      el.innerHTML = `<i>${inner}</i>`;
      el.style.setProperty("--s", s.toFixed(0) + "px");
      el.style.setProperty("--t", (3.2 + rnd() * 3.5).toFixed(2) + "s");
      el.style.setProperty("--dl", (-rnd() * 6).toFixed(2) + "s");
      el.style.setProperty("--r", ((rnd() - .5) * 40).toFixed(0) + "deg");
      const blur = 26;                                      // flou fort sur tous (même réglage que la vidéo du hero)
      el.style.filter = blur > .3 ? `blur(${blur.toFixed(1)}px)` : "";
      el.style.opacity = front ? .85 : (.8 * (central ? .35 : .5 + z * .5)).toFixed(2);
      el.style.left = x + "%";
      host.appendChild(el);
      out.push({el, y0: rnd(), k: front ? 1.1 + rnd() * .4 : .18 + z * .55, spin: (rnd() < .5 ? -1 : 1) * (.02 + rnd() * .05), z});
    }
    return out;
  };
  const small = innerWidth < 760;
  const P = [...mk($("#dbrBack"), small ? 6 : 12, false)];
  let H = innerHeight, sy = scrollY, last = scrollY, v = 0, raf = 0;
  const PAD = 140;
  const place = () => {
    for (const p of P) {
      const span = H + PAD * 2;
      let y = (p.y0 * span - sy * p.k) % span; if (y < 0) y += span; y -= PAD;
      const rot = sy * p.spin + v * .25 * (p.k);              // tourne avec le scroll, s'incline selon la vitesse
      const st = 1 + Math.min(.35, Math.abs(v) * .004 * p.k);  // s'étire un peu quand on scrolle vite
      p.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${(1 / Math.sqrt(st)).toFixed(3)},${st.toFixed(3)})`;
    }
  };
  const tick = () => {
    sy = scrollY; const dv = sy - last; last = sy;
    v += (dv - v) * .18;
    place();
    raf = Math.abs(v) > .05 || dv ? requestAnimationFrame(tick) : 0;
  };
  place();
  if (!RM) addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(tick); }, {passive:true});
  addEventListener("resize", () => { H = innerHeight; place(); });
}

/* =============== Bouton « retour en haut » =============== */
{
  const b = $("#totop");
  const f = () => b.classList.toggle("on", scrollY > innerHeight * .6);
  addEventListener("scroll", f, {passive:true}); f();
  b.addEventListener("click", () => scrollTo({top:0, behavior: RM ? "auto" : "smooth"}));
}

/* =============== Liens vers la page de téléchargement =============== */
// Dans l'aperçu en ligne, ils ouvrent la démo ; servis par Récup (PC ou GitHub), ils ouvrent la vraie page /telecharger
fetch("telecharger", {method:"HEAD"}).then(r => {
  if (r.ok && (r.headers.get("content-type") || "").includes("html"))
    $$('a[href="https://claude.ai/artifact/XsGQ8L7QZjoc9SLQyj13fW"]').forEach(a => a.href = "telecharger");
}).catch(() => {});
}
