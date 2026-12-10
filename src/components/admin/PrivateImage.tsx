import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { supabase } from "@/integrations/supabase/client";

// Draft previews use the admin's session, never the public image endpoint.
export function PrivateImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [preview, setPreview] = useState<{ path: string; url: string } | null>(null);
  const name = src?.match(/^\/api\/public\/img\/([a-zA-Z0-9._-]{1,200})$/)?.[1];
  useEffect(() => {
    if (!name || !src) return;
    let active = true;
    let objectUrl: string | undefined;
    void supabase.storage.from("site-images").download(name).then(({ data }) => {
      if (!active || !data) return;
      objectUrl = URL.createObjectURL(data);
      setPreview({ path: src, url: objectUrl });
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [name, src]);
  return <img {...props} src={name ? (preview?.path === src ? preview.url : undefined) : src} />;
}