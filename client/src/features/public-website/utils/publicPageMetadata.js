export function applyPublicPageMetadata(page, title) {
  const previousTitle = document.title;
  const metaDefinitions = [
    ["description", page.meta_desc || ""],
    ["keywords", page.meta_keyword || ""],
  ];
  const previousMeta = metaDefinitions.map(([name]) => {
    const element = document.head.querySelector(`meta[name="${name}"]`);
    return { name, element, content: element?.content ?? null };
  });

  document.title = page.meta_title || title || previousTitle;
  for (const [name, contentValue] of metaDefinitions) {
    let element = document.head.querySelector(`meta[name="${name}"]`);
    if (!element && contentValue) {
      element = document.createElement("meta");
      element.name = name;
      document.head.appendChild(element);
    }
    if (element) element.content = contentValue;
  }

  return () => {
    document.title = previousTitle;
    for (const entry of previousMeta) {
      if (entry.content === null) {
        document.head.querySelector(`meta[name="${entry.name}"]`)?.remove();
      } else if (entry.element) {
        entry.element.content = entry.content;
      }
    }
  };
}
