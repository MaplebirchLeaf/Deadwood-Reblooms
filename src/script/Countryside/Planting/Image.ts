export const weeds = 'img/misc/countryside/weeds.png';

export default function image(path: string, className = 'icon', amount?: number): HTMLImageElement {
  const element = document.createElement('img');
  element.className = className;
  element.width = element.height = 30;
  element.alt = '';
  element.draggable = false;
  element.setAttribute('aria-hidden', 'true');
  element.onerror = () => element.remove();
  if (amount) {
    element.onload = () => {
      const count = document.createElement('span');
      count.className = 'deadwood-reblooms-orchard-count';
      count.textContent = String(amount);
      count.setAttribute('aria-hidden', 'true');
      element.after(count);
    };
  }
  void Promise.resolve()
    .then(() => loadImage(path))
    .then(source => {
      if (source) element.src = source;
      else element.remove();
    })
    .catch(() => element.remove());
  return element;
}
