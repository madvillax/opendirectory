import { useNavigate } from "@tanstack/react-router";
import type { FormHTMLAttributes } from "react";

/**
 * A GET form that searches /apps. Without JavaScript it submits normally;
 * with it, the router navigates client-side (what next/form did).
 */
export function SearchForm({ children, ...rest }: Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "method" | "onSubmit">) {
  const navigate = useNavigate();
  return (
    <form
      {...rest}
      action="/apps"
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        const search: Record<string, string> = {};
        for (const [k, v] of new FormData(e.currentTarget)) {
          if (typeof v === "string" && v.trim() !== "") search[k] = v.trim();
        }
        void navigate({ to: "/apps", search });
      }}
    >
      {children}
    </form>
  );
}
