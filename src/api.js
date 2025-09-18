import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api", // backend server
});

// USER
export const createUser = (userData) => API.post("/users", userData);
export const getUsers = () => API.get("/users");

// FOOD LOG
export const addFoodLog = (foodData) => API.post("/foods", foodData);
export const getFoodLogs = (userId) => API.get(`/foods/${userId}`);
