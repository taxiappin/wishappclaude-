FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache curl
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p data logs
EXPOSE 4000
CMD ["node", "src/server.js"]
