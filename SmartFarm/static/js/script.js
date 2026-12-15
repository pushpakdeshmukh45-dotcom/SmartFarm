// SmartFarm client-side helper script
document.addEventListener("DOMContentLoaded", () => {
  const numericInputs = document.querySelectorAll('input[type="number"]');
  numericInputs.forEach((input) => {
    input.addEventListener("input", () => {
      if (input.value !== "" && Number.isNaN(Number(input.value))) {
        input.setCustomValidity("Please enter a valid number.");
      } else {
        input.setCustomValidity("");
      }
    });
  });
});
