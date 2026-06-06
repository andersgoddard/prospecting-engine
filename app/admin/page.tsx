import { redirect } from "next/navigation";
import { createClient } from "../../utils/supabase/server";
import AdminClient from "./AdminClient";

export type UserWithAreas = {
  user_id: string;
  email: string;
  is_admin: boolean;
  postcode_areas: string[];
  last_sign_in_at: string | null;
};

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, is_manager")
    .eq("user_id", user.id)
    .single();

  if (!profile?.is_admin && !profile?.is_manager) redirect("/properties");

  return <AdminClient currentUserEmail={user.email ?? ""} />;
}
