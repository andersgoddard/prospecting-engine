import { redirect } from "next/navigation";
import { createClient } from "../../utils/supabase/server";
import PropertiesClient from "./PropertiesClient";

export type ProspectRow = {
  id: number;
  propalt_property_id: string | null;
  brand_id: number | null;
  contact_type: string | null;
  contact_code: string | null;
  property_code: string | null;
  branch: string | null;
  type: string | null;
  status: string | null;
  reapit_address: string | null;
  propalt_address: string | null;
  postcode: string | null;
  district: string | null;
  registered: string | null;
  name: string | null;
  brand_name: string | null;
  recent_reduced_price: number | null;
  first_listed_price: number | null;
  listed_date: string | null;
  event_date: string | null;
  listing_status: string | null;
  last_sold_date: string | null;
  similarity: number | null;
  price: number | null;
};

export type PropertyGroup = ProspectRow & { match_count: number };

export default async function PropertiesPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("brand_id, is_manager, is_admin")
    .eq("user_id", user.id)
    .single();

  const isManager = profile?.is_manager ?? false;
  const isAdmin = profile?.is_admin ?? false;
  let brandIds: number[] = [profile?.brand_id ?? 1];
  let allowedAreas: string[] = [];

  if (isManager) {
    const [{ data: managerBrands }, { data: managedUsers }] = await Promise.all([
      supabase.from("manager_brands").select("brand_id").eq("manager_user_id", user.id),
      supabase.from("profiles").select("user_id").eq("manager_user_id", user.id),
    ]);

    const mBrandIds = (managerBrands ?? []).map((b) => b.brand_id as number);
    brandIds = mBrandIds.length > 0 ? mBrandIds : [profile?.brand_id ?? 1];

    const managedUserIds = (managedUsers ?? []).map((p) => p.user_id as string);
    if (managedUserIds.length > 0) {
      const { data: areaRows } = await supabase
        .from("user_postcode_areas")
        .select("user_id, postcode_area")
        .in("user_id", managedUserIds);
      const hasUnrestricted = managedUserIds.some(
        (uid) => !(areaRows ?? []).some((a) => a.user_id === uid)
      );
      allowedAreas = hasUnrestricted
        ? []
        : [...new Set((areaRows ?? []).map((a) => a.postcode_area as string))];
    }
  } else {
    const { data: areaRows } = await supabase
      .from("user_postcode_areas")
      .select("postcode_area")
      .eq("user_id", user.id);
    allowedAreas = (areaRows ?? []).map((r) => r.postcode_area as string);
  }

  const [{ data: rows }, { data: exclContacts }, { data: exclProps }, { data: convProps }] = await Promise.all([
    supabase.from("prospecting_run").select("*").in("brand_id", brandIds).order("similarity", { ascending: false }),
    supabase.from("excluded_contacts").select("contact_code").in("brand_id", brandIds),
    supabase.from("excluded_properties").select("propalt_property_id").in("brand_id", brandIds),
    supabase.from("converted_properties").select("propalt_property_id").in("brand_id", brandIds),
  ]);

  const excludedContactCodes = new Set((exclContacts ?? []).map((r) => r.contact_code as string));
  const excludedPropertyIds = new Set([
    ...(exclProps ?? []).map((r) => r.propalt_property_id as string),
    ...(convProps ?? []).map((r) => r.propalt_property_id as string),
  ]);

  const activeRows = ((rows ?? []) as ProspectRow[]).filter(
    (r) =>
      !excludedContactCodes.has(r.contact_code ?? "") &&
      !excludedPropertyIds.has(r.propalt_property_id ?? "")
  );

  function rowScore(row: ProspectRow): number {
    const isRentListing =
      row.listing_status === "Rent Listed" || row.listing_status === "Rent Reduced";
    const type = row.type ?? "";
    const isLettingsProperty = type.includes("Lettings") && type.includes("Property");
    const isSalesProperty = type.includes("Sales") && type.includes("Property");
    const isProperty = isLettingsProperty || isSalesProperty;
    const isMatchingProperty =
      (isRentListing && isLettingsProperty) || (!isRentListing && isSalesProperty);

    let score = 0;
    if (isMatchingProperty) score = 3;
    else if (isProperty) score = 2;
    // applicant or unknown stays at 0

    // similarity (0–1) is a safe tiebreaker within each tier
    return score + Number(row.similarity ?? 0);
  }

  // Group by propalt_property_id, keeping the best-match contact per property
  const grouped = new Map<string, { row: ProspectRow; count: number }>();
  for (const row of activeRows) {
    const key = row.propalt_property_id ?? String(row.id);
    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, { row, count: 1 });
    } else {
      grouped.set(key, {
        row: rowScore(row) > rowScore(existing.row) ? row : existing.row,
        count: existing.count + 1,
      });
    }
  }

  const propertyGroups: PropertyGroup[] = Array.from(grouped.values()).map(
    ({ row, count }) => ({ ...row, match_count: count })
  );

  return (
    <PropertiesClient
      groups={propertyGroups}
      userEmail={user.email ?? null}
      userId={user.id}
      allowedAreas={allowedAreas}
      isAdminOrManager={isAdmin || isManager}
    />
  );
}
