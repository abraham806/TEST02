"""
Récup — téléchargeur YouTube local (usage personnel).
Lance un petit serveur sur ton PC : http://localhost:5000
"""
import os
import sys
import socket
import threading
import uuid
import time
import subprocess
import re
import shutil
import webbrowser
import json
import ssl
import statistics
import http.client

from flask import Flask, request, jsonify, send_file, abort

import yt_dlp

# --- Chemins -----------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DL_DIR = os.path.join(BASE_DIR, "Telechargements")
os.makedirs(DL_DIR, exist_ok=True)

# Le dossier des exécutables de l'environnement (contient deno.exe installé par pip)
# est ajouté au PATH pour que yt-dlp trouve le moteur JavaScript.
os.environ["PATH"] = os.path.dirname(sys.executable) + os.pathsep + os.environ.get("PATH", "")

# ffmpeg (fusion vidéo+audio, conversion MP3, extraits) fourni par imageio-ffmpeg.
# Son fichier s'appelle « ffmpeg-win-x86_64-vX.exe » : certaines parties de yt-dlp
# (téléchargement partiel) cherchent un programme nommé exactement « ffmpeg ».
# On en place donc une copie « bin/ffmpeg(.exe) » dans le dossier de l'app,
# et on ajoute ce dossier au PATH.
BIN_DIR = os.path.join(BASE_DIR, "bin")


def setup_ffmpeg():
    exe_name = "ffmpeg.exe" if sys.platform.startswith("win") else "ffmpeg"
    local = os.path.join(BIN_DIR, exe_name)
    try:
        import imageio_ffmpeg
        src = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        src = None
    if src and os.path.exists(src):
        try:
            os.makedirs(BIN_DIR, exist_ok=True)
            if not os.path.exists(local) or os.path.getsize(local) != os.path.getsize(src):
                shutil.copy2(src, local)
                if not sys.platform.startswith("win"):
                    os.chmod(local, 0o755)
        except Exception as e:
            print("  [!] Copie de ffmpeg impossible :", e)
    if os.path.exists(local):
        os.environ["PATH"] = BIN_DIR + os.pathsep + os.environ.get("PATH", "")
        return local
    return shutil.which("ffmpeg") or src


FFMPEG = setup_ffmpeg()

AUDIO_EXT = {".mp3", ".m4a", ".opus", ".ogg", ".wav", ".aac", ".flac"}
NO_WINDOW = 0x08000000 if sys.platform.startswith("win") else 0  # pas de fenêtre ffmpeg sous Windows

app = Flask(__name__, static_folder="static", static_url_path="")

JOBS = {}
JOBS_LOCK = threading.Lock()


# --- Utilitaires ---------------------------------------------------------------
def base_opts():
    opts = {
        "quiet": True,
        "no_warnings": True,
        "windowsfilenames": True,
        "noprogress": True,
        "color": {"stdout": "no_color", "stderr": "no_color"},
    }
    if FFMPEG:
        opts["ffmpeg_location"] = os.path.dirname(FFMPEG) if os.path.basename(FFMPEG).startswith("ffmpeg.") or os.path.basename(FFMPEG) == "ffmpeg" else FFMPEG
    return opts


def thumb_for(entry):
    if entry.get("thumbnail"):
        return entry["thumbnail"]
    thumbs = entry.get("thumbnails") or []
    if thumbs:
        return thumbs[-1].get("url")
    vid = entry.get("id")
    is_yt = "youtube" in str(entry.get("ie_key") or entry.get("extractor") or "").lower()
    return f"https://i.ytimg.com/vi/{vid}/mqdefault.jpg" if (vid and is_yt) else None


