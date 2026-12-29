# Frontend compilado y servido con nginx, que además reenvía /api al gateway.
FROM docker.io/library/node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# false: usa Keycloak y el backend real. true: datos de ejemplo, sin backend.
ARG VITE_USE_MOCKS=false
ENV VITE_USE_MOCKS=${VITE_USE_MOCKS}
RUN npm run build

FROM docker.io/library/nginx:1.27-alpine
# La imagen de nginx sustituye las variables de esta plantilla al arrancar.
ENV KEYCLOAK_ORIGIN=http://localhost:8180
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
