"use client";

import { useState, useTransition } from "react";
import { useFormContext, useWatch, type FieldValues } from "react-hook-form";
import { CheckCircle2, CircleAlert, ExternalLink, Eye, EyeOff, Search } from "lucide-react";
import { toast } from "sonner";

import { VideoFrame } from "@/components/VideoFrame";
import { Button } from "@/components/ui/button";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { isSingleVideo, needsLookup, normalizeVideoUrl, toVideoEmbed } from "@/lib/embed";
import { checkVideoLinkAction } from "../actions";

/**
 * A past service's video link. Lighter than the live field: the player is
 * shown only on request, because a long list would otherwise load dozens.
 */
export function RecordingLinkField({ name }: { name: string }) {
  const form = useFormContext<FieldValues>();
  const value = (useWatch({ control: form.control, name }) as string | undefined) ?? "";
  const [checked, setChecked] = useState<{ url: string; warning: string | null } | null>(null);
  const [preview, setPreview] = useState(false);
  const [checking, startCheck] = useTransition();
  const embed = isSingleVideo(value) ? toVideoEmbed(value) : null;
  const result = checked?.url === value.trim() ? checked : null;

  function test() {
    const link = value.trim();
    if (!link) {
      form.setError(name, { type: "manual", message: "Paste the video's link" });
      return;
    }
    startCheck(async () => {
      let res: Awaited<ReturnType<typeof checkVideoLinkAction>>;
      try {
        res = await checkVideoLinkAction({ url: link, section: "recordings" });
      } catch {
        toast.error("Couldn't test the link. Check your connection and try again.");
        return;
      }
      if (!res.ok) {
        form.setError(name, { type: "manual", message: res.error.message });
        setChecked(null);
        return;
      }
      const saved = res.data.url;
      if (!isSingleVideo(saved)) {
        form.setError(name, { type: "manual", message: "Use the link of one video (not a channel or Page)." });
        setChecked(null);
        return;
      }
      if (saved !== link) {
        form.setValue(name, saved, { shouldDirty: true, shouldValidate: true });
        toast.success("Link tidied up so it plays on the website.");
      } else form.clearErrors(name);
      // Fill in an empty title from YouTube.
      const titlePath = name.replace(/videoUrl$/, "title");
      if (res.data.title && !String(form.getValues(titlePath) ?? "").trim()) {
        form.setValue(titlePath, res.data.title.slice(0, 140), { shouldDirty: true, shouldValidate: true });
      }
      setChecked({ url: saved, warning: res.data.warning ?? null });
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <FormField
        control={form.control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Video link</FormLabel>
            <div className="flex flex-col gap-2 sm:flex-row">
              <FormControl>
                <Input
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://www.facebook.com/share/v/…"
                  {...field}
                  value={field.value ?? ""}
                  onBlur={() => {
                    field.onBlur();
                    if (needsLookup(value) && !checking) test();
                  }}
                />
              </FormControl>
              <Button type="button" variant="outline" className="shrink-0" loading={checking} onClick={test}>
                <Search /> Test link
              </Button>
            </div>
            <FormDescription>The recorded video on Facebook or YouTube: open it, tap Share → Copy link and paste it here.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      {result && (
        <p
          className={
            result.warning
              ? "flex gap-2 rounded-md bg-amber-500/10 p-2 text-sm text-amber-800 dark:text-amber-300"
              : "flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400"
          }
        >
          {result.warning ? <CircleAlert className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
          {result.warning ?? "The link works."}
        </p>
      )}

      {embed && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
            {preview ? <EyeOff /> : <Eye />} {preview ? "Hide preview" : "Preview"}
          </Button>
          <a
            href={normalizeVideoUrl(value)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Open on {embed.kind.startsWith("youtube") ? "YouTube" : "Facebook"} <ExternalLink className="size-3" />
          </a>
        </div>
      )}
      {embed && preview && (
        <div className="overflow-hidden rounded-lg border bg-muted">
          <VideoFrame key={embed.src} embed={embed} title="Recording preview" />
        </div>
      )}
    </div>
  );
}
