"""
Installs TRELLIS.2 for Apple Silicon (the community port shivampkumar/trellis-mac) into the app's data folder, with
the fixes the first install needed: C++20 for the Metal modules (PyTorch 2.15+ requires it; the port's PR #17), the
Eigen submodule o_voxel builds against, einops (BiRefNet's remote code imports it), and decode-time hole filling
re-enabled (the port's PR #11). Without Xcode the Metal modules are skipped (SKIP_METAL=1): generation runs on the
pure-PyTorch path, slower but the same models. Weights (~15 GB) download on the first generation.

Needs Apple Silicon with 24 GB+ memory, ~20 GB free, and a Hugging Face token that has accepted the DINOv3 licence
(https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m). Background removal uses the open BiRefNet
(trellis/run.py), so RMBG-2.0's gated, non-commercial licence is not needed.

  python3 install.py [--token hf_...]          prints INSTALL <step> lines, then INSTALL ok or INSTALL failed: <why>
"""
import glob
import os
import platform
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from paths import ENGINE  # noqa: E402

REPO = "https://github.com/shivampkumar/trellis-mac.git"
DEPS = {"utils3d": ("https://github.com/EasternJournalist/utils3d.git", "9a4eb15e4021b67b12c460c7057d642626897ec8"),
        "mtlbvh": ("https://github.com/pedronaugusto/mtlbvh.git", None), "mtldiffrast": ("https://github.com/pedronaugusto/mtldiffrast.git", None),
        "mtlmesh": ("https://github.com/pedronaugusto/mtlmesh.git", None), "mtlgemm": ("https://github.com/pedronaugusto/mtlgemm.git", None),
        "trellis2-apple": ("https://github.com/pedronaugusto/trellis2-apple.git", None)}
XCODE = "/Applications/Xcode.app/Contents/Developer"


def step(msg):
    print(f"INSTALL {msg}", flush=True)


def sh(cmd, cwd=None, env=None):
    r = subprocess.run(cmd, cwd=cwd, env={**os.environ, **(env or {})}, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"{' '.join(cmd[:3])}…: {(r.stderr or r.stdout)[-600:]}")
    return r.stdout


def fetch_repo(url, dst, commit=None):
    """git when it is there; else the archive (GitHub/GitLab zip), so a Mac without Xcode's tools can install."""
    if not url.endswith(".zip") and shutil.which("git") and subprocess.run(["xcode-select", "-p"], capture_output=True).returncode == 0:
        sh(["git", "clone"] + ([] if commit else ["--depth", "1"]) + [url, dst])
        if commit:
            sh(["git", "-C", dst, "checkout", commit])
        return
    import io, urllib.request, zipfile
    owner_repo = url.split("github.com/")[1].removesuffix(".git") if "github.com" in url else None
    ref = commit or "HEAD"
    zurl = f"https://codeload.github.com/{owner_repo}/zip/{ref}" if owner_repo else url
    data = urllib.request.urlopen(urllib.request.Request(zurl, headers={"User-Agent": "cs-motion"}), timeout=300).read()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        top = z.namelist()[0].split("/")[0]
        z.extractall(os.path.dirname(dst))
    os.rename(os.path.join(os.path.dirname(dst), top), dst)


def make_venv():
    """Python 3.11+ for the engine: uv, the app's bundled Python (CS_MOTION_PYTHON in the desktop app), or a recent python3."""
    venv = os.path.join(ENGINE, ".venv")
    if os.path.isdir(venv):
        return
    uv = shutil.which("uv")
    if uv:
        sh([uv, "venv", venv, "--python", "3.11"])
        return
    for cand in (os.environ.get("INTERIOR_PYTHON"), os.environ.get("CS_MOTION_PYTHON"), shutil.which("python3.12"), shutil.which("python3.11"), shutil.which("python3")):
        if not cand:
            continue
        v = subprocess.run([cand, "-c", "import sys; print(sys.version_info >= (3, 11))"], capture_output=True, text=True).stdout.strip()
        if v == "True":
            sh([cand, "-m", "venv", venv])
            return
    raise RuntimeError("No Python 3.11 or newer was found to run the engine.")