def clean_error(e):
    msg = re.sub(r"\x1b\[[0-9;]*m|\[[0-9;]*m", "", str(e))  # retire les codes couleur
    msg = msg.replace("ERROR: ", "").strip()
    if "ffmpeg is not installed" in msg:
        return "ffmpeg est introuvable. Ferme la fenêtre noire et relance « Lancer Recup.bat »."
    if "Unsupported URL" in msg:
        return "Ce lien n'est pas reconnu. Vérifie qu'il s'agit bien d'un lien vidéo ou playlist."
    if "Private video" in msg:
        return "Cette vidéo est privée."
    if "Video unavailable" in msg:
        return "Cette vidéo n'est pas disponible."
    if any(k in msg for k in ("Unable to download", "Failed to resolve", "getaddrinfo", "timed out", "Connection")):
        return "Impossible de joindre le site. Vérifie ta connexion internet et le lien."
    if "Sign in to confirm" in msg:
        return "YouTube demande une vérification. Réessaie dans quelques minutes."
    return msg[:300]


def local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


# --- Routes ----------------------------------------------------------------------
@app.route("/")
def index():
    # page d'accueil (présentation)
    return app.send_static_file("index.html")


@app.route("/telecharger")
def telecharger():
    # page de téléchargement
    return app.send_static_file("telecharger.html")


@app.post("/api/info")
def api_info():
    data = request.get_json(force=True)
    url = (data.get("url") or "").strip()
    playlist = bool(data.get("playlist"))
    if not url:
        return jsonify(error="Colle un lien d'abord."), 400

    opts = base_opts()
    opts.update({"skip_download": True, "noplaylist": not playlist})
    if playlist:
        opts["extract_flat"] = "in_playlist"

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except Exception as e:
        return jsonify(error=clean_error(e)), 400

    if info.get("_type") == "playlist" or info.get("entries") is not None:
        entries = [e for e in (info.get("entries") or []) if e]
        return jsonify(
            type="playlist",
            title=info.get("title") or "Playlist",
            uploader=info.get("uploader") or info.get("channel") or "",
            count=len(entries),
            thumbnail=thumb_for(entries[0]) if entries else None,
            entries=[
                {
                    "title": e.get("title") or "Sans titre",
                    "duration": e.get("duration"),
                    "thumbnail": thumb_for(e),
                }
                for e in entries[:200]
            ],
        )

    heights = sorted(
        {
            f.get("height")
            for f in info.get("formats") or []
            if f.get("height") and f.get("vcodec") not in (None, "none")
        },
        reverse=True,
    )
    # Clip YouTube (youtube.com/clip/...) ou lien partagé à un instant précis (?t=90)
    clip = None
    if info.get("section_start") is not None and info.get("section_end"):
        clip = {"start": info["section_start"], "end": info["section_end"]}
    vid = info.get("display_id") or ""
    if "youtube" in str(info.get("extractor_key") or info.get("extractor") or "").lower() and len(vid) == 11:
        full_url = f"https://www.youtube.com/watch?v={vid}"
    else:
        full_url = info.get("webpage_url") or url

    return jsonify(
        type="video",
        clip=clip,
        start_at=info.get("start_time") if not clip else None,
        full_url=full_url,
        title=info.get("title") or "Sans titre",
        uploader=info.get("uploader") or info.get("channel") or "",
        duration=info.get("duration"),
        views=info.get("view_count"),
        thumbnail=thumb_for(info),
        heights=heights,
    )


@app.post("/api/download")
def api_download():
    data = request.get_json(force=True)
    url = (data.get("url") or "").strip()
    quality = str(data.get("quality") or "best")
    playlist = bool(data.get("playlist"))
    rng = None
    if not playlist and data.get("range_start") is not None:
        try:
            rs = max(0.0, float(data.get("range_start")))
            re_ = data.get("range_end")
            re_ = float(re_) if re_ not in (None, "") else None
        except (TypeError, ValueError):
            return jsonify(error="Temps de l'extrait invalides."), 400
        if re_ is not None and re_ - rs < 0.5:
            return jsonify(error="L'extrait doit durer au moins une demi-seconde."), 400
        rng = (rs, re_)
    if not url:
        return jsonify(error="Lien manquant."), 400

    job_id = uuid.uuid4().hex[:10]
    with JOBS_LOCK:
        JOBS[job_id] = {
            "status": "starting",
            "percent": 0,
            "speed": None,
            "eta": None,
            "title": "",
            "index": 1,
            "total": 1,
            "files": [],
            "error": None,
            "downloaded": 0,
            "total_bytes": 0,
            "created": time.time(),
        }
    threading.Thread(target=run_job, args=(job_id, url, quality, playlist, rng), daemon=True).start()
    return jsonify(job=job_id)


