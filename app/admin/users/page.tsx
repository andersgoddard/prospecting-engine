import { redirect } from "next/navigation";
import { createClient } from "../../../utils/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { DEMO_MODE } from "../../../utils/demo/mode";
import { DEMO_USER, DEMO_USERS } from "../../../utils/demo/data";
import type { UserWithAreas } from "../page";
import UsersClient from "./UsersClient";

export default async function UsersPage() {
  if (DEMO_MODE) {
    return (
      <UsersClient
        users={DEMO_USERS}
        currentUserEmail={DEMO_USER.email}
        readOnly
      />
    );
  }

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

  const readOnly = !profile?.is_admin;

  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  let brandIds: number[] | null = null;
  if (profile?.is_manager && !profile?.is_admin) {
    const { data: mb } = await supabase
      .from("manager_brands")
      .select("brand_id")
      .eq("manager_user_id", user.id);
    brandIds = (mb ?? []).map((b) => b.brand_id as number);
  }

  const profilesQuery = supabase.from("profiles").select("*").order("email");
  const [{ data: profiles }, { data: areas }, { data: { users: authUsers } }] = await Promise.all([
    brandIds ? (profilesQuery as any).in("brand_id", brandIds) : profilesQuery,
    supabase.from("user_postcode_areas").select("*"),
    adminClient.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  const authMap = new Map((authUsers ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]));

  const users: UserWithAreas[] = ((profiles ?? []) as { user_id: string; email: string; is_admin: boolean }[]).map((p) => ({
    user_id: p.user_id,
    email: p.email,
    is_admin: p.is_admin,
    postcode_areas: (areas ?? [])
      .filter((a) => a.user_id === p.user_id)
      .map((a) => a.postcode_area)
      .sort(),
    last_sign_in_at: authMap.get(p.user_id) ?? null,
  }));

  return <UsersClient users={users} currentUserEmail={user.email ?? ""} readOnly={readOnly} />;
}
