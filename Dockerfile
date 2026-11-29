# Demo/development container for Saarthi AI.
FROM oven/bun:1

WORKDIR /app

# Install dependencies from the committed Bun lockfile for repeatable builds.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

ENV HOST=0.0.0.0
EXPOSE 3000

# TanStack Start server functions run through the Vite development server.
CMD ["bun", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
