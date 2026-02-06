FROM node:20-alpine

RUN corepack enable

WORKDIR /app

COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./

COPY apps/storage-service/package.json apps/storage-service/

RUN pnpm install --frozen-lockfile

COPY apps/storage-service apps/storage-service/

WORKDIR /app/apps/storage-service

RUN pnpm build

EXPOSE 3000

CMD ["node", "dist/index.js"]
