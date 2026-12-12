/* =========================================================
   Barre de navigation partagée par toutes les pages de Récup.
   Pour une nouvelle page : <nav class="top" id="nav" data-page="ma-page"></nav>
   + une entrée dans PAGES ci-dessous. Les boutons propres à la page
   peuvent être placés dans la balise <nav> : ils restent à droite.
   ========================================================= */
(() => {
  const PAGES = [
    {id:"accueil",     label:"Accueil",     href:"/"},
    {id:"telecharger", label:"Télécharger", href:"/telecharger"}
  ];
  const nav = document.getElementById("nav");
  if (!nav) return;
  const page = nav.dataset.page;
  const home = nav.dataset.home || "/";               // adresse de l'accueil (différente dans l'aperçu en ligne)
  const hrefOf = p => p.id === "accueil" ? home : (nav.dataset["href" + p.id[0].toUpperCase() + p.id.slice(1)] || p.href);
  const extra = [...nav.children];                    // boutons propres à la page
  nav.innerHTML = `
    <a class="logo" href="${home}"><i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg></i><span>Ré<b>cup</b></span></a>
    <div class="nav-pill" id="navPill"><span class="nav-ind" id="navInd"></span>${
      PAGES.map(p => `<a href="${p.id === page ? "#" : hrefOf(p)}"${p.id === page ? ' class="on" aria-current="page"' : ""}>${p.label}</a>`).join("")
    }</div>
    <div class="nav-right"></div>`;
  extra.forEach(el => nav.querySelector(".nav-right").appendChild(el));
  // indicateur rouge : suit le survol, revient sur la page en cours
  const pill = nav.querySelector("#navPill"), ind = nav.querySelector("#navInd"), links = [...pill.querySelectorAll("a")];
  const cur = links.find(a => a.classList.contains("on")) || links[0];
  const place = a => { ind.style.left = a.offsetLeft + "px"; ind.style.width = a.offsetWidth + "px"; links.forEach(l => l.classList.toggle("on", l === a)); };
  requestAnimationFrame(() => place(cur));
  links.forEach(a => { a.addEventListener("pointerenter", () => place(a)); a.addEventListener("focus", () => place(a)); });
  pill.addEventListener("pointerleave", () => place(cur));
  addEventListener("resize", () => place(cur));
  document.fonts && document.fonts.ready.then(() => place(cur));
  cur.addEventListener("click", e => { if (cur.getAttribute("href") === "#") { e.preventDefault(); scrollTo({top:0, behavior:"smooth"}); } });
})();
