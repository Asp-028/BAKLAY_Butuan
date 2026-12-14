// Bookings and messages update live when another tab changes them.
export default defineNuxtPlugin(() => {
  const bookings = useBookingsState();
  const conversations = useConversationsState();

  window.addEventListener("storage", (event) => {
    if (event.key === storageKeys.bookings) bookings.value = readJson(storageKeys.bookings, []);
    if (event.key === storageKeys.conversations) {
      conversations.value = readJson(storageKeys.conversations, []);
    }
  });
});