def main():
    if platform.machine() != "arm64" or platform.system() != "Darwin":
        raise RuntimeError("TRELLIS here needs a Mac with Apple Silicon.")
    mem = int(sh(["sysctl", "-n", "hw.memsize"])) / 2 ** 30
    if mem < 23:
        raise RuntimeError(f"This Mac has {mem:.0f} GB of memory; TRELLIS.2 needs 24 GB or more.")
    free = shutil.disk_usage(os.path.dirname(ENGINE) if os.path.exists(os.path.dirname(ENGINE)) else os.path.expanduser("~")).free / 2 ** 30
    if free < 20:
        raise RuntimeError(f"{free:.0f} GB free; the engine and its weights need about 20 GB.")
    if "--token" in sys.argv:
        tok = sys.argv[sys.argv.index("--token") + 1]
        os.makedirs(os.path.expanduser("~/.cache/huggingface"), exist_ok=True)
        open(os.path.expanduser("~/.cache/huggingface/token"), "w").write(tok)
    os.makedirs(os.path.dirname(ENGINE), exist_ok=True)
    if not os.path.exists(os.path.join(ENGINE, "setup.sh")):
        step("fetching the TRELLIS.2 Mac port")
        if os.path.exists(ENGINE):
            shutil.rmtree(ENGINE)
        fetch_repo(REPO, ENGINE)
    deps = os.path.join(ENGINE, "deps")
    os.makedirs(deps, exist_ok=True)
    for name, (url, commit) in DEPS.items():
        dst = os.path.join(deps, name)
        if not os.path.isdir(dst):
            step(f"fetching {name}")
            fetch_repo(url, dst, commit)
    if not os.path.isdir(os.path.join(ENGINE, "TRELLIS.2")):
        step("fetching Microsoft's TRELLIS.2")
        fetch_repo("https://github.com/microsoft/TRELLIS.2.git", os.path.join(ENGINE, "TRELLIS.2"))
    eigen = os.path.join(deps, "trellis2-apple", "o-voxel", "third_party", "eigen")
    if not os.path.exists(os.path.join(eigen, "Eigen", "Dense")):
        step("fetching Eigen for o_voxel")
        if os.path.isdir(eigen):
            shutil.rmtree(eigen)
        fetch_repo("https://gitlab.com/libeigen/eigen/-/archive/3.4.0/eigen-3.4.0.zip", eigen)
    step("building for C++20 (PyTorch 2.15+)")
    for f in glob.glob(os.path.join(deps, "*", "setup.py")) + glob.glob(os.path.join(deps, "*", "*", "setup.py")):
        s = open(f).read()
        if '"-std=c++17"' in s:
            open(f, "w").write(s.replace('"-std=c++17"', '"-std=c++20"'))
    metal = os.path.isdir(XCODE)
    env = {"DEVELOPER_DIR": XCODE} if metal else {"SKIP_METAL": "1"}
    if metal:
        step("downloading Apple's Metal toolchain")
        subprocess.run(["xcodebuild", "-downloadComponent", "MetalToolchain"], env={**os.environ, **env}, capture_output=True)
    make_venv()
    step("setting up Python, packages and patches (several minutes)" + ("" if metal else "; no Xcode, so without the Metal modules"))
    sh(["bash", "setup.sh"], cwd=ENGINE, env=env)
    py = os.path.join(ENGINE, ".venv", "bin", "python")
    uv = shutil.which("uv")
    sh(([uv, "pip", "install", "--python", py] if uv else [py, "-m", "pip", "install"]) + ["einops"])
    base = os.path.join(ENGINE, "TRELLIS.2", "trellis2", "representations", "mesh", "base.py")
    s = open(base).read()
    skip = "        return  # Skip — Metal cumesh segfaults on large decode meshes\n"
    if skip in s:
        step("re-enabling hole filling")
        s = s.replace("    def fill_holes(self, max_hole_perimeter=3e-2):\n" + skip,
                      "    def fill_holes(self, max_hole_perimeter=3e-2):\n"
                      "        if cumesh is None:\n            return\n        try:\n            self._fill_holes(max_hole_perimeter)\n"
                      "        except RuntimeError as e:\n            import warnings\n            warnings.warn(f\"cumesh.fill_holes failed ({e}); skipping\")\n\n"
                      "    def _fill_holes(self, max_hole_perimeter):\n")
        open(base, "w").write(s)
    step("checking DINOv3 access")
    ok = subprocess.run([py, "-c", "from huggingface_hub import hf_hub_download as d; d('facebook/dinov3-vitl16-pretrain-lvd1689m', 'config.json')"],
                        capture_output=True, text=True)
    if ok.returncode:
        raise RuntimeError("Hugging Face refused DINOv3: sign in with a token whose account has accepted the licence at "
                           "https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m")
    print("INSTALL ok", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"INSTALL failed: {e}", flush=True)
        sys.exit(1)
