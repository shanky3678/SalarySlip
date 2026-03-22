FROM node:20-bullseye AS builder
WORKDIR /app

COPY client/package*.json client/
RUN cd client && npm install
COPY client/ client/
RUN cd client && npm run build

COPY server/package*.json server/
RUN cd server && npm install --omit=dev
COPY server/ server/

FROM node:20-bullseye-slim
WORKDIR /app
COPY --from=builder /app/server /app/server
COPY --from=builder /app/client/dist /app/client/dist
WORKDIR /app/server
EXPOSE 4890
CMD ["node", "index.js"]
