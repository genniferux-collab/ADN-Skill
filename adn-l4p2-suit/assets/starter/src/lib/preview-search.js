// A srcdoc preview inherits the embedding page's base URL, including its launch options.
export function previewSearch() {
  return window.location.href === 'about:srcdoc'
    ? new URL(document.baseURI).search
    : window.location.search;
}

export function isTargetLui() {
  const variant = new URLSearchParams(previewSearch()).get('lui');
  return variant !== 'landed';
}
