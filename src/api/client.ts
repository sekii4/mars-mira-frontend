import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  // Prijava se čuva u HttpOnly cookieju (mm_session) koji postavlja backend.
  // withCredentials govori pregledniku da taj cookie šalje uz svaki zahtjev.
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;
