import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Checking for expired promotions...");

    const { data: expiredPromotions, error: fetchError } = await supabase
      .from("promotions")
      .select("id, content_id, user_id, duration_days, views, clicks")
      .eq("status", "active")
      .lt("end_date", new Date().toISOString());

    if (fetchError) throw fetchError;

    if (!expiredPromotions || expiredPromotions.length === 0) {
      return new Response(
        JSON.stringify({ message: "No expired promotions found", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const promotionIds = expiredPromotions.map((p) => p.id);
    const { error: updateError } = await supabase
      .from("promotions")
      .update({ status: "expired" })
      .in("id", promotionIds);
    if (updateError) throw updateError;

    const contentIds = expiredPromotions.map((p) => p.content_id);
    await supabase.from("songs").update({ is_featured: false }).in("id", contentIds);

    const { data: songs } = await supabase.from("songs").select("id, title, cover_url").in("id", contentIds);

    const notifications = expiredPromotions.map((promo) => {
      const song = songs?.find((s) => s.id === promo.content_id);
      return {
        user_id: promo.user_id,
        type: "promotion_expired",
        message: `Your promotion for "${song?.title || 'your song'}" has ended.`,
        song_id: promo.content_id,
      };
    });

    await supabase.from("notifications").insert(notifications);

    if (resendApiKey) {
      const { Resend } = await import("npm:resend@2.0.0");
      const resend = new Resend(resendApiKey);

      for (const promo of expiredPromotions) {
        try {
          const { data: userData } = await supabase.auth.admin.getUserById(promo.user_id);
          if (!userData?.user?.email) continue;

          const song = songs?.find((s) => s.id === promo.content_id);
          const songTitle = song?.title || "your song";

          await resend.emails.send({
            from: "Xenco Music <onboarding@resend.dev>",
            to: [userData.user.email],
            subject: `⏰ Your promotion for "${songTitle}" has ended`,
            html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #000; color: #fff; padding: 20px; border-radius: 10px;">
              <h1 style="color: #f59e0b; text-align: center;">⏰ Promotion Ended</h1>
              <div style="text-align: center;"><h2>${songTitle}</h2><p style="color: #ccc;">Your ${promo.duration_days}-day promotion has ended. Views: ${(promo.views || 0).toLocaleString()}, Clicks: ${(promo.clicks || 0).toLocaleString()}</p></div>
              <p style="color: #666; font-size: 12px; text-align: center; margin-top: 30px; border-top: 1px solid #333; padding-top: 20px;">Xenco Music</p>
            </div>`,
          });
        } catch (emailError) {
          console.error(`Error sending email for promotion ${promo.id}:`, emailError);
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, count: expiredPromotions.length }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in expire-promotions function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
