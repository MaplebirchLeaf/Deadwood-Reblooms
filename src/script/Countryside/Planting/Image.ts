export const weeds = 'img/misc/countryside/weeds.png';

export default function image(path: string, className = 'icon'): HTMLImageElement {
  const element = document.createElement('img');
  element.className = className;
  element.width = element.height = 30;
  element.alt = '';
  element.draggable = false;
  element.setAttribute('aria-hidden', 'true');
  void Promise.resolve()
    .then(() => loadImage(path))
    .then(source => {
      if (typeof source === 'string') element.src = source;
      else console.warn(`种植贴图无法加载：${path}`);
    })
    .catch(error => console.warn(`种植贴图无法加载：${path}`, error));
  return element;
}
