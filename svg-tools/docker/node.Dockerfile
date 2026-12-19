# Node.js generators (svg_images.md): node svg-tools/build.mjs --docker <id>
# Built from svg-tools/ as the context. The dependencies are installed where the generators
# resolve them (/work/svg-tools/node/node_modules); build.mjs mounts the repository on /work
# (read-only) and an anonymous volume over node_modules, which Docker fills from this image.
FROM node:22-bookworm-slim
WORKDIR /work/svg-tools/node
COPY node/package.json node/package-lock.json ./
RUN npm ci --no-audit --no-fund
