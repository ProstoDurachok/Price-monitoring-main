import axios from "axios";

const api = axios.create({
    baseURL: process.env.REACT_APP_API_BASE_URL,
});

// Получение списка сетей
export const getSources = async (cityId) =>
    await api.get("/sources/list", {
        params: {
            city_id: cityId,
            token: process.env.REACT_APP_API_TOKEN,
            limit: 60,
        },
    });

// Получение списка городов
export const getCities = async () =>
    await api.get("/cities/list", {
        params: { token: process.env.REACT_APP_API_TOKEN, limit: 200 },
    });

// Получение списка категорий
export const getCategories = async (cityId, sourceId) =>
    await api.get("/categories/list", {
        params: {
            city_id: cityId,
            source_id: sourceId,
            token: process.env.REACT_APP_API_TOKEN,
        },
    });

// Получение списка товаров
export const getProducts = async (cityId, sourceId, categoryId, page, limit) =>
    await api.get("/products/list", {
        params: {
            city_id: cityId,
            source_id: sourceId,
            category_id: categoryId,
            token: process.env.REACT_APP_API_TOKEN,
        },
    });
