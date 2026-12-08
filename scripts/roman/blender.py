#!/usr/bin/env python3
# The Roman video's models (blender/models/roman/kit.py). Each is made twice from the same code: in a headless Blender,
# which renders the preview (renders/roman/models/<name>.png) and exports the GLB (scenes/models/, named in
# blender/models/roman/latest.json); then in the creator's open Blender through its MCP addon (the "MCP for Blender"
# panel, localhost:9876), where it only builds: the scene "Roman", the collection roman.<name>, a .blend of it. The
# headless half goes first: a model that crashes Blender crashes that one, not the creator's.
#
#   python3 scripts/roman/blender.py build mirror ota …   headless preview + GLB, then into the open Blender
#   python3 scripts/roman/blender.py preview mirror …     headless preview only, then into the open Blender
#   python3 scripts/roman/blender.py gui mirror …         into the open Blender only
#   python3 scripts/roman/blender.py export mirror …      the creator's edited model (open Blender → .blend) → preview + GLB
#   python3 scripts/roman/blender.py run file.py          any script in the open Blender, its output back
import json, socket, subprocess, sys, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
KIT = os.path.join(ROOT, "blender/models/roman/kit.py")
BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"


def call(code, timeout=900):
    """Run code in the open Blender; its printed output back."""
    s = socket.create_connection(("127.0.0.1", 9876), timeout=timeout)
    s.sendall(json.dumps({"type": "execute_code", "params": {"code": code}}).encode())
    buf, r = b"", None
    while True:
        chunk = s.recv(1 << 20)
        if not chunk:
            break
        buf += chunk
        try:
            r = json.loads(buf.decode())
            break
        except ValueError:
            continue
    s.close()
    if r is None:
        return "ERROR no reply: Blender closed the connection (did it crash? see $TMPDIR/blender.crash.txt)"
    if r.get("status") != "success":
        return f"ERROR {r.get('message', r)}"
    res = r.get("result")
    return res.get("result", "") if isinstance(res, dict) else str(res)


def headless(expr, timeout=1800):
    """Run the kit and expr in a fresh headless Blender; its "roman:" lines back, and whether it went well."""
    code = f"exec(compile(open({KIT!r}).read(), {KIT!r}, 'exec'))\n{expr}\n"
    p = subprocess.run([BLENDER, "-b", "--factory-startup", "--python-expr", code], capture_output=True, text=True,
                       timeout=timeout)
    lines = [l[7:] for l in p.stdout.splitlines() if l.startswith("roman: ")]
    ok = p.returncode == 0 and lines and not any("FAILED" in l for l in lines)
    if p.returncode != 0 or not lines:
        lines.append(f"headless Blender exited {p.returncode}:\n" + "\n".join((p.stdout + p.stderr).splitlines()[-25:]))
    return ok, "\n".join(lines)


def gui(code):
    return call(f"{open(KIT).read()}\n{code}\n").replace("roman: ", "").strip()


if __name__ == "__main__":
    cmd, names = sys.argv[1], sys.argv[2:]
    if cmd in ("build", "preview"):
        for n in names:
            ok, out = headless(f"bake({n!r}, do_export={cmd == 'build'})")
            print(out)
            if ok:
                print(gui(f"model({n!r})"))
    elif cmd == "gui":
        for n in names:
            print(gui(f"model({n!r})"))
    elif cmd == "export":
        for n in names:
            print(gui(f"say(save({n!r}))"))
            print(headless(f"bake({n!r}, do_export=True, from_blend=True)")[1])
    elif cmd == "run":
        print(call(open(names[0]).read()))
    else:
        print(open(__file__).read().split("import json")[0])
