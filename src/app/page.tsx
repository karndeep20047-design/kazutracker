import { AppShell } from "@/components/AppShell";
import { fetchBootstrapData, type BootstrapData } from "@/db/queries";

export const dynamic = "force-dynamic";
export const preferredRegion = "iad1";

export default async function HomePage() {
  let initialData: BootstrapData = {
    mode: "local",
    sessions: null,
    profile: null,
  };

  try {
    initialData = await fetchBootstrapData();
  } catch (error) {
    console.error("SSR bootstrap preload failed, falling back to client hydration:", error);
  }

  return <AppShell initialData={initialData} />;
}
