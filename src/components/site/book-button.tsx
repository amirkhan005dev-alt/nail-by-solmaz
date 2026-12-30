import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

type Props = Pick<ButtonProps, "variant" | "size" | "className"> & {
  children: ReactNode;
  serviceId?: string;
  onBook?: () => void;
};

/** Every booking button leads to the online booking page with the service preselected. */
export function BookButton({ children, serviceId, onBook, ...button }: Props) {
  return (
    <Button asChild {...button}>
      <Link
        to="/booking"
        search={serviceId ? { service: serviceId } : {}}
        onClick={() => onBook?.()}
      >
        {children}
      </Link>
    </Button>
  );
}
