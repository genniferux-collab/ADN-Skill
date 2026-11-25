// Business commands and drafts have their own identities; they are never attention events.
export function businessShortcuts(config) {
  return config.commands.map(command => ({...command,
    iconSrc:command.iconSrc || `./assets/uploads/lui-command-${command.kind || 'document'}.svg`,
    // An explicit empty list prevents the framework's example catalog from leaking into a business page.
    templates:(command.templates || config.templates.filter(template => !template.commandId || template.commandId === command.id)).map(template => ({...template,
      title:template.title || template.label,
      category:template.category || '全部',
      segments:template.segments || [template.prompt || ''],
      iconSrc:template.iconSrc || (template.icon ? `./assets/uploads/pixso-ai-welcome/${template.icon}.svg` : undefined),
    })),
  }));
}

export function sameDraftSeed(left, right) {
  return !!left && left.text === right.text && left.command?.id === right.command?.id && left.template?.id === right.template?.id &&
    JSON.stringify(left.values || {}) === JSON.stringify(right.values || {}) && JSON.stringify(left.parameterDrafts || {}) === JSON.stringify(right.parameterDrafts || {}) &&
    (left.files || []).length === (right.files || []).length && (left.files || []).every((file, index) => file === right.files[index]);
}
