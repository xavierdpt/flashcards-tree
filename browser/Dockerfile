# Visible browser for reading sources (references.md), run by server/browser.js:
#   docker build -t flashcards-browser browser/
# Google Chrome runs as a plain process (no automation flags) and shows its window on the host's
# X server (the X11 socket and the Xauthority file are mounted by server/browser.js), so the user
# can pass robot checks by hand. playwright-core is used only to install Chrome and its libraries.
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
 && npx playwright-core install --with-deps chrome \
 && apt-get update && apt-get install -y --no-install-recommends \
      poppler-utils fonts-noto fonts-noto-cjk fonts-noto-color-emoji fonts-liberation fonts-dejavu \
 && rm -rf /var/lib/apt/lists/*
COPY daemon.mjs outcome.mjs ./
ENV HOME=/tmp
CMD ["node", "daemon.mjs"]
