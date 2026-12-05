/** 图片走游戏资源加载器，取得地址后再设置 src。 */
export default function image(path: string): HTMLImageElement {
  const element = document.createElement('img');
  element.className = 'icon';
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
