# Stage 1: lightweight Alpine Node 22 image for installing production dependencies
FROM node:22-alpine AS deps
# Set working directory inside the build stage
WORKDIR /app
# Copy package manifests to leverage Docker layer caching
COPY server/package*.json ./
# Install exact prod dependencies and clear npm cache
RUN npm ci --omit=dev && npm cache clean --force

# Stage 2: clean final runtime image
FROM node:22-alpine
# Run Node and libraries in production mode
ENV NODE_ENV=production
# Set working directory in runtime image
WORKDIR /app
# Copy pre-installed dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
# Copy application source code into container
COPY server/ ./
# Run process as non-root node user for security
USER node
# Document port 10000 used by the server
EXPOSE 10000
# Start the server entry point on container launch
CMD ["node", "server.js"]