def run_job(job_id, url, quality, playlist, rng=None):
    job = JOBS[job_id]

    def hook(d):
        info = d.get("info_dict") or {}
        job["title"] = info.get("title") or job["title"]
        if info.get("playlist_index"):
            job["index"] = info.get("playlist_index")
        if info.get("n_entries"):
            job["total"] = info.get("n_entries")
        if d["status"] == "downloading":
            job["status"] = "downloading"
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            done = d.get("downloaded_bytes") or 0
            job["percent"] = round(done * 100 / total, 1) if total else job["percent"]
            job["downloaded"] = done
            job["total_bytes"] = total
            job["speed"] = d.get("speed")
            job["eta"] = d.get("eta")
        elif d["status"] == "finished":
            job["status"] = "processing"
            job["percent"] = 100

    def pp_hook(d):
        if d["status"] == "started":
            job["status"] = "processing"

    def final_hook(path):
        # appelé une fois le fichier final prêt (après fusion / conversion MP3)
        if path and path not in job["files"]:
            job["files"].append(path)

    opts = base_opts()
    opts.update(
        {
            "noplaylist": not playlist,
            "progress_hooks": [hook],
            "postprocessor_hooks": [pp_hook],
            "post_hooks": [final_hook],
            "ignoreerrors": playlist,  # une vidéo cassée ne bloque pas toute la playlist
        }
    )

    if playlist:
        opts["outtmpl"] = os.path.join(DL_DIR, "%(playlist_title)s", "%(playlist_index)03d - %(title)s.%(ext)s")
    else:
        opts["outtmpl"] = os.path.join(DL_DIR, "%(title)s.%(ext)s")

    if rng:
        # On ne télécharge que la partie demandée (clip ou extrait choisi)
        rs, re_ = rng
        opts["download_ranges"] = yt_dlp.utils.download_range_func(None, [(rs, re_ if re_ is not None else float("inf"))])
        # coupe précise (réencodage) seulement pour les extraits courts, sinon trop long
        opts["force_keyframes_at_cuts"] = re_ is not None and (re_ - rs) <= 600
        lab = label_time(rs) + "-" + (label_time(re_) if re_ is not None else "fin")
        opts["outtmpl"] = os.path.join(DL_DIR, f"%(title)s [extrait {lab}].%(ext)s")

    if quality == "mp3":
        opts["format"] = "bestaudio/best"
        opts["postprocessors"] = [
            {"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "192"},
            {"key": "FFmpegMetadata"},
        ]
    elif quality == "best":
        opts["format"] = "bv*+ba/b"
        opts["merge_output_format"] = "mp4"
    else:
        h = int(quality)
        opts["format"] = (
            f"bv*[height<={h}][ext=mp4]+ba[ext=m4a]/bv*[height<={h}]+ba/b[height<={h}]/b"
        )
        opts["merge_output_format"] = "mp4"

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([url])
        if not job["files"]:
            job["status"] = "error"
            job["error"] = "Aucun fichier n'a pu être téléchargé."
        else:
            job["status"] = "done"
            job["percent"] = 100
    except Exception as e:
        job["status"] = "error"
        job["error"] = clean_error(e)


@app.get("/api/job/<job_id>")
def api_job(job_id):
    job = JOBS.get(job_id)
    if not job:
        return jsonify(error="Tâche introuvable."), 404
    out = {k: v for k, v in job.items() if k != "files"}
    out["files"] = [
        {
            "name": os.path.basename(p),
            "url": f"/api/file/{job_id}/{i}",
            "media": f"/api/media/{job_id}/{i}",
            "job": job_id,
            "n": i,
            "kind": "audio" if os.path.splitext(p)[1].lower() in AUDIO_EXT else "video",
        }
        for i, p in enumerate(job["files"])
        if os.path.exists(p)
    ]
    return jsonify(out)


def job_file(job_id, n):
    job = JOBS.get(job_id)
    if not job or n < 0 or n >= len(job["files"]):
        return None
    path = job["files"][n]
    if not os.path.abspath(path).startswith(os.path.abspath(DL_DIR)) or not os.path.exists(path):
        return None
    return path


@app.get("/api/file/<job_id>/<int:n>")
def api_file(job_id, n):
    path = job_file(job_id, n)
    if not path:
        abort(404)
    return send_file(path, as_attachment=True, download_name=os.path.basename(path))


@app.get("/api/media/<job_id>/<int:n>")
def api_media(job_id, n):
    # lecture dans le navigateur (avec avance rapide grâce aux requêtes partielles)
    path = job_file(job_id, n)
    if not path:
        abort(404)
    return send_file(path, conditional=True)


# --- Découpage ---------------------------------------------------------------------
def label_time(t):
    t = int(round(t))
    h, m, sec = t // 3600, (t % 3600) // 60, t % 60
    return f"{h}h{m:02d}m{sec:02d}s" if h else f"{m:02d}m{sec:02d}s"


@app.post("/api/cut")
def api_cut():
    if not FFMPEG:
        return jsonify(error="ffmpeg est introuvable. Relance « Lancer Recup.bat »."), 500
    d = request.get_json(force=True)
    src = job_file(str(d.get("job")), int(d.get("n", 0)))
    if not src:
        return jsonify(error="Fichier introuvable."), 404
    try:
        start = max(0.0, float(d.get("start", 0)))
        end = float(d.get("end", 0))
    except (TypeError, ValueError):
        return jsonify(error="Temps invalides."), 400
    if end - start < 0.2:
        return jsonify(error="L'extrait doit durer au moins 0,2 seconde."), 400
    mode = "precise" if d.get("mode") == "precise" else "fast"

    folder = os.path.dirname(src)
    stem, ext = os.path.splitext(os.path.basename(src))
    base = f"{stem} [extrait {label_time(start)}-{label_time(end)}]"
    out = os.path.join(folder, base + ext)
    k = 2
    while os.path.exists(out):
        out = os.path.join(folder, f"{base} ({k}){ext}")
        k += 1

    job_id = uuid.uuid4().hex[:10]
    JOBS[job_id] = {
        "kind": "cut", "status": "processing", "percent": 0, "speed": None, "eta": None,
        "title": os.path.basename(out), "index": 1, "total": 1, "files": [], "error": None,
        "downloaded": 0, "total_bytes": 0, "created": time.time(),
    }
    threading.Thread(target=run_cut, args=(job_id, src, out, start, end, mode), daemon=True).start()
    return jsonify(job=job_id)


def run_cut(job_id, src, out, start, end, mode):
    job = JOBS[job_id]
    dur = end - start
    is_audio = os.path.splitext(src)[1].lower() in AUDIO_EXT
    cmd = [FFMPEG, "-hide_banner", "-y", "-ss", f"{start:.3f}", "-i", src, "-t", f"{dur:.3f}"]
    if mode == "fast":
        # copie directe : instantané, mais la coupe se cale sur l'image clé la plus proche
        cmd += ["-map", "0", "-c", "copy", "-avoid_negative_ts", "make_zero"]
    elif is_audio:
        codec = "libmp3lame" if src.lower().endswith(".mp3") else "aac"
        cmd += ["-vn", "-c:a", codec, "-b:a", "192k"]
    else:
        cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
    cmd += ["-progress", "pipe:1", "-nostats", "-loglevel", "error", out]

    try:
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                             text=True, encoding="utf-8", errors="replace", creationflags=NO_WINDOW)
        for line in p.stdout:
            key, _, val = line.strip().partition("=")
            if key in ("out_time_us", "out_time_ms") and val.isdigit():
                job["percent"] = min(99.0, round(int(val) / 1e6 / dur * 100, 1))
        err = p.stderr.read()
        rc = p.wait()
        if rc != 0 or not os.path.exists(out):
            job["status"] = "error"
            job["error"] = "Le découpage a échoué. " + (err.strip().splitlines()[-1] if err.strip() else "")
            return
        job["files"].append(out)
        job["percent"] = 100
        job["status"] = "done"
    except Exception as e:
        job["status"] = "error"
        job["error"] = f"Le découpage a échoué : {e}"


