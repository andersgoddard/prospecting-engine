import { redirect } from "next/navigation";
import { createClient } from "../../../utils/supabase/server";
import { DEMO_MODE } from "../../../utils/demo/mode";
import CallCoachClient from "./CallCoachClient";

function deriveFirstName(email: string): string {
  const local = email.split("@")[0];
  const first = local.split(".")[0];
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export default async function CallCoachPage() {
  if (DEMO_MODE) {
    return <CallCoachClient firstName="Demo" brandName="Lomond Islington" />;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("brand_id, email")
    .eq("user_id", user.id)
    .single();

  let brandName = "";
  if (profile?.brand_id) {
    const { data: brand } = await supabase
      .from("brands")
      .select("name")
      .eq("id", profile.brand_id)
      .single();
    brandName = brand?.name ?? "";
  }

  const firstName = deriveFirstName(user.email ?? profile?.email ?? "");

  return <CallCoachClient firstName={firstName} brandName={brandName} />;
}
