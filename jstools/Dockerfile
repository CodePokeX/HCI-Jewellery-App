FROM node:20-alpine

WORKDIR /tools

# Install Chromium + deps
RUN apk add --no-cache \
  chromium \
  nss \
  freetype \
  harfbuzz \
  ca-certificates \
  ttf-freefont

# Install JS tools
RUN npm install -g \
  eslint \
  prettier \
  lighthouse \
  @storybook/cli

CMD ["sh"]
