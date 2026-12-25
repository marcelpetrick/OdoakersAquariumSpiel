# SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
# SPDX-License-Identifier: GPL-3.0-or-later

# Stage 1: build the static site with the same Node.js major as the local pipeline.
FROM node:24.24.0-alpine3.24 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: serve it with an unprivileged nginx; nothing of Node.js ends up in the image.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine3.24
ARG VERSION=dev
LABEL org.opencontainers.image.title="Odoakers Aquarium" \
      org.opencontainers.image.description="Ein niedliches 3D-Aquarium-Spiel für Kinder im Browser." \
      org.opencontainers.image.source="https://github.com/marcelpetrick/OdoakersAquariumSpiel" \
      org.opencontainers.image.licenses="GPL-3.0-or-later" \
      org.opencontainers.image.version="${VERSION}"
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD ["sh", "-c", "wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1"]
