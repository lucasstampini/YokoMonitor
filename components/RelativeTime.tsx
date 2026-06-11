"use client";

import { useEffect, useState } from "react";

function format(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return "agora";
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}

export default function RelativeTime({ iso }: { iso: string | null }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (!iso) return;
    const update = () => setText(format(iso));
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, [iso]);

  if (!iso) return <span>nunca</span>;
  return <span suppressHydrationWarning>{text ?? "…"}</span>;
}
