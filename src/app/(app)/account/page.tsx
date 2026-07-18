import { getCurrentUserContext } from "@/lib/data/profile";
import { LinkPartnerForm, UnlinkPartnerButton } from "@/components/account/PartnerLinkForm";

export default async function AccountPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) return null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Account</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Signed in as {ctx.profile.email}
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-lg border border-black/10 p-4 dark:border-white/10">
        <h2 className="font-medium">Shared visibility</h2>
        {ctx.partnerProfile ? (
          <>
            <p className="text-sm text-black/70 dark:text-white/70">
              Linked with <strong>{ctx.partnerProfile.display_name || ctx.partnerProfile.email}</strong>.
              You can each see one another&apos;s classes, readings, and dashboard.
            </p>
            <UnlinkPartnerButton />
          </>
        ) : (
          <>
            <p className="text-sm text-black/70 dark:text-white/70">
              Link your accounts so you can both see each other&apos;s reading schedule. They need to
              have already signed up.
            </p>
            <LinkPartnerForm />
          </>
        )}
      </section>
    </div>
  );
}
