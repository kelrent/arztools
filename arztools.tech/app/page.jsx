import { getLocalAxiosInstance } from "@/lib/local-api";
import HomePage from "@/pages/Main";
export const dynamic = "force-dynamic";

export default async function Home() {
  let onlineData;
  const localApi = await getLocalAxiosInstance();

  try {
    const response = await localApi.get("/online");
    onlineData = response.data.data;
  } catch (error) {
    console.error("Error fetching statistics:", error);
  }
  return <HomePage onlineData={onlineData?.data} />;
}
