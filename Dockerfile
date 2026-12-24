FROM node:22-alpine
WORKDIR /app
COPY hosted.mjs server.mjs Daymark-Studio-v0.11.1.html ./
COPY downloads/Daymark-Sync-v0.2.2.zip ./downloads/
ENV NODE_ENV=production
USER node
EXPOSE 8080
CMD ["node", "hosted.mjs"]