# --- Test de connexion ---------------------------------------------------------------
# Serveurs publics et gratuits de Cloudflare (ceux de speed.cloudflare.com).
SPEED_HOST = os.environ.get("RECUP_SPEED_HOST", "speed.cloudflare.com")
SPEED_PLAIN_HTTP = os.environ.get("RECUP_SPEED_HTTP") == "1"  # uniquement pour les tests
SPEED_HEADERS = {"User-Agent": "Mozilla/5.0 (Recup speed test)", "Accept": "*/*"}
SPEED = {"id": None, "state": None}
SPEED_LOCK = threading.Lock()


def _conn(timeout=10):
    if SPEED_PLAIN_HTTP:
        host, _, port = SPEED_HOST.partition(":")
        return http.client.HTTPConnection(host, int(port or 80), timeout=timeout)
    return http.client.HTTPSConnection(SPEED_HOST, timeout=timeout, context=ssl.create_default_context())


def measure_ping(samples=8):
    c = _conn()
    try:
        c.request("GET", "/__down?bytes=0", headers=SPEED_HEADERS)  # échauffement (TLS)
        c.getresponse().read()
        times = []
        for _ in range(samples):
            t = time.perf_counter()
            c.request("GET", "/__down?bytes=0", headers=SPEED_HEADERS)
            c.getresponse().read()
            times.append((time.perf_counter() - t) * 1000)
    finally:
        c.close()
    ping = statistics.median(times)
    jitter = statistics.mean(abs(a - b) for a, b in zip(times, times[1:])) if len(times) > 1 else 0.0
    return round(ping, 1), round(jitter, 1)


