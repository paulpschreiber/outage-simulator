FROM node:current-slim

WORKDIR /opt/app-root

# Copy package.json and package-lock.json
COPY package*.json ./

# Install npm production packages 
RUN npm install

COPY . /opt/app-root

CMD ["npx", "tsx", "src/scripts/setup_db.ts"]