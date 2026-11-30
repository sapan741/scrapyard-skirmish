# Game server image: the room server plus the shared game simulation in js/.
FROM node:22-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev
COPY js ./js
COPY server ./server
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
CMD ["node", "server/index.mjs"]
