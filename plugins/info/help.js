'use strict';

const { parseCtx } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
const menuGroups = require('../../lib/menugroups');

let _helpIndex = null;

function buildHelpIndex() {
  const index = new Map();
  // Resolve against the same post-override command list as message dispatch.
  for (const plugin of global.__vanPlugins?.() || []) {
    const cmds = [].concat(plugin.command || []).map(c => String(c).toLowerCase());
    for (const trig of cmds) {
      const primary = plugin.multi && plugin.descs?.[trig] ? trig : cmds[0];
      const usage = String(plugin.usages?.[trig] || plugin.usage || '').trim();
      index.set(trig, {
        primary,
        aliases: plugin.multi ? [] : cmds.slice(1),
        desc: plugin.descs?.[trig] || plugin.desc || 'No description available.',
        usage: usage.startsWith('.') ? usage : ('.' + (plugin.multi ? trig : primary) + ' ' + usage).trim(),
        cat: plugin.category
      });
    }
  }
  return index;
}

function getHelpIndex(force = false) {
  if (!_helpIndex || force) _helpIndex = buildHelpIndex();
  return _helpIndex;
}

module.exports = {
  name: 'help',
  command: ['help'],
  category: 'info',
  desc: 'Show description, usage, and example for any command (cached)',
  usage: '.help <command> | .help --refresh',
  async run(...args) {
    const ctx = parseCtx(args);
    const raw = (ctx.args[0] || '').trim().toLowerCase();
    if (!raw) return ctx.reply('Usage: `.help <command>` (example: `.help donate`)');
    if (raw === '--refresh' || raw === 'refresh') {
      const idx = getHelpIndex(true);
      return ctx.reply(`✅ Help index refreshed (${idx.size} triggers cached).`);
    }

    const q = raw.startsWith(ctx.prefix) ? raw.slice(ctx.prefix.length) : raw.replace(/^\./, '');
    const info = getHelpIndex().get(q);
    if (!info) return ctx.reply(`Command \`${q}\` not found. Try \`.menu\` to browse categories.`);

    const grp = menuGroups.menuGroupOf(info.primary, info.cat);
    const usage = info.usage.replace(/^\./, () => ctx.prefix);
    const rows = [
      `Description: ${info.desc}`,
      `Usage: ${usage}`,
      `Example: ${usage.split('|')[0].trim()}`,
      `Group: ${menuGroups.iconOf(grp.group)} ${menuGroups.labelOf(grp.group)}`,
      ...(info.aliases.length ? [`Aliases: ${info.aliases.slice(0, 6).join(', ')}`] : []),
    ];
    return ctx.reply(folder(`HELP: ${ctx.prefix}${info.primary}`, rows));
  },
};
