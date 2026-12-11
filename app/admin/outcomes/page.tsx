import { redirect } from "next/navigation";
import { createClient } from "../../../utils/supabase/server";
import { DEMO_MODE } from "../../../utils/demo/mode";
import { DEMO_OUTCOMES, DEMO_USER } from "../../../utils/demo/data";
import OutcomesClient from "./OutcomesClient";

export type OutcomeRecord = {
  id: string;
  propalt_property_id: string;
  reason: string;
  address: string | null;
  created_at: string;
  source: "converted" | "excluded";
  // populated only for converted_properties records
  lead_status: string | null;
  valuation_date: string | null;
  instruction_date: string | null;
  move_in_date: string | null;
  fee_type: string | null;
  fee_value: number | null;
  monthly_rental: number | null;
};

export default async function OutcomesPage() {
  if (DEMO_MODE) {
    return (
      <OutcomesClient
        outcomes={DEMO_OUTCOMES}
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

  const [{ data: converted }, { data: excluded }] = await Promise.all([
    applyBrand(supabase
      .from("converted_properties")
      .select("id, propalt_property_id, reason, address, created_at, lead_status, valuation_date, instruction_date, move_in_date, fee_type, fee_value, monthly_rental"))
      .order("created_at", { ascending: false }),
    applyBrand(supabase
      .from("excluded_properties")
      .select("id, propalt_property_id, reason, address, created_at"))
      .order("created_at", { ascending: false }),
  ]);

  type ConvertedRow = { id: string; propalt_property_id: string; reason: string; address: string | null; created_at: string; lead_status: string | null; valuation_date: string | null; instruction_date: string | null; move_in_date: string | null; fee_type: string | null; fee_value: number | null; monthly_rental: number | null };
  type ExcludedRow = { id: string; propalt_property_id: string; reason: string; address: string | null; created_at: string };

  const outcomes: OutcomeRecord[] = [
    ...((converted ?? []) as ConvertedRow[]).map((r) => ({ ...r, source: "converted" as const })),
    ...((excluded ?? []) as ExcludedRow[]).map((r) => ({
      ...r,
      source: "excluded" as const,
      lead_status: null,
      valuation_date: null,
      instruction_date: null,
      move_in_date: null,
      fee_type: null,
      fee_value: null,
      monthly_rental: null,
    })),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <OutcomesClient
      outcomes={outcomes}
      currentUserEmail={user.email ?? ""}
      readOnly={readOnly}
    />
  );
}
