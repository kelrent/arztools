"use server";
import axios from "axios";

export const getLocalAxiosInstance = async () => {
  const localApi = axios.create({
    baseURL: "http://127.0.0.1:3000/api",
    timeout: 10000,
    headers: {
      "Content-Type": "application/json"
    }
  });
  return localApi;
};
