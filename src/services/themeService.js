export const getSavedTheme = () =>
  localStorage.getItem("stockpro_tema") || "dark";

export const saveTheme = (theme) =>
  localStorage.setItem("stockpro_tema", theme);

export const applyTheme = ({ html, toggleIcon, toggleLabel }, theme) => {
  html.setAttribute("data-theme", theme);
  toggleIcon.textContent = theme === "dark" ? "☀️" : "🌙";
  toggleLabel.textContent = theme === "dark" ? "Claro" : "Oscuro";
};
