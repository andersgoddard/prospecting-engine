import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../../../../utils/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, brand_id")
    .eq("user_id", user.id)
    .single();
  if (!profile?.is_admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const brandId: number = profile.brand_id ?? 1;

  const adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { users }: { users: { email: string; postcodes: string[] }[] } = await req.json();

  const results = await Promise.allSettled(
    users.map(async ({ email, postcodes }) => {
      const { data, error } = await adminClient.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/properties`,
      });
      if (error) {
        console.error("inviteUserByEmail failed for", email, JSON.stringify(error));
        const msg = error.message.toLowerCase().includes("already registered") ||
                    error.message.toLowerCase().includes("already been registered") ||
                    error.message.toLowerCase().includes("database error saving new user")
          ? "already registered"
          : error.message;
        throw new Error(msg);
      }

      await adminClient
        .from("profiles")
        .upsert({ user_id: data.user.id, email, brand_id: brandId }, { onConflict: "user_id" });

      if (postcodes.length > 0) {
        await adminClient.from("user_postcode_areas").insert(
          postcodes.map((postcode_area) => ({ user_id: data.user.id, postcode_area }))
        );
      }

      return { email, user_id: data.user.id, postcodes };
    })
  );

  const invited = results
    .filter((r): r is PromiseFulfilledResult<{ email: string; user_id: string; postcodes: string[] }> => r.status === "fulfilled")
    .map((r) => r.value);

  const failed = results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r, i) => ({ email: users[i].email, error: (r.reason as Error).message }));

  return NextResponse.json({ invited, failed });
}
