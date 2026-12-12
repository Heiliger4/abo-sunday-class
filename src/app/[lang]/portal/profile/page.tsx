import { KeyRound } from "lucide-react";
import { TextField } from "@/components/portal/fields";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { PageHeader, Panel } from "@/components/portal/ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { portalPage } from "@/lib/page";
import { changePasswordAction as changePasswordActionRef } from "@/server/common";

export default async function ProfilePage() {
  const { t, user } = await portalPage();
  return (
    <>
      <PageHeader title={t.profile.title} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel>
          <div className="flex items-center gap-4">
            <Avatar className="size-16 ring-2 ring-gold/50">
              <AvatarFallback className="bg-primary text-xl font-semibold text-primary-foreground">
                {user.name
                  .split(/\s+/)
                  .map((x) => x[0])
                  .slice(0, 2)
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-heading text-2xl font-semibold">{user.name}</p>
              {user.nameAm ? <p className="text-muted-foreground">{user.nameAm}</p> : null}
              <p className="mt-1 text-sm text-muted-foreground">
                @{user.username} · {t.roles[user.role]}
              </p>
            </div>
          </div>
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><KeyRound className="size-5 text-gold" />{t.profile.changePassword}</span>}>
          {user.mustChangePassword ? (
            <p className="mb-4 rounded-lg border border-gold/40 bg-gold/10 p-3 text-sm">{t.profile.mustChange}</p>
          ) : null}
          <ActionForm action={changePasswordActionRef} resetOnSuccess className="space-y-4">
            <input type="text" name="username" autoComplete="username" value={user.username ?? ""} readOnly hidden />
            <TextField label={t.profile.currentPassword} name="currentPassword" type="password" autoComplete="current-password" required />
            <TextField label={t.profile.newPassword} name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
            <TextField label={t.profile.confirmPassword} name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />
            <SubmitButton pendingLabel={t.common.saving}>{t.profile.changePassword}</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
