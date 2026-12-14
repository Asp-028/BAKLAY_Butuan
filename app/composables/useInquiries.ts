import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useInquiryStore } from "~/stores/inquiry";
import { useAuthStore } from "~/stores/auth";
import type { SubmitInquiryPayload, RespondInquiryPayload } from "~/types/inquiry";

export function useInquiries() {
  const store = useInquiryStore();
  const auth = useAuthStore();
  const { loading, error } = storeToRefs(store);
  const inquiries = computed(() => {
    const user = auth.currentUser;
    if (!auth.isAuthenticated || !user) return [];
    return store.inquiries.filter(item => user.role === "client"
      ? item.clientId === user.id
      : user.role === "establishment" && item.establishmentId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
  async function refreshInquiries() {
    if (loading.value || !auth.isAuthenticated) return;
    if (auth.isClient) await store.fetchMyInquiries();
    else if (auth.isEstablishment) await store.fetchEstablishmentInquiries();
  }
  return {
    inquiries, loading, error, refreshInquiries,
    submitInquiry: (payload: SubmitInquiryPayload) => store.createInquiry(payload),
    respondToInquiry: (id: string, payload: RespondInquiryPayload) => store.respondToInquiry(id, payload),
    cancelInquiry: (id: string) => store.cancelInquiry(id),
    closeInquiry: (id: string) => store.closeInquiry(id),
  };
}
