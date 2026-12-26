export function symbol(index) {
  const sets = [
    '<path d="M8 11h32v25H8zM8 18h32M13 15h1m4 0h1m-5 9 5 4-5 4m10 0h8"/>',
    '<ellipse cx="24" cy="12" rx="14" ry="5"/><path d="M10 12v22c0 7 28 7 28 0V12M10 23c0 7 28 7 28 0"/>',
    '<path d="m24 7 17 9-17 9-17-9zM7 24l17 9 17-9M7 32l17 9 17-9"/>',
    '<circle cx="24" cy="24" r="3"/><path d="M16 16q-7 8 0 16m16 0q7-8 0-16M10 10q-13 14 0 28m28 0q13-14 0-28"/>',
    '<path d="M6 11h36v26H6zM24 11v26M6 18h6v12H6M42 18h-6v12h6"/><circle cx="24" cy="24" r="6"/>',
  ];
  return `<svg class="symbol" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${sets[index]}</svg>`;
}
