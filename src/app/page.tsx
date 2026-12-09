import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/auth/rules";

/** The front door is The Office. The proxy sends anyone without a session to sign-in. */
export default function RootPage() {
  redirect(HOME_PATH);
}
