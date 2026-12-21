"use server";
import axios from "axios";

export const getLocalAxiosInstance = async () => {
  const localApi = axios.create({
    baseURL: process.env.NODE_ENV === "development" ? "http://localhost:3000/api" : "https://arztools.tech/api",
    timeout: 10000,
    headers: {
      "Content-Type": "application/json"
    }
  });
  return localApi;
};
