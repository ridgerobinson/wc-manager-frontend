import axios from 'axios';
import { toast } from 'react-toastify';

const axiosInstance = axios.create();

// Read the token at request time (not once at app load), so requests made right after
// logging in carry the new token instead of "Bearer null"
axiosInstance.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('accessToken');

  if (accessToken) config.headers['Authorization'] = `Bearer ${accessToken}`;
  else delete config.headers['Authorization'];

  return config;
});

let redirectingToLogin = false;

// Add a response interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    // 1. SUCCESS HANDLING
    // We check the method to avoid spamming toasts on background GET requests.
    const method = response.config.method?.toLowerCase();

    const showSuccessToast = response.config.showSuccessToast;
    
    // The API answers 200 with Response: 0 when it refuses a request (e.g. validation): show why, not "successful"
    if (response.data?.Response === 0) {
      if (method !== 'get' && response.data.Error) toast.error(response.data.Error);
      return response;
    }

    // A save that stopped to ask a question (e.g. a player with the same name exists) didn't save anything yet
    if (response.data?.MatchingPlayer) return response;

    if (method !== 'get' && !!showSuccessToast) {
      // Look for a specific message from your backend, or use a default
      const successMessage = response.data?.message || 'Operation successful!';
      toast.success(successMessage);
    }
    
    // Always return the response so the calling component gets the data
    return response; 
  },
  (error) => {
    // 2. SESSION EXPIRED / INVALID TOKEN
    // Clear the stale token and send the user to sign in again, once, without a toast per request
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');

      if (!redirectingToLogin && window.location.pathname !== '/login') {
        redirectingToLogin = true;
        window.location.assign('/login');
      }

      return Promise.reject(error);
    }

    // 3. ERROR HANDLING
    // Extract the error message provided by your backend, or fallback to the HTTP error
    const errorMessage = 
      error.response?.data?.message || 
      error.message || 
      'An unexpected error occurred.';
      
    toast.error(errorMessage);
    
    // Always reject the promise so the calling component knows it failed
    return Promise.reject(error);
  }
);

export default axiosInstance;