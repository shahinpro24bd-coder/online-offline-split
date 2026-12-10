import { supabase } from "@/integrations/supabase/client";

/** Keeps the public copy of an uploaded picture next to the private storage file. */
export async function savePublicPictureCopy(name: string, file: Blob): Promise<void> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const { error } = await supabase.from("website_pictures").upsert({
    name,
    content_type: file.type || "application/octet-stream",
    data_base64: btoa(bin),
  });
  if (error) throw error;
}
