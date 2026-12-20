# Visible browser for reading sources (references.md), run by server/browser.js:
#   docker build -t flashcards-browser browser/
# Chromium shows its window on the host's X server (the X11 socket and the Xauthority file are
# mounted by server/browser.js), so the user can pass robot checks by hand.
FROM node:24-slim
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
 && npx playwright-core install --with-deps chromium \
 && apt-get update && apt-get install -y --no-install-recommends poppler-utils fonts-noto fonts-noto-cjk \
 && rm -rf /var/lib/apt/lists/* \
 && chmod -R a+rX /ms-playwright
COPY daemon.mjs ./
ENV HOME=/tmp
CMD ["node", "daemon.mjs"]
