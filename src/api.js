const BASE_URL = "https://api-service.mutuapps.com";
export const get = async (path) => { 
    const res = await fetch(`${BASE_URL}${path}`);
    if (!res.ok) throw new Error("Failed to fetch");
    const data = await res.json();
    return data.data;
};