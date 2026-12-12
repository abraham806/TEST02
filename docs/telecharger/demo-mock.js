/* Mode démo de Récup : simule le serveur Python (aucune vidéo réelle n'est téléchargée). */
{
  const realFetch = window.fetch.bind(window);
  const now = () => performance.now() / 1000;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const jobs = {};
  let speed = null;
  let jobSeq = 0;

  const DEMO = { mp4: "demo/demo.mp4", mp3: "demo/demo.mp3", dur: 30 };
  const TITLES = {
    video: "Le discours qui a changé ma vision du travail",
    list: [
      "Épisode 1 : partir de zéro", "Épisode 2 : la première vente", "Épisode 3 : les erreurs à éviter",
      "Épisode 4 : construire une équipe", "Épisode 5 : passer à l'échelle", "Épisode 6 : ce que j'aurais aimé savoir",
    ],
  };

  function lab(t) {
    t = Math.round(t);
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h ? `${h}h${String(m).padStart(2, "0")}m${String(s).padStart(2, "0")}s` : `${String(m).padStart(2, "0")}m${String(s).padStart(2, "0")}s`;
  }
  const json = (o, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

  function fileEntry(id, n, name, kind) {
    const src = kind === "audio" ? DEMO.mp3 : DEMO.mp4;
    return { name, url: src, media: src, job: id, n, kind };
  }

  function info(body) {
    const url = String(body.url || "").trim();
    if (!/^https?:\/\/\S+\.\S+/.test(url)) {
      return json({ error: "Ce lien n'est pas reconnu. Vérifie qu'il s'agit bien d'un lien vidéo ou playlist." }, 400);
    }
    if (body.playlist && /[?&]list=|\/playlist/.test(url)) {
      return json({
        type: "playlist", title: "Bâtir son business — la série complète", uploader: "Studio Dakar",
        count: TITLES.list.length, thumbnail: "demo/t0.jpg",
        entries: TITLES.list.map((t, i) => ({ title: t, duration: [612, 745, 533, 821, 690, 958][i], thumbnail: `demo/t${i % 4}.jpg` })),
      });
    }
    const t = url.match(/[?&]t=(\d+)/);
    return json({
      type: "video", title: TITLES.video, uploader: "Studio Dakar", duration: DEMO.dur, views: 184000,
      thumbnail: "demo/t1.jpg", heights: [1080, 720, 480, 360], clip: null,
      start_at: t ? Math.min(+t[1], DEMO.dur - 5) : null, full_url: url,
    });
  }

  function startDownload(body) {
    const id = "demo" + ++jobSeq;
    const audio = body.quality === "mp3";
    const ext = audio ? ".mp3" : ".mp4";
    let names;
    if (body.playlist) {
      names = TITLES.list.map((t, i) => `${String(i + 1).padStart(3, "0")} - ${t}${ext}`);
    } else {
      let base = TITLES.video;
      if (body.range_start != null) {
        base += ` [extrait ${lab(body.range_start)}-${body.range_end != null ? lab(body.range_end) : "fin"}]`;
      }
      names = [base + ext];
    }
    const per = body.playlist ? 2.2 : 7;
    jobs[id] = {
      kind: "dl", t0: now(), per, names, audio,
      total: names.length,
      bytes: audio ? 9.4e6 : { best: 412e6, 1080: 412e6, 720: 186e6, 480: 92e6, 360: 54e6 }[body.quality] || 186e6,
    };
    return json({ job: id });
  }

  function startCut(body) {
    const src = Object.values(jobs).flatMap(j => j.files || []).find(f => f.job === body.job && f.n === body.n);
    const id = "demo" + ++jobSeq;
    const name = src ? src.name : "video.mp4";
    const dot = name.lastIndexOf(".");
    const stem = name.slice(0, dot), ext = name.slice(dot);
    jobs[id] = {
      kind: "cut", t0: now(), per: body.mode === "precise" ? 3.5 : 1,
      names: [`${stem} [extrait ${lab(body.start)}-${lab(body.end)}]${ext}`],
      audio: ext === ".mp3", total: 1, bytes: 0,
    };
    return json({ job: id });
  }

  function jobState(id) {
    const j = jobs[id];
    if (!j) return json({ error: "Tâche introuvable." }, 404);
    const e = now() - j.t0;
    const D = j.per * j.total;
    const base = { title: "", index: 1, total: j.total, files: [], error: null, speed: null, eta: null, downloaded: 0, total_bytes: 0, percent: 0 };
    if (j.kind === "cut") {
      if (e < D) return json({ ...base, status: "processing", percent: Math.min(99, (e / D) * 100), title: j.names[0] });
    } else if (e < D) {
      const idx = Math.min(j.total, Math.floor(e / j.per) + 1);
      const local = (e % j.per) / j.per;
      const sp = 3.1e6 * (1 + 0.28 * Math.sin(e * 1.7)) + rnd(-2e5, 2e5);
      return json({
        ...base, status: "downloading", index: idx,
        title: j.names[idx - 1].replace(/\.\w+$/, "").replace(/^\d{3} - /, ""),
        percent: local * 100, speed: sp, eta: Math.round((1 - local) * j.per * 9),
        downloaded: Math.round(local * j.bytes), total_bytes: j.bytes,
      });
    } else if (e < D + 1.3) {
      return json({ ...base, status: "processing", percent: 100, index: j.total, title: j.names[j.total - 1] });
    }
    j.files = j.names.map((n, i) => fileEntry(id, i, n, j.audio ? "audio" : "video"));
    return json({ ...base, status: "done", percent: 100, files: j.files });
  }

  function speedState() {
    const e = now() - speed.t0;
    const s = speed;
    const st = { phase: "starting", ping: null, jitter: null, download: null, upload: null, live: 0, phase_pct: 0, data_mb: 0, meta: {}, error: null };
    if (e > 0.6) st.meta = { isp: "Opérateur (démo)", ip: "192.0.2.24", location: "Dakar, SN", server: "DKR" };
    if (e < 1.6) { st.phase = "ping"; return json(st); }
    st.ping = s.ping; st.jitter = s.jitter;
    if (e < 9.6) {
      const p = (e - 1.6) / 8;
      st.phase = "download"; st.phase_pct = Math.round(p * 100);
      st.live = +(s.down * Math.min(1, 0.35 + p * 1.6) * rnd(0.93, 1.06)).toFixed(2);
      st.data_mb = +(s.down / 8 * (e - 1.6) * 0.8).toFixed(1);
      return json(st);
    }
    st.download = s.down;
    const dmb = s.down / 8 * 8 * 0.8;
    if (e < 17.6) {
      const p = (e - 9.6) / 8;
      st.phase = "upload"; st.phase_pct = Math.round(p * 100);
      st.live = +(s.up * Math.min(1, 0.4 + p * 1.5) * rnd(0.92, 1.07)).toFixed(2);
      st.data_mb = +(dmb + s.up / 8 * (e - 9.6) * 0.8).toFixed(1);
      return json(st);
    }
    st.upload = s.up; st.phase = "done"; st.data_mb = +(dmb + s.up / 8 * 8 * 0.8).toFixed(1);
    return json(st);
  }

  function route(path, body) {
    if (path === "/api/info") return info(body);
    if (path === "/api/download") return startDownload(body);
    if (path === "/api/cut") return startCut(body);
    if (path.startsWith("/api/job/")) return jobState(path.slice(9));
    if (path === "/api/ping") return json({ ping: +rnd(31, 48).toFixed(1), jitter: +rnd(2, 6).toFixed(1) });
    if (path === "/api/speedtest") {
      if (!speed || now() - speed.t0 > 18) {
        speed = { id: "s" + Date.now(), t0: now(), ping: +rnd(34, 44).toFixed(1), jitter: +rnd(2.5, 5.5).toFixed(1), down: +rnd(21, 27).toFixed(1), up: +rnd(7, 10).toFixed(1) };
      }
      return json({ id: speed.id });
    }
    if (path.startsWith("/api/speedtest/")) return speed ? speedState() : json({ error: "Test introuvable." }, 404);
    if (path === "/api/open-folder") {
      demoToast("Sur ton PC, ce bouton ouvre le dossier « Telechargements ».");
      return json({ ok: true });
    }
    return json({ error: "Route inconnue (démo)." }, 404);
  }

  window.fetch = function (input, init = {}) {
    const url = typeof input === "string" ? input : input.url;
    const m = String(url).match(/\/api\/[^?#]*/);
    if (!m) return realFetch(input, init);
    let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch {}
    const delay = m[0].startsWith("/api/job/") || m[0].startsWith("/api/speedtest/") ? 40 : rnd(250, 600);
    return new Promise(r => setTimeout(() => r(route(m[0], body)), delay));
  };

  /* Petit message en bas de l'écran */
  let toastTimer;
  function demoToast(text) {
    const t = document.getElementById("demoToast");
    if (!t) return;
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }
  window.demoToast = demoToast;

  /* « Enregistrer » ne peut pas télécharger dans l'aperçu */
  document.addEventListener("click", e => {
    const a = e.target.closest(".file a");
    if (!a) return;
    e.preventDefault();
    demoToast("Sur ton PC ou ton téléphone, ce lien enregistre le fichier.");
  }, true);

  /* Exemples de liens */
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-demo-url]").forEach(b => b.addEventListener("click", () => {
      const input = document.getElementById("url");
      input.value = b.dataset.demoUrl;
      input.dispatchEvent(new Event("input"));
      if (b.dataset.demoUrl.includes("list=")) {
        const tg = document.getElementById("plToggle");
        if (!tg.classList.contains("on")) tg.click();
      }
      document.getElementById("form").requestSubmit();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
    }));
  });
}
