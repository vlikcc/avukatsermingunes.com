# WhatsApp bildirimleri için open-wa Easy API imajı.
# Docker Hub'daki openwa/wa-automate imajı eski (2025-02) ve güncel 5.x
# sürümüyle açılamıyor; bu imaj sürümü sabitleyip paketi derleme anında kurar.
FROM node:22-bookworm-slim

ARG WA_AUTOMATE_VERSION=5.15.2

ENV NODE_ENV=production \
    WA_HOST=0.0.0.0 \
    WA_PORT=8080 \
    IS_DOCKER=true \
    WA_DISABLE_SPINS=true \
    WA_USE_CHROME=true \
    WA_EXECUTABLE_PATH=/usr/bin/google-chrome \
    CHROME_PATH=/usr/bin/google-chrome \
    PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    LANG=en_US.UTF-8

RUN apt-get update && apt-get install -y --no-install-recommends \
      wget gnupg ca-certificates procps dumb-init fonts-liberation \
    && wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg \
    && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list \
    && apt-get update && apt-get install -y --no-install-recommends google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app
RUN npm init -y >/dev/null && npm install --omit=dev --ignore-scripts @open-wa/wa-automate@${WA_AUTOMATE_VERSION} \
    && npm cache clean --force

# Docker Swarm (Dokploy) kapsayıcılarında Chrome kendi sandbox'ını açamıyor
# ("Failed to move to new namespace"); kapsayıcı yalıtımı yeterli olduğundan
# sandbox kapatılır. /dev/shm de küçük olduğundan paylaşımlı bellek kullanılmaz.
COPY wa.config.json start.cjs ./

RUN groupadd -r owauser && useradd -r -g owauser -G audio,video -m owauser \
    && mkdir -p /sessions && chown -R owauser:owauser /sessions /usr/src/app

USER owauser
EXPOSE 8080
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
# start.cjs: tarayıcı açılamazsa süreci kapatır; Docker yeniden başlatır (bkz. dosyanın başı).
CMD ["node", "start.cjs"]
