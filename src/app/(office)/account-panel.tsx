import { Button, Meta } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { requireOwner } from "@/lib/auth/owner";

export async function AccountPanel() {
  const { owner } = await requireOwner();
  return (
    <div className="flex flex-col items-end gap-8 desktop:items-start">
      <Meta className="hidden max-w-full truncate desktop:block">{owner.email}</Meta>
      <form action={signOut}>
        <Button type="submit" variant="ghost">
          Sign out
        </Button>
      </form>
    </div>
  );
}
