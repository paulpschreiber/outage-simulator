FROM node:current-slim

# Copy package.json and package-lock.json
COPY package*.json ./

# Install npm production packages 
RUN npm install

COPY . /opt/app-root

CMD ["node", "/opt/app-root/src/scripts/setup_db.ts"]