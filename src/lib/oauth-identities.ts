import type { OAuthProvider } from "@/types/auth";

export const SANDBOX_OAUTH_IDENTITIES: Record<
  OAuthProvider,
  Array<{ name: string; email: string; subtitle: string; initials: string }>
> = {
  google: [
    {
      name: "Elena Vance",
      email: "elena.vance@aurelia.finance",
      subtitle: "Google Workspace • Existing Private Client",
      initials: "EV",
    },
    {
      name: "Alex Rivera",
      email: "alex.rivera@gmail.com",
      subtitle: "Personal Google Account • New Treasury Profile",
      initials: "AR",
    },
  ],
  github: [
    {
      name: "Marcus Sterling",
      email: "marcus.sterling@aurelia.finance",
      subtitle: "@msterling • Existing Institutional Pro",
      initials: "MS",
    },
    {
      name: "Priya Nair",
      email: "priya.nair@github.dev",
      subtitle: "@priyanair • New Treasury Profile",
      initials: "PN",
    },
  ],
};
