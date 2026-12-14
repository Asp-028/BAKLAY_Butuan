import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useBookingStore } from "~/stores/booking";
import { useAuthStore } from "~/stores/auth";
import type { BookingStatus, CreateBookingPayload } from "~/types/booking";

/** API-backed bookings. The store owns authorization and mutation validation. */
export function useBookings() {
  const store = useBookingStore();
  const auth = useAuthStore();
  const { loading, error } = storeToRefs(store);
  const bookings = computed(() => {
    const user = auth.currentUser;
    if (!auth.isAuthenticated || !user) return [];
    return store.bookings.filter(booking => user.role === "client"
      ? booking.clientId === user.id
      : user.role === "establishment" && booking.establishmentId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
  const pendingCount = computed(() => bookings.value.filter(booking => booking.status === "pending").length);

  async function refreshBookings() {
    if (loading.value || !auth.isAuthenticated) return;
    if (auth.isClient) await store.fetchMyBookings();
    else if (auth.isEstablishment) await store.fetchEstablishmentBookings();
  }

  function requestBooking(payload: CreateBookingPayload) {
    return store.createBooking(payload);
  }

  async function setStatus(id: string, status: BookingStatus): Promise<boolean> {
    if (status === "cancelled") return store.cancelBooking(id);
    return Boolean(await store.updateBookingStatus(id, status));
  }

  return { bookings, pendingCount, loading, error, refreshBookings, requestBooking, setStatus };
}
