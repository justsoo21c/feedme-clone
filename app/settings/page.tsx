import { redirect } from "next/navigation";

import { getMyProfile, ProfileForm } from "@/features/profile";

export default async function SettingsPage() {
  const profile = await getMyProfile();
  if (!profile) redirect("/auth/login?next=/settings");

  return (
    <div className="mx-auto w-full max-w-sm">
      <ProfileForm
        id={profile.id}
        email={profile.email}
        displayName={profile.display_name}
        createdAt={profile.created_at}
        updatedAt={profile.updated_at}
      />
    </div>
  );
}
