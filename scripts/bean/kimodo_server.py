"""Kimodo, kept loaded, for the app's character editor (tools/kimodo-server.ts starts it).

The API process starts it detached, so it outlives API restarts; it loads the
model (and Llama, the text encoder) on its first take and keeps them until it
has been idle for --idle minutes, then exits to give the memory back (~20 GB).

  GET  /health          {ok, loaded, busy, idle}
  POST /generate        {shot: <shot doc>, dir: <takes folder>, samples?, steps?, seed?} → the job
  GET  /job             the current or last job: {id, shot, state, progress, step, takes?, error?}
  POST /cancel          stops the current job at its next denoising step

One job at a time. Run with Kimodo's environment:
  ~/.local/kimodo/.venv/bin/python -I scripts/bean/kimodo_server.py --port 5878
"""

import argparse
import json
import os
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kimodo_gen as gen  # noqa: E402


class Cancelled(Exception):
    pass


state = {"model": None, "job": None, "last": time.time(), "cancel": False}
lock = threading.Lock()


def run_job(job, shot, take_dir, samples, steps, seed, device):
    try:
        if state["model"] is None:
            job.update(state="loading", step="Loading Kimodo and its text encoder")
            t0 = time.time()
            state["model"] = gen.load(device)
            print(f"model loaded in {time.time() - t0:.1f}s", flush=True)
        segs = len([g for g in shot.get("motion", []) if g.get("sec", 0) > 0])
        total = max(1, segs * steps)
        done = [0]

        # Kimodo walks its denoising steps through this, one segment after another
        def progress(it):
            for i in it:
                if state["cancel"]:
                    raise Cancelled()
                done[0] += 1
                seg = min(segs, done[0] // steps + 1)
                job.update(state="generating", progress=round(min(0.99, done[0] / total), 3),
                           step=f"Prompt {seg} of {segs}")
                yield i

        job.update(state="generating", progress=0, step="Starting")
        takes = gen.generate_shot(state["model"], shot, Path(take_dir), steps=steps, samples=samples, seed=seed,
                                  device=device, progress=progress)
        job.update(state="done", progress=1, step="Done", takes=takes)
    except Cancelled:
        job.update(state="cancelled", step="Stopped")
    except Exception as e:  # the editor shows it
        traceback.print_exc()
        job.update(state="error", step="Failed", error=f"{type(e).__name__}: {e}")
    finally:
        job["ended"] = time.time()
        state["cancel"] = False
        state["last"] = time.time()


class Handler(BaseHTTPRequestHandler):
    device = "cpu"

    def log_message(self, fmt, *a):
        pass

    def reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def busy(self):
        j = state["job"]
        return bool(j and j["state"] in ("queued", "loading", "generating"))

    def do_GET(self):
        if self.path == "/health":
            return self.reply(200, {"ok": True, "pid": os.getpid(), "loaded": state["model"] is not None,
                                    "busy": self.busy(), "idle": round(time.time() - state["last"])})
        if self.path == "/job":
            return self.reply(200, {"job": state["job"]})
        self.reply(404, {"error": "no such route"})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            return self.reply(400, {"error": "not JSON"})
        if self.path == "/cancel":
            if self.busy():
                state["cancel"] = True
            return self.reply(200, {"job": state["job"]})
        if self.path != "/generate":
            return self.reply(404, {"error": "no such route"})
        with lock:
            if self.busy():
                return self.reply(409, {"error": "a take is being made", "job": state["job"]})
            shot = body.get("shot") or {}
            # one actor of a shot of several: its part, as a shot of its own
            actor = body.get("actor")
            if actor:
                try:
                    shot = gen.actor_doc(shot, actor)
                except ValueError as e:
                    return self.reply(400, {"error": str(e)})
            job = {"id": f"{int(time.time() * 1000)}", "shot": shot.get("name"), "actor": actor, "state": "queued", "progress": 0,
                   "step": "Queued", "started": time.time()}
            state["job"] = job
            state["last"] = time.time()
        steps = int(body.get("steps") or 100)
        threading.Thread(target=run_job, daemon=True, args=(job, shot, body["dir"], body.get("samples"), steps,
                                                            body.get("seed"), self.device)).start()
        self.reply(200, {"job": job})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=5878)
    ap.add_argument("--idle", type=float, default=15, help="minutes idle before it exits")
    ap.add_argument("--device", default="cpu")
    args = ap.parse_args()
    gen.setup_env()
    Handler.device = args.device
    srv = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)

    def watch():
        while True:
            time.sleep(20)
            j = state["job"]
            if not (j and j["state"] in ("queued", "loading", "generating")) and time.time() - state["last"] > args.idle * 60:
                print("idle: exiting", flush=True)
                os._exit(0)

    threading.Thread(target=watch, daemon=True).start()
    print(f"kimodo server on 127.0.0.1:{args.port} (pid {os.getpid()})", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
