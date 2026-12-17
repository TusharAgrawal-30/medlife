import { redirect } from "next/navigation";
import Home from "@/components/Home";

export default async function Page({ searchParams }: PageProps<"/">) {
  const { code } = await searchParams;
  if (typeof code === "string" && code)
    redirect("/auth/exchange?code=" + encodeURIComponent(code));
  return <Home />;
}
