# Image de production Azriel Paradise (backend + frontend dans un seul conteneur).
# Les donnees (base SQLite et images) vont dans /data : montez-y un disque persistant.
FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3001 \
    DB_PATH=/data/asriel.sqlite \
    UPLOAD_DIR=/data/uploads \
    TRUST_PROXY=true

WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./
COPY frontend/ /app/frontend/

RUN mkdir -p /data && chown -R node:node /data /app
USER node
VOLUME ["/data"]
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
