import axios from 'axios';

const http = axios.create({ baseURL: '/api', timeout: 10000 });

/** Turns an axios error into a message that is safe to show to the user. */
export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error.request && !error.response) return 'Cannot reach the server. Is the API running?';
  return 'Something went wrong. Please try again.';
}

/** Maps the API's validation `details` array to { field: message }. */
export function getFieldErrors(error) {
  const details = error.response?.data?.details ?? [];
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}

// Drops empty filters so the API does not receive e.g. category="".
export const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

export default http;
