import { cn } from "@/lib/utils";

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-border bg-white/90 px-4 text-sm text-slate-800 outline-none ring-offset-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#3293ff]",
        className,
      )}
      {...props}
    />
  );
}
