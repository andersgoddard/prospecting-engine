import { redirect, notFound } from "next/navigation";
import { createClient } from "../../../utils/supabase/server";
import { DEMO_MODE } from "../../../utils/demo/mode";
import { DEMO_USER, getDemoMatches } from "../../../utils/demo/data";
import type { ProspectRow } from "../page";
import PropertyDetailClient from "./PropertyDetailClient";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (DEMO_MODE) {
    const matches = getDemoMatches(id);
    if (matches.length === 0) notFound();

    return (
      <PropertyDetailClient
        property={matches[0]}
        matches={matches}
        userEmail={DEMO_USER.email}
        isAdminOrManager
      />
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: rows }, { data: exclContacts }, { data: profile }] = await Promise.all([
    supabase
      .from("prospecting_run")
      .select("*")
      .eq("propalt_property_id", id)
      .order("similarity", { ascending: false }),
    supabase.from("excluded_contacts").select("contact_code"),
    supabase.from("profiles").select("is_manager, is_admin").eq("user_id", user.id).single(),
  ]);

  const excludedCodes = new Set((exclContacts ?? []).map((r) => r.contact_code as string));
  const activeRows = (rows ?? []).filter((r) => !excludedCodes.has((r as ProspectRow).contact_code ?? ""));

  if (activeRows.length === 0) notFound();

  const property = activeRows[0] as ProspectRow;

  return (
    <PropertyDetailClient
      property={property}
      matches={activeRows as ProspectRow[]}
      userEmail={user.email ?? null}
      isAdminOrManager={(profile?.is_admin ?? false) || (profile?.is_manager ?? false)}
    />
  );
}
