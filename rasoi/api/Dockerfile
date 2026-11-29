FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY scripts ./scripts
COPY src ./src
# npm ci triggers postinstall, which builds data/recipes.db (~25 s, ~190 MB) inside the image
RUN npm ci --omit=dev && npm cache clean --force
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
USER node
CMD ["node", "src/server.js"]
