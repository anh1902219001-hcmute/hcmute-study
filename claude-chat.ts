// Supabase Edge Function: claude-chat
// Khóa API lấy từ bảng app_secrets (admin nhập trong chatbox) hoặc biến môi trường ANTHROPIC_API_KEY.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function getApiKey(): Promise<string> {
  const { data } = await admin.from("app_secrets").select("value").eq("key", "ANTHROPIC_API_KEY").maybeSingle();
  return data?.value || Deno.env.get("ANTHROPIC_API_KEY") || "";
}

const LANG: Record<string, string> = {
  "vi": "tiếng Việt", "en-US": "English (US)", "en-GB": "English (UK)", "zh-CN": "简体中文", "zh-TW": "繁體中文",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Chỉ cho tài khoản đã đăng nhập dùng, tránh bị lạm dụng khóa
    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "Chưa đăng nhập" }, 401);

    const apiKey = await getApiKey();
    if (!apiKey) return json({ answer: "Trợ lý AI chưa được cấu hình khóa API. Vui lòng báo quản trị viên." });

    const { question, history = [], lang = "vi" } = await req.json();
    if (!question || typeof question !== "string") return json({ error: "Thiếu câu hỏi" }, 400);

    const messages = [...(Array.isArray(history) ? history.slice(-6) : []), { role: "user", content: question.slice(0, 4000) }];

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: "Bạn là trợ lý hướng dẫn của thư viện học tập Trường Đại học Công nghệ Kỹ thuật TP.HCM (HCMUTE). " +
          "Trả lời ngắn gọn, chính xác, thân thiện bằng " + (LANG[lang] || LANG["vi"]) + ".",
        messages,
      }),
    });
    const j = await r.json();
    if (!r.ok) return json({ error: j?.error?.message || "Lỗi từ Anthropic" }, 502);
    const answer = (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n");
    return json({ answer });
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});
