// Independent of the simulation so copy controls still work without WebAssembly.
for (const button of document.querySelectorAll<HTMLButtonElement>(".copy")) {
  const code = button.previousElementSibling!.querySelector("code")!;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent!);
      button.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      button.textContent = "Selected";
    }
    setTimeout(() => {
      button.textContent = "Copy";
    }, 2000);
  });
}
