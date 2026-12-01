import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.1";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MILESTONES = [100, 1000, 10000];

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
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

    const { songId, currentPlayCount } = body as Record<string, unknown>;

    if (
      typeof songId !== "string" ||
      songId.length < 10 ||
      songId.length > 100 ||
      typeof currentPlayCount !== "number" ||
      !Number.isFinite(currentPlayCount) ||
      currentPlayCount < 0
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid input: songId (string) and currentPlayCount (positive number) required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`Checking milestones for song ${songId} with ${currentPlayCount} plays`);

    const milestoneReached = MILESTONES.find(
      (m) => currentPlayCount >= m && currentPlayCount < m + 10
    );

    if (!milestoneReached) {
      return new Response(
        JSON.stringify({ message: "No milestone reached" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { data: existingNotification } = await supabase
      .from("notifications")
      .select("id")
      .eq("song_id", songId)
      .eq("type", "play_milestone")
      .ilike("message", `%${milestoneReached.toLocaleString()} plays%`)
      .single();

    if (existingNotification) {
      return new Response(
        JSON.stringify({ message: "Already notified for this milestone" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { data: song, error: songError } = await supabase
      .from("songs")
      .select("title, user_id, cover_url")
      .eq("id", songId)
      .single();

    if (songError || !song) {
      return new Response(
        JSON.stringify({ error: "Song not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, full_name")
      .eq("id", song.user_id)
      .single();

    const { data: userData } = await supabase.auth.admin.getUserById(song.user_id);
    const userEmail = userData?.user?.email;

    await supabase.from("notifications").insert({
      user_id: song.user_id,
      type: "play_milestone",
      message: `🎉 Congratulations! Your song "${song.title}" has reached ${milestoneReached.toLocaleString()} plays!`,
      song_id: songId,
    });

    if (resendApiKey && userEmail) {
      try {
        const resend = new Resend(resendApiKey);
        const milestoneEmoji = milestoneReached >= 10000 ? "🏆" : milestoneReached >= 1000 ? "🌟" : "🎵";

        await resend.emails.send({
          from: "Xenco Music <onboarding@resend.dev>",
          to: [userEmail],
          subject: `${milestoneEmoji} Your song hit ${milestoneReached.toLocaleString()} plays!`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h1 style="color: #333;">${milestoneEmoji} Milestone Reached!</h1>
              <p style="color: #666; font-size: 16px;">Hey ${profile?.username || profile?.full_name || 'there'},</p>
              <p style="color: #666; font-size: 16px;">Your song <strong>"${song.title}"</strong> has just reached <strong style="color: #8B5CF6; font-size: 20px;">${milestoneReached.toLocaleString()}</strong> plays!</p>
              ${song.cover_url ? `<img src="${song.cover_url}" alt="${song.title}" style="width: 200px; height: 200px; border-radius: 8px; margin: 20px 0;" />` : ''}
              <p style="color: #666;">Keep up the great work!</p>
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                <p style="color: #999; font-size: 14px;">- The Xenco Music Team</p>
              </div>
            </div>
          `,
        });
      } catch (emailError) {
        console.error("Error sending email:", emailError);
      }
    }

    return new Response(
      JSON.stringify({ success: true, milestone: milestoneReached }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in check-play-milestones function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
