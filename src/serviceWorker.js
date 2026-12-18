export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
      .then(registration => registration?.unregister());
  }
}