def _run_streams(st, worker, seconds, streams, live_key):
    counter = {"b": 0}
    lock = threading.Lock()
    t0 = time.perf_counter()
    stop = t0 + seconds
    warm = {"t": None, "b": 0}  # on ignore la 1re seconde (montée en régime)

    def add(n):
        with lock:
            counter["b"] += n

    threads = [threading.Thread(target=worker, args=(add, stop), daemon=True) for _ in range(streams)]
    for t in threads:
        t.start()
    while any(t.is_alive() for t in threads):
        now = time.perf_counter()
        if warm["t"] is None and now - t0 >= 1.0:
            warm["t"], warm["b"] = now, counter["b"]
        el = now - t0
        st[live_key] = round(counter["b"] * 8 / el / 1e6, 2) if el > 0.2 else 0
        st["phase_pct"] = min(100, round(el / seconds * 100))
        st["data_mb"] = round(st.get("data_base", 0) + counter["b"] / 1e6, 1)
        time.sleep(0.2)
    end = min(time.perf_counter(), stop)
    st["data_base"] = st.get("data_base", 0) + counter["b"] / 1e6
    if warm["t"] and end - warm["t"] > 0.5:
        return round((counter["b"] - warm["b"]) * 8 / (end - warm["t"]) / 1e6, 2)
    return round(counter["b"] * 8 / max(end - t0, 0.001) / 1e6, 2)


def download_worker(add, stop):
    c = _conn()
    while time.perf_counter() < stop:
        try:
            c.request("GET", "/__down?bytes=25000000", headers=SPEED_HEADERS)
            r = c.getresponse()
            while time.perf_counter() < stop:
                chunk = r.read(65536)
                if not chunk:
                    break
                add(len(chunk))
            else:
                break
        except Exception:
            c.close()
            c = _conn()
    c.close()


