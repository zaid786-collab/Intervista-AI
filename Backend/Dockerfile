FROM node:24-slim

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm install --omit=dev

COPY server.js ./
COPY src ./src

EXPOSE 8000

CMD ["node", "server.js"]
