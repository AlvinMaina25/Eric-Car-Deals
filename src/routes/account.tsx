import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { noIndexMeta } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({ meta: [noIndexMeta] }),
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname + location.searchStr },
      });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
