export default function traits(core: typeof maplebirch, module: string, title: string) {
  return (id: string, colour: string | (() => string), has: () => boolean, category = title) => {
    const key = `deadwood-reblooms:${module}:trait:${id}:`;
    return { title: category, colour, has, name: () => core.t(key + 'name'), text: () => core.t(key + 'text') };
  };
}
