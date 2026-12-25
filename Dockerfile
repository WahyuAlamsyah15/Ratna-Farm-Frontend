FROM node:24-slim AS builder

WORKDIR /app

# Hindari memakai package-lock.json Windows agar optional binding Linux (@rolldown) terpasang bersih
COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .

ARG VITE_API_URL=""
ARG VITE_MAPBOX_TOKEN=""
ARG VITE_MAPBOX_STYLE=""
ARG VITE_NOMINATIM_URL=""
ARG VITE_WA_NOMOR=""
ARG VITE_WA_TAMPIL=""
ARG VITE_FARM_LAT=""
ARG VITE_FARM_LNG=""
ARG VITE_QRIS_MERCHANT=""
ARG VITE_QRIS_NMID=""
ARG VITE_SIMULASI_PEMBAYARAN=""

ENV VITE_API_URL=$VITE_API_URL \
    VITE_MAPBOX_TOKEN=$VITE_MAPBOX_TOKEN \
    VITE_MAPBOX_STYLE=$VITE_MAPBOX_STYLE \
    VITE_NOMINATIM_URL=$VITE_NOMINATIM_URL \
    VITE_WA_NOMOR=$VITE_WA_NOMOR \
    VITE_WA_TAMPIL=$VITE_WA_TAMPIL \
    VITE_FARM_LAT=$VITE_FARM_LAT \
    VITE_FARM_LNG=$VITE_FARM_LNG \
    VITE_QRIS_MERCHANT=$VITE_QRIS_MERCHANT \
    VITE_QRIS_NMID=$VITE_QRIS_NMID \
    VITE_SIMULASI_PEMBAYARAN=$VITE_SIMULASI_PEMBAYARAN

RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
