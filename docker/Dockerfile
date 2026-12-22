# Everything the project runs on (README.md, "Docker"): Node.js, the packages of the app and of the
# image generators, LilyPond (music), Python and Chromium (previews of the 3D scenes).
#
# The packages are installed in /node_modules. The project is not in the image: bin/run mounts it
# at the same path as on the host, and Node finds the packages there because it looks for
# node_modules in every parent folder, up to /. So the host has no node_modules, and starting a
# container downloads nothing.
FROM node:26-trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates git lilypond chromium fonts-roboto fonts-noto-core \
 && rm -rf /var/lib/apt/lists/*
# the Python generators' environment
COPY svg-tools/python/requirements.txt /tmp/requirements.txt
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/venv && /opt/venv/bin/pip install --no-cache-dir -r /tmp/requirements.txt
# The packages: installed in a folder of their own, then moved, because npm ignores the workspaces
# (svg-tools/node) of a project that is at /. Compilers are there only for this step, for native
# packages without a prebuilt binary. The last command checks that the native ones load.
WORKDIR /deps
COPY package.json package-lock.json ./
COPY svg-tools/node/package.json svg-tools/node/
RUN apt-get update && apt-get install -y --no-install-recommends make g++ \
 && npm ci --no-audit --no-fund \
 && rm node_modules/flashcards-svg-tools-node && mv node_modules /node_modules \
 && apt-get purge -y make g++ && apt-get autoremove -y && rm -rf /deps/* /var/lib/apt/lists/* /root/.npm \
 && node -e "new (require('better-sqlite3'))(':memory:').prepare('select 1').get(); require('@resvg/resvg-js'); require('esbuild').transformSync('1')" \
 && ls -d /node_modules/d3 /node_modules/jsdom /node_modules/@mathjax/src /node_modules/three
WORKDIR /
# HOST: inside the container the servers listen on every interface; bin/serve and bin/dev publish
# them on the host's 127.0.0.1 only. Chromium's own sandbox does not work inside a container.
ENV PATH=/node_modules/.bin:$PATH HOST=0.0.0.0 FC_PYTHON=/opt/venv/bin/python MPLBACKEND=svg \
    CHROMIUM=/usr/bin/chromium CHROMIUM_FLAGS="--no-sandbox --disable-dev-shm-usage" npm_config_update_notifier=false