def upload_worker(add, stop):
    # On ne compte que les envois confirmés par le serveur (réponse reçue),
    # avec des paquets qui grossissent tant que la connexion suit.
    payload = os.urandom(8 * 1024 * 1024)
    size = 256 * 1024
    c = _conn()
    while time.perf_counter() < stop:
        try:
            h = dict(SPEED_HEADERS)
            h["Content-Type"] = "application/octet-stream"
            t = time.perf_counter()
            c.request("POST", "/__up", body=payload[:size], headers=h)
            c.getresponse().read()
            took = time.perf_counter() - t
            if time.perf_counter() <= stop + 0.3:
                add(size)
            if took < 0.4 and size < len(payload):
                size = min(size * 2, len(payload))
            elif took > 1.2 and size > 64 * 1024:
                size //= 2
        except Exception:
            c.close()
            c = _conn()
            size = max(64 * 1024, size // 2)
    c.close()


def fetch_meta():
    try:
        c = _conn(timeout=6)
        c.request("GET", "/meta", headers=SPEED_HEADERS)
        r = c.getresponse()
        data = json.loads(r.read().decode("utf-8", "replace"))
        c.close()
        city = data.get("city") or ""
        country = data.get("country") or ""
        return {
            "ip": data.get("clientIp"),
            "isp": data.get("asOrganization"),
            "location": ", ".join(x for x in (city, country) if x),
            "server": data.get("colo"),
        }
    except Exception:
        return {}


def run_speedtest(st):
    try:
        st["phase"] = "ping"
        st["meta"] = fetch_meta()
        st["ping"], st["jitter"] = measure_ping()
        st["phase"] = "download"
        st["download"] = _run_streams(st, download_worker, 8, 4, "live")
        st["phase"] = "upload"
        st["live"] = 0
        st["upload"] = _run_streams(st, upload_worker, 8, 3, "live")
        st["phase"] = "done"
    except Exception as e:
        st["phase"] = "error"
        st["error"] = "Test impossible : vérifie ta connexion internet."
        print("speedtest:", e)
    finally:
        st["live"] = 0
        st["finished"] = time.time()


@app.post("/api/speedtest")
def api_speedtest_start():
    with SPEED_LOCK:
        st = SPEED["state"]
        if st and st["phase"] not in ("done", "error"):
            return jsonify(id=SPEED["id"])  # un test est déjà en cours
        sid = uuid.uuid4().hex[:8]
        st = {"phase": "starting", "ping": None, "jitter": None, "download": None, "upload": None,
              "live": 0, "phase_pct": 0, "data_mb": 0, "meta": {}, "error": None}
        SPEED.update(id=sid, state=st)
    threading.Thread(target=run_speedtest, args=(st,), daemon=True).start()
    return jsonify(id=sid)


@app.get("/api/speedtest/<sid>")
def api_speedtest_get(sid):
    if sid != SPEED["id"] or not SPEED["state"]:
        return jsonify(error="Test introuvable."), 404
    st = dict(SPEED["state"])
    st.pop("data_base", None)
    return jsonify(st)


@app.get("/api/ping")
def api_ping():
    try:
        ping, jitter = measure_ping(samples=3)
        return jsonify(ping=ping, jitter=jitter)
    except Exception:
        return jsonify(error="hors ligne"), 503


@app.post("/api/open-folder")
def api_open_folder():
    try:
        if sys.platform.startswith("win"):
            os.startfile(DL_DIR)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", DL_DIR])
        else:
            subprocess.Popen(["xdg-open", DL_DIR])
        return jsonify(ok=True)
    except Exception as e:
        return jsonify(error=str(e)), 500


# --- Lancement ---------------------------------------------------------------------
if __name__ == "__main__":
    port = 5000
    ip = local_ip()
    print("")
    print("  ==============================================")
    print("   Recup est lance !")
    print(f"   Sur ce PC      : http://localhost:{port}")
    if ip:
        print(f"   Sur ton tel.   : http://{ip}:{port}  (meme Wi-Fi)")
    print(f"   Fichiers dans  : {DL_DIR}")
    print("   Ferme cette fenetre pour arreter.")
    print("  ==============================================")
    print("")
    threading.Timer(1.2, lambda: webbrowser.open(f"http://localhost:{port}/telecharger")).start()
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)
