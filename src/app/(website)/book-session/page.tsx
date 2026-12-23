import { permanentRedirect } from "next/navigation";

export default function BookSessionRedirectPage(): never {
  permanentRedirect("/courses");
}
