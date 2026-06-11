"use client";

import { useRef, useState, useTransition } from "react";
import { addSite } from "@/app/actions";

export default function AddSiteForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addSite(formData);
      if (result.error) setError(result.error);
      else formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} action={handleSubmit} className="flex flex-wrap items-start gap-3">
      <input
        name="name"
        placeholder="Nome"
        required
        className="h-10 w-40 rounded-md border border-white/10 bg-navy/40 px-3 text-sm text-white placeholder:text-idle focus:border-blue-bright/60 focus:outline-none"
      />
      <input
        name="url"
        placeholder="exemplo.com.br"
        required
        className="h-10 min-w-0 flex-1 rounded-md border border-white/10 bg-navy/40 px-3 font-mono text-sm text-white placeholder:text-idle focus:border-blue-bright/60 focus:outline-none"
        style={{ minWidth: "200px" }}
      />
      <button
        type="submit"
        disabled={isPending}
        className="h-10 rounded-md bg-blue px-5 text-sm font-medium text-white transition-colors hover:bg-blue-bright disabled:opacity-50"
      >
        {isPending ? "Adicionando…" : "Adicionar"}
      </button>
      {error && (
        <p className="w-full font-mono text-xs text-down" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
