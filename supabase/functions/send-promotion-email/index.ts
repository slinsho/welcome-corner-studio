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

    // Check caller is admin
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const callerId = claimsData.claims.sub as string;
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", callerId)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: admin only" }), {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Validate input
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const { userId, promotionId, songTitle, songCover, status } = body as Record<string, unknown>;

    if (
      typeof userId !== "string" || userId.length < 10 ||
      typeof promotionId !== "string" || promotionId.length < 10 ||
      typeof songTitle !== "string" || songTitle.length === 0 || songTitle.length > 500 ||
      (status !== "approved" && status !== "rejected")
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid input parameters" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const safeSongCover = typeof songCover === "string" && songCover.startsWith("http") ? songCover : "";

    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(userId as string);
    
    if (userError || !userData?.user?.email) {
      return new Response(
        JSON.stringify({ success: false, message: "User not found" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userEmail = userData.user.email;

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ success: true, message: "Email skipped - RESEND_API_KEY not configured", emailSkipped: true }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { Resend } = await import("npm:resend@2.0.0");
    const resend = new Resend(resendApiKey);

    const subject = status === "approved"
      ? `🎉 Your song "${songTitle}" promotion has been approved!`
      : `Update on your promotion request for "${songTitle}"`;

    const htmlContent = status === "approved"
      ? `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #000; color: #fff; padding: 20px; border-radius: 10px;">
          <div style="text-align: center;"><h1 style="color: #22c55e;">🎉 Promotion Approved!</h1></div>
          ${safeSongCover ? `<div style="text-align: center;"><img src="${safeSongCover}" alt="Cover" style="width: 200px; height: 200px; object-fit: cover; border-radius: 10px; border: 3px solid #22c55e;" /></div>` : ""}
          <div style="text-align: center;"><h2 style="color: #22c55e;">${songTitle}</h2><p style="color: #ccc;">Your song promotion has been approved and is now featured.</p></div>
          <div style="text-align: center; margin-top: 30px; border-top: 1px solid #333; padding-top: 20px;"><p style="color: #666; font-size: 12px;">Xenco Music</p></div>
        </div>`
      : `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #000; color: #fff; padding: 20px; border-radius: 10px;">
          <div style="text-align: center;"><h1 style="color: #ef4444;">Promotion Update</h1></div>
          <div style="text-align: center;"><h2>${songTitle}</h2><p style="color: #ccc;">Your promotion request was not approved at this time.</p></div>
          <div style="text-align: center; margin-top: 30px; border-top: 1px solid #333; padding-top: 20px;"><p style="color: #666; font-size: 12px;">Xenco Music</p></div>
        </div>`;

    const emailResponse = await resend.emails.send({
      from: "Xenco Music <onboarding@resend.dev>",
      to: [userEmail],
      subject,
      html: htmlContent,
    });

    return new Response(
      JSON.stringify({ success: true, emailResponse }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-promotion-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
