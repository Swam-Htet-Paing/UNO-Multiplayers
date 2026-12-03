FROM node:22-alpine AS deps
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY server/ ./
USER node
EXPOSE 10000
CMD ["node", "server.js"]