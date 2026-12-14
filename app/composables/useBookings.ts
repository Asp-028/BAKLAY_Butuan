import type { Booking, BookingDetails, BookingStatus } from "~/types";

/** Bookings the signed-in account can see: its own, or those for its place. */
export function useBookings() {
  const { user, role, managedPlace, displayName } = useSession();
  const allBookings = useBookingsState();

  const bookings = computed(() =>
    allBookings.value
      .filter((booking) =>
        role.value === "establishment"
          ? booking.establishment === managedPlace.value
          : booking.clientId === user.value,
      )
      .sort((a, b) => b.createdAt - a.createdAt),
  );

  const pendingCount = computed(
    () => bookings.value.filter((booking) => booking.status === "pending").length,
  );

  // Start from storage so a change made in another tab is not overwritten.
  function update(change: (current: Booking[]) => Booking[]) {
    allBookings.value = change(readJson(storageKeys.bookings, allBookings.value));
    writeJson(storageKeys.bookings, allBookings.value);
  }

  function requestBooking(establishment: string, details: BookingDetails) {
    const clientId = user.value;
    if (!clientId || role.value !== "client") return;
    update((current) => [
      ...current,
      {
        ...details,
        id: newId(),
        establishment,
        clientId,
        clientName: displayName.value,
        status: "pending",
        createdAt: Date.now(),
      },
    ]);
  }

  function setStatus(id: string, status: BookingStatus) {
    if (!bookings.value.some((booking) => booking.id === id)) return;
    update((current) =>
      current.map((booking) =>
        booking.id === id && bookingActions(role.value, booking).includes(status)
          ? { ...booking, status }
          : booking,
      ),
    );
  }

  return { bookings, pendingCount, requestBooking, setStatus };
}
