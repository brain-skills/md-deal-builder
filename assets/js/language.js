'use strict';

// Choose the locale before initializing dictionaries, number formatters and the editor.
const dealLanguageKey = 'md.deal.language';
try {
  if (localStorage.getItem(dealLanguageKey)==='en') document.documentElement.lang='en';
} catch {}

function tr(ru,en) {
  return document.documentElement.lang==='en' ? en : ru;
}

if (document.documentElement.lang==='en') {
  // Replace just the label. Controls, icons and links can share the same parent.
  for (const el of document.querySelectorAll('[data-en]')) {
    const label=[...el.childNodes].find(node=>node.nodeType===Node.TEXT_NODE && node.data.trim());
    if (label) label.data=label.data.replace(label.data.trim(),()=>el.dataset.en);
  }
  for (const attr of ['title','aria-label']) {
    for (const el of document.querySelectorAll('[data-en-'+attr+']')) {
      el.setAttribute(attr,el.getAttribute('data-en-'+attr));
    }
  }
}
for (const button of document.querySelectorAll('#languageSwitch button')) {
  button.setAttribute('aria-pressed',String(button.lang===document.documentElement.lang));
}
