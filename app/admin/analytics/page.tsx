import { redirect } from "next/navigation";
import { createClient as createServerClient } from "../../../utils/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { DEMO_MODE } from "../../../utils/demo/mode";
import {
  DEMO_UNCLICKED_PROPERTIES,
  DEMO_USER,
  DEMO_USER_STATS,
} from "../../../utils/demo/data";
import AnalyticsClient from "./AnalyticsClient";

export type UserStat = {
  user_id: string;
  email: string;
  is_admin: boolean;
  last_sign_in_at: string | null;
  postcode_areas: string[];
  views_total: number;
  views_30d: number;
  important_count: number;
};

export type UnclickedProperty = {
  propalt_property_id: string;
  propalt_address: string | null;
  postcode: string | null;
  brand_name: string | null;
  event_date: string | null;
  price: number | null;
};

export default async function AnalyticsPage() {
  if (DEMO_MODE) {
    return (
      <AnalyticsClient
        userStats={DEMO_USER_STATS}
        unclickedProperties={DEMO_UNCLICKED_PROPERTIES}
        currentUserEmail={DEMO_USER.email}
      />
    );
  }

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, is_manager")
    .eq("user_id", user.id)
    .single();
  if (!profile?.is_admin && !profile?.is_manager) redirect("/properties");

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

  const applyBrand = (q: any) =>
    brandIds ? q.in("brand_id", brandIds) : q;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: { users: authUsers } },
    { data: profiles },
    { data: areas },
    { data: events },
    { data: prospectRows },
    { data: exclProps },
    { data: convProps },
  ] = await Promise.all([
    adminClient.auth.admin.listUsers({ perPage: 1000 }),
    applyBrand(supabase.from("profiles").select("user_id, email, is_admin")),
    supabase.from("user_postcode_areas").select("user_id, postcode_area"),
    applyBrand(supabase.from("property_events").select("user_id, property_id, event_type, created_at")),
    applyBrand(supabase.from("prospecting_run").select("propalt_property_id, propalt_address, postcode, brand_name, event_date, price")),
    applyBrand(supabase.from("excluded_properties").select("propalt_property_id")),
    applyBrand(supabase.from("converted_properties").select("propalt_property_id")),
  ]);

  type EventRow = { user_id: string; property_id: string; event_type: string; created_at: string };
  type ProspectRow = { propalt_property_id: string; propalt_address: string | null; postcode: string | null; brand_name: string | null; event_date: string | null; price: number | null };

  const typedEvents = (events ?? []) as EventRow[];
  const typedProspectRows = (prospectRows ?? []) as ProspectRow[];

  const authMap = new Map((authUsers ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]));

  const areasMap = new Map<string, string[]>();
  for (const a of areas ?? []) {
    if (!areasMap.has(a.user_id)) areasMap.set(a.user_id, []);
    areasMap.get(a.user_id)!.push(a.postcode_area);
  }

  const userStats: UserStat[] = ((profiles ?? []) as { user_id: string; email: string; is_admin: boolean }[])
    .map((p) => {
      const userEvents = typedEvents.filter((e) => e.user_id === p.user_id);
      return {
        user_id: p.user_id,
        email: p.email,
        is_admin: p.is_admin,
        last_sign_in_at: authMap.get(p.user_id) ?? null,
        postcode_areas: (areasMap.get(p.user_id) ?? []).sort(),
        views_total: userEvents.filter((e) => e.event_type === "view").length,
        views_30d: userEvents.filter((e) => e.event_type === "view" && e.created_at >= thirtyDaysAgo).length,
        important_count: userEvents.filter((e) => e.event_type === "important").length,
      };
    })
    .sort((a, b) => (b.last_sign_in_at ?? "").localeCompare(a.last_sign_in_at ?? ""));

  type IdRow = { propalt_property_id: string };
  const removedIds = new Set([
    ...(exclProps as IdRow[] ?? []).map((r) => r.propalt_property_id),
    ...(convProps as IdRow[] ?? []).map((r) => r.propalt_property_id),
  ]);
  const viewedIds = new Set(
    typedEvents.filter((e) => e.event_type === "view").map((e) => e.property_id)
  );

  const seenUprns = new Set<string>();
  const unclickedProperties: UnclickedProperty[] = [];
  for (const r of typedProspectRows) {
    const pid = r.propalt_property_id;
    if (!pid || seenUprns.has(pid)) continue;
    seenUprns.add(pid);
    if (!removedIds.has(pid) && !viewedIds.has(pid)) {
      unclickedProperties.push({
        propalt_property_id: pid,
        propalt_address: r.propalt_address,
        postcode: r.postcode,
        brand_name: r.brand_name,
        event_date: r.event_date,
        price: r.price,
      });
    }
  }

  return (
    <AnalyticsClient
      userStats={userStats}
      unclickedProperties={unclickedProperties}
      currentUserEmail={user.email ?? ""}
    />
  );
}
