// Edge Function `claude-chat`: đọc khóa do admin nhập (bảng app_secrets) hoặc biến môi trường.
// Mọi tài khoản đã đăng nhập đều gọi được hàm này; khóa không bao giờ gửi về trình duyệt.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function getApiKey(): Promise<string> {
  const { data } = await admin.from("app_secrets").select("value").eq("key", "ANTHROPIC_API_KEY").maybeSingle();
  return data?.value || Deno.env.get("ANTHROPIC_API_KEY") || "";
}
// Dùng: const apiKey = await getApiKey();
// Gọi https://api.anthropic.com/v1/messages với header "x-api-key": apiKey và "anthropic-version": "2023-06-01".
// Nên kiểm tra người gọi đã đăng nhập (header Authorization) trước khi gọi AI để tránh bị lạm dụng.
