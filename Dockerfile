# syntax=docker/dockerfile:1
# El entorno de referencia, fijado de punta a punta. Trae el paquete adentro: lo que se prueba es lo que se construyó.
#   docker build --platform linux/amd64 -t mueble-facil-regresion .
# Chromium 153.0.8010.12 viene en la imagen oficial de Playwright 1.63.0; se fija por huella, no por etiqueta.
FROM mcr.microsoft.com/playwright:v1.63.0-noble@sha256:eff16c30e6f3f4af0a03fa4b706120d5e9b0891c344a27d64559aff5900a4a27
SHELL ["/bin/bash", "-euo", "pipefail", "-c"]
ENV TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 CI=1 PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# Detrás de un proxy que revisa HTTPS: --secret id=ca,src=su-certificado.pem  (no queda en la imagen)
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export CURL_CA_BUNDLE=/run/secrets/ca; fi; \
    curl -fsSL -o /tmp/node.tar.gz https://nodejs.org/dist/v22.24.0/node-v22.24.0-linux-x64.tar.gz; \
    echo "041b90ba23e6cdf953295aa9eb437e4eba1e161eb492d52b63c1860ae428a463  /tmp/node.tar.gz" | sha256sum -c -; \
    tar -xzf /tmp/node.tar.gz -C /usr/local --strip-components=1 --no-same-owner; rm /tmp/node.tar.gz; hash -r; [ "$(node -v)" = v22.24.0 ]

# pdftotext, de la foto del archivo de Ubuntu de un día fijo y solo de ahí: mañana se instala la misma versión.
RUN --mount=type=secret,id=ca,required=false \
    F=https://snapshot.ubuntu.com/ubuntu/20261220T000000Z; O=(-o Dir::Etc::sourcelist=/tmp/foto.list -o Dir::Etc::sourceparts=- -o Acquire::Check-Valid-Until=false -o APT::Update::Error-Mode=any); \
    printf "deb [signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] $F %s main universe\n" noble noble-updates noble-security > /tmp/foto.list; \
    if [ -f /run/secrets/ca ]; then install -m 644 /run/secrets/ca /tmp/ca.pem; O+=(-o Acquire::https::CaInfo=/tmp/ca.pem); fi; \
    apt-get "${O[@]}" update -qq; apt-get "${O[@]}" install -y -qq --no-install-recommends poppler-utils; \
    rm -rf /var/lib/apt/lists/* /tmp/foto.list /tmp/ca.pem; pdftotext -v 2>&1 | grep -F 'version 24.02.0'

WORKDIR /bateria
COPY .npmrc package.json package-lock.json ./
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; npm ci --no-audit --no-fund
COPY . .
CMD ["npm", "test"]
