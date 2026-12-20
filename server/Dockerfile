FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
FROM dependencies AS web
COPY client client
CMD ["npm","run","dev","--workspace=client","--","--host","0.0.0.0"]
FROM dependencies AS api
COPY server server
USER node
CMD ["node","server/src/server.js"]
