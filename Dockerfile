FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y \
    ffmpeg \
    chromium \
    fonts-liberation \
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libgtk-3-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

RUN npm ci --legacy-peer-deps

COPY . .

# Usa o Chromium já instalado na imagem em vez de baixar o Chrome Headless Shell
# durante o build. render-service.js repassa esse caminho ao Remotion.
ENV REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium

# Variáveis públicas incorporadas ao bundle do frontend no momento do build.
# Nunca passe aqui segredos (service role, AI_ENCRYPTION etc.).
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLIC
ARG VITE_VOICE_API_URL=
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLIC=$VITE_SUPABASE_PUBLIC \
    VITE_VOICE_API_URL=$VITE_VOICE_API_URL

RUN npm run build

RUN mkdir -p out

EXPOSE 3000

CMD ["npm", "start"]
