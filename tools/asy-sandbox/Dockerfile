# Sandbox image for `pnpm asy:render` (blueprint §6.2 "Diagram build"; review finding DIA-A-07).
#
# The image only provides the toolchain. The isolation comes from how it is run, and render.ts
# checks that isolation from inside before compiling anything (no network interface but loopback,
# read-only root, cgroup limits <= 512 MB and <= 2 CPUs); otherwise it refuses (exit 2).
#
# Build (from the repository root):
#   docker build -t trainer-asy-sandbox -f tools/asy-sandbox/Dockerfile tools/asy-sandbox
#
# Run (from the repository root, after `pnpm install` on the host so node_modules exists):
#   mkdir -p build/asy
#   docker run --rm \
#     --network none --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m \
#     --memory 512m --memory-swap 512m --cpus 2 --pids-limit 128 \
#     --cap-drop ALL --security-opt no-new-privileges \
#     -v "$PWD:/work:ro" -v "$PWD/build/asy:/work/build/asy:rw" \
#     trainer-asy-sandbox
#   (add `-e CONTENT_DIR=<dir>` before the image name to render a content directory other than
#   fixtures/content)
#
# Only build/asy is writable; the repository (content sources included) is mounted read-only, and
# TeX runs in paranoid file mode (openin_any=p / openout_any=p, set by render.ts), so a figure
# source can't read files outside its working directory into a published SVG.
#
# Versions: §6.2 pins Asymptote 3.16 and dvisvgm >= 3.2.1. Debian's packages may lag; when they do,
# pin by building from the upstream release tarballs here, and record the versions (render.ts writes
# the detected toolchain versions into every figure's .json sidecar).

FROM node:24-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      asymptote dvisvgm ghostscript \
      texlive-latex-base texlive-latex-recommended texlive-fonts-recommended \
 && rm -rf /var/lib/apt/lists/*

ENV HOME=/tmp \
    TEXMFVAR=/tmp/texmf-var \
    ASYMPTOTE_HOME=/tmp/.asy \
    NODE_ENV=production

USER node
WORKDIR /work

# tsx comes from the mounted node_modules (the repository's own pinned version).
ENTRYPOINT ["node", "node_modules/tsx/dist/cli.mjs", "tools/asy-sandbox/src/render.ts"]
