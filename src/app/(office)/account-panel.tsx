import { Button, Meta } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { requireMember } from "@/lib/auth/access";

export async function AccountPanel() {
  const { member } = await requireMember();
  return (
    <div className="flex flex-col items-end gap-8 desktop:items-start">
      <Meta className="hidden max-w-full truncate desktop:block">{member.email}</Meta>
      <form action={signOut}>
        <Button type="submit" variant="ghost">
          Sign out
        </Button>
      </form>
    </div>
  );
}
