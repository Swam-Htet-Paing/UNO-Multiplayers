FROM node:22-alpine AS deps # Stage 1: lightweight Alpine Node 22 image for installing production dependencies
WORKDIR /app # Set working directory inside the build stage
COPY server/package*.json ./ # Copy package manifests to leverage Docker layer caching
RUN npm ci --omit=dev && npm cache clean --force # Install exact prod dependencies and clear npm cache

FROM node:22-alpine # Stage 2: clean final runtime image
ENV NODE_ENV=production # Run Node and libraries in production mode
WORKDIR /app # Set working directory in runtime image
COPY --from=deps /app/node_modules ./node_modules # Copy pre-installed dependencies from deps stage
COPY server/ ./ # Copy application source code into container
USER node # Run process as non-root node user for security
EXPOSE 10000 # Document port 10000 used by the server
CMD ["node", "server.js"] # Start the server entry point on container launch
