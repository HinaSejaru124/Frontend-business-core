# Image Docker du frontend développeur (Next.js 15 / App Router).
# Build multi-stage : dépendances → build → exécution (image finale minimale, sans code source ni devDependencies).

# ---- 1. Dépendances ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- 2. Build ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Les deux valeurs sont lues au moment du build, pas au démarrage : les passer en --build-arg.
# Adresse publique de l'API, montrée dans les exemples de code.
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:8081
# Adresse du moteur vue depuis ce serveur : elle est écrite dans la redirection /developpeur/moteur.
ARG BC_API_URL=http://localhost:8081
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
    BC_API_URL=${BC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ---- 3. Exécution ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# Sortie "standalone" (next.config.mjs) : serveur Node autonome, sans node_modules complet.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/developpeur >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]
