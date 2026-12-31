(() => {
  const button = document.getElementById("share");
  const status = document.getElementById("share-status");
  const url = "https://card.zivitlaw.co.il/";
  const show = (message) => {
    status.textContent = message;
    status.classList.add("visible");
  };
  button.hidden = false;
  button.addEventListener("click", async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "עו״ד זיוית כהן", url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(url);
      show("הקישור לכרטיס הועתק");
    } catch {
      window.prompt("העתיקו את הקישור לכרטיס", url);
    }
  });
})();
