import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface BookingSelection {
  serviceId: string;
  useOffer: boolean;
}

interface BookingContextValue extends BookingSelection {
  setServiceId: (serviceId: string) => void;
  setUseOffer: (useOffer: boolean) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

/** Lets any button on the page pre-fill the booking section. */
export function BookingProvider({ children }: { children: ReactNode }) {
  const [serviceId, setServiceId] = useState("powder-extension");
  const [useOffer, setUseOffer] = useState(false);
  const value = useMemo(
    () => ({ serviceId, useOffer, setServiceId, setUseOffer }),
    [serviceId, useOffer],
  );
  return <BookingContext value={value}>{children}</BookingContext>;
}

export function useBooking(): BookingContextValue {
  const value = useContext(BookingContext);
  if (!value) throw new Error("useBooking must be used inside BookingProvider");
  return value;
}
