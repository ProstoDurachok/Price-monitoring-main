FROM node:20 AS builder

WORKDIR /app

# Копируем зависимостный файл
COPY package.json yarn.lock ./
RUN yarn install

# Копируем все исходники и собираем проект
COPY . .
RUN yarn build

# Устанавливаем глобально serve для продакшн-сервера
RUN yarn global add serve

EXPOSE 5173

# Запускаем приложение
CMD ["serve", "-s", "build", "-l", "5173"]
