import axios from 'axios'

// Module top-level has no Nuxt context, so resolve runtimeConfig lazily and cache it.
let API_BASE;

const apiBase = () => {
  if (API_BASE === undefined) {
    try {
      API_BASE = useRuntimeConfig().public.backendUrl || '';
    } catch {
      // Not in a Nuxt context yet; retry on the next call.
      return '';
    }
  }
  return API_BASE;
};

export const login = async (email,password) => {
  const response = await axios.post(`${apiBase()}/auth/login`, {email:email,password:password});
  console.log("RESP", response)
  const authToken = response.data?.access_token;
  if(authToken != null) {
    sessionStorage.setItem("authToken",authToken)
    sessionStorage.setItem("user",JSON.stringify(response.data.user))
    return authToken;
  }
  else {
    return null;
  }
}

export const register = async (name,email,password) => {
  const response = await axios.post(`${apiBase()}/auth/register`, {name:name,email:email,password:password});
  const authToken = response.data?.access_token;
  if(authToken != null) {
    sessionStorage.setItem("authToken",authToken)
    return authToken;
  }
  else {
    return null;
  }
}

// main API function
export const useApi = async (method, path, params = {}, data = {}, reattempt=false) => {
  // try to obtain token if it doesn't currently exist
  let authToken = sessionStorage.getItem("authToken")
  if (!authToken || authToken=="null") {
    const router = useRouter();
    console.log("ROUTER", router);
    router.push("/login");
    return;
  }
  // attempt to run API
  try {
    const response = await axios({
      method,
      url: `${apiBase()}${path}`,
      responseType: 'json',
      params,
      data,
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });

    return response;
  } catch (error) {
    throw error;
  }
};