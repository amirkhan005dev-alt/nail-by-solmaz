import type { ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useBooking } from "@/features/booking/booking-context";

type Props = Pick<ButtonProps, "variant" | "size" | "className"> & {
  children: ReactNode;
  serviceId?: string;
  withOffer?: boolean;
  onBook?: () => void;
};

/** Every booking button: pre-fills the booking section and brings it into view. */
export function BookButton({ children, serviceId, withOffer, onBook, ...button }: Props) {
  const { setServiceId, setUseOffer } = useBooking();
  return (
    <Button asChild {...button}>
      <a
        href="#booking"
        onClick={(event) => {
          if (serviceId) setServiceId(serviceId);
          if (withOffer) setUseOffer(true);
          if (onBook) {
            // Inside a dialog: close it first, since an open dialog locks scrolling.
            event.preventDefault();
            onBook();
            window.setTimeout(() => {
              document.getElementById("booking")?.scrollIntoView();
            }, 250);
          }
        }}
      >
        {children}
      </a>
    </Button>
  );
}
