const preference = "cf-device-until";
export function clearOptional() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key === preference || key === "cf-theme" || /^careerforge-.*-jobs$/.test(key))
        localStorage.removeItem(key);
    }
  } catch {
    /* Private browsing can disable storage. */
  }
}
export function remembersTheme() {
  try {
    return Number(localStorage.getItem(preference)) > Date.now();
  } catch {
    return false;
  }
}
export function setRemember(enabled: boolean) {
  clearOptional();
  if (enabled) {
    localStorage.setItem(preference, String(Date.now() + 30 * 86400000));
    localStorage.setItem("cf-theme", document.documentElement.dataset.theme || "light");
  }
}
export function expireStorage() {
  if (!remembersTheme()) clearOptional();
}
