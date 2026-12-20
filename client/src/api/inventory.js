import http, { cleanParams } from './http.js';

export const listProducts = (params = {}, { signal } = {}) =>
  http.get('/products', { params: cleanParams(params), signal }).then((res) => res.data);

export const listCategories = () => http.get('/products/categories').then((res) => res.data.data);

export const getProduct = (id) => http.get(`/products/${id}`).then((res) => res.data.data);

export const createProduct = (payload) => http.post('/products', payload).then((res) => res.data.data);

export const updateProduct = (id, payload) => http.patch(`/products/${id}`, payload).then((res) => res.data.data);

export const deleteProduct = (id) => http.delete(`/products/${id}`);

export const listProductMovements = (id, params = {}) =>
  http.get(`/products/${id}/movements`, { params: cleanParams(params) }).then((res) => res.data);

export const recordMovement = (id, payload) => http.post(`/products/${id}/movements`, payload).then((res) => res.data.data);

export const listMovements = (params = {}, { signal } = {}) =>
  http.get('/movements', { params: cleanParams(params), signal }).then((res) => res.data);

export const getDashboard = () => http.get('/dashboard').then((res) => res.data.data);
