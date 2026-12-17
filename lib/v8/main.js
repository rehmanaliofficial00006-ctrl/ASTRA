'use strict'
const state = require('./store'),
  cards = require('./cards'),
  words = require('./words')
const { index } = require('./registry'),
  groups = require('../menugroups'),
  stats = require('../cmdstats')
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clean = (s) =>
  String(s || '')
    .trim()
    .toLowerCase()
function nameOf(s, p) {
  const a = clean(s)
  return a.startsWith(p) ? a.slice(p.length) : a.replace(/^\./, '')
}
const uptime = () => require('../utils').formatUptime(process.uptime())
const size = 9
function page(items, n) {
  const count = Math.max(1, Math.ceil(items.length / size))
  n = Math.min(count, Math.max(1, Math.floor(Number(n) || 1)))
  return { items: items.slice(size * (n - 1), size * n), n, count }
}
function list(ctx, title, items, n, route, { back = 'menu', direct = false } = {}) {
  const T = (k) => words.t(ctx, k),
    p = ctx.prefix
  const view = page(items, n)
  const actions = []
  if (view.n > 1) actions.push([T('prev'), route + ' ' + (view.n - 1)])
  if (view.n < view.count) actions.push([T('next'), route + ' ' + (view.n + 1)])
  actions.push([T('home'), 'menu'])
  const rows = view.items.map((i) => (Array.isArray(i) ? i : [p + i, direct ? i : 'help ' + i]))
  if (back !== 'menu') rows.push([T('back'), back])
  const lines = view.items.map((i) => (Array.isArray(i) ? i[0] + '  ·  ' + p + i[1] : p + i))
  const rowsText = lines.map(
    (line, i) => '  ' + String((view.n - 1) * size + i + 1).padStart(2, '0') + '   ·   ' + line,
  )
  const head = '✦  *' + title + '*    ' + view.n + ' / ' + view.count
  return cards.send(
    ctx,
    head + '\n\n' + (rowsText.join('\n') || T('empty')) + (back === 'menu' ? '' : '\n↩ ' + p + back),
    actions,
    rows,
  )
}
function suggest(ctx, map, q) {
  const a = require('../didyoumean').suggest(q.slice(0, 48), map, 3)
  return cards.send(
    ctx,
    words.t(ctx, 'bad') + '\n' + a.map((n) => ctx.prefix + n).join('  '),
    [[words.t(ctx, 'home'), 'menu']],
    a.map((n) => [n, 'help ' + n]),
  )
}
function details(name, plugin, prefix) {
  const names = plugin.aliasGroups?.get(name) || [].concat(plugin.command)
  const hint = plugin.hints?.[name] || {}
  const roles = ['owner', 'premium', 'group', 'admin', 'botAdmin'].filter(
    (k) =>
      hint[k] ||
      plugin[k] ||
      (['owner', 'premium'].includes(k) &&
        (plugin.category === k ||
          String(plugin.__file)
            .replace(/\\/g, '/')
            .includes('/plugins/' + k + '/'))),
  )
  let usage = String(hint.usage || plugin.usages?.[name] || plugin.usage || '')
    .trim()
    .split('\n')[0]
    .slice(0, 220)
  if (/^[.!#/]/.test(usage))
    usage = usage.replace(/^\S+\s*/, '').replace(/(\s)\.(?=[a-z0-9])/gi, (_, space) => space + prefix)
  else if (names.includes(usage.split(' ')[0])) usage = usage.split(' ').slice(1).join(' ')
  const cmd = prefix + name
  const ex = hint.example || plugin.example || require('./guidance').sample(name, usage, plugin)
  const media =
    hint.needs ||
    plugin.needs ||
    (/^(setmenubg|setmenuimage|setwelcomebg|setgoodbyebg)$/.test(name)
      ? 'image'
      : /^(s|sticker)$/.test(name)
        ? 'image / video / GIF'
        : null)
  return {
    aliases: names.filter((x) => x !== name),
    roles,
    usage: [cmd, usage].filter(Boolean).join(' '),
    example: ex ? cmd + ' ' + ex : usage && !plugin.v8 ? null : cmd,
    media,
    api: plugin.apiKeyName || null,
  }
}
function help(ctx, map, n) {
  const pl = map.get(n)
  if (!pl) return suggest(ctx, map, n)
  const T = (k) => words.t(ctx, k),
    d = details(n, pl, ctx.prefix)
  const text = [
    '✦  *' + ctx.prefix + n + '*   /   ' + pl.category,
    require('./guidance').desc(n, pl, ctx.lang) || groups.labelOf(index(map).tags.get(n)),
    '',
    '*' + T('use') + '*   ' + d.usage,
    '*' + T('example') + '*   ' + (d.example || T('check')),
    T('aliases') + '   ' + (d.aliases.map((a) => ctx.prefix + a).join(', ') || '—'),
    '',
    T('permission') + '   ' + (d.roles.join(' + ') || T('allUsers')),
    'Media   ' + (d.media || (pl.v8 ? '—' : T('check'))),
    'API   ' + (d.api || (pl.v8 ? '—' : T('check'))),
    'Cooldown   ' + state.cooldown() + ' ms' + (pl.cooldown ? ' + ' + pl.cooldown : ''),
  ].join('\n')
  return cards.send(ctx, text, [
    [T('fav'), 'fav ' + n],
    [T('back'), 'menu ' + index(map).tags.get(n)],
    [T('home'), 'menu'],
  ])
}
async function home(ctx, map, theme) {
  const T = (k) => words.t(ctx, k),
    p = ctx.prefix,
    u = require('../db').getUser(ctx.sender)
  const name = cards
    .clip(ctx.msg?.pushName || u.name || ctx.sender.split('@')[0], 56)
    .replace(/[\r\n]+/g, ' ')
  const rank = ctx.isOwner ? 'Owner' : ctx.isAdmin ? 'Admin' : ctx.isPremium ? 'Premium' : 'Lv. ' + u.level
  const [label, , , , icon] = cards.themes[theme - 1]
  const count = index(map).names.length
  const image = await cards.render(ctx, ctx.sender, {
    theme,
    title: 'Abdul MD',
    subtitle: T('hello') + ', ' + name,
    detail: rank + '    /    ' + count + ' commands    /    v8.0',
    bg: 'menu',
  })
  const body = [
    icon + '  *Abdul MD*   ·   ' + label + '   /   8.0',
    '',
    T('hello') + ', *' + name + '*!',
    state.data.defaults.caption,
    '',
    T('profile') + '  ' + rank + '    ·    Premium  ' + T(ctx.isPremium || ctx.isOwner ? 'yes' : 'no'),
    T('limit') + '  ' + u.limit + '    ·    ' + T('uptime') + '  ' + uptime(),
    T('speed') + '  ' + elapsed(ctx) + ' ms    ·    ' + T('mode') + '  ' + require('../mode').getMode(),
    count + ' commands   ·   Prefix  ' + p,
    '',
    '✦  *' + T('choose') + '*',
    p + 'help ping    ·    ' + p + 'searchcmd video',
    p + 'themes    ·    ' + p + 'languages    ·    ' + p + 'font list',
    p + 'menu aliases',
  ]
    .filter(Boolean)
    .join('\n')
  return cards.send(
    ctx,
    body,
    [
      [T('categories'), 'categories'],
      [T('all'), 'menu all'],
      [T('fav'), 'favorites'],
    ],
    categories(map).slice(0, 9),
    image,
  )
}
const elapsed = (ctx) =>
  ctx.msg?.__rxAt ? Math.max(0, Date.now() - ctx.msg.__rxAt) : (performance.now() - ctx.started).toFixed(2)
const categories = (map) =>
  [...index(map).byGroup]
    .map(([k, a]) => [groups.labelOf(k) + ' (' + a.length + ')', 'menu ' + k])
    .sort((a, b) => a[0].localeCompare(b[0]))
async function personal(ctx, map, op, q) {
  const T = (k) => words.t(ctx, k)
  if (ctx.isGroup) return ctx.reply(T('private'))
  const u = state.user(ctx.sender),
    kit = require('../phase7kit')
  const existing = u.fav ?? kit.getSettings().favorites?.[kit.digitsOf(ctx.sender)]
  u.fav = [...new Set((Array.isArray(existing) ? existing : []).filter((n) => map.has(n)))]
  let arg = q
  if (op === 'fav') {
    if (!arg || /^(list|show)$/.test(q)) op = 'favorites'
    if (/^(del|remove|rm) /.test(q)) op = 'delfav'
    if (q === 'clear') op = 'clearfav'
    arg = q.replace(/^(add|del|remove|rm) /, '')
  }
  const n = nameOf(arg, ctx.prefix)
  if (op === 'favorites') return list(ctx, T('fav'), u.fav, q, 'favorites', { direct: true })
  if (op === 'recent')
    return list(
      ctx,
      T('recent'),
      (u.recent || []).filter((n) => map.has(n)),
      q,
      'recent',
      { direct: true },
    )
  if (op === 'mystats') {
    const s = stats.userStat(ctx.sender)
    return ctx.reply('Σ ' + s.n + '\n' + top(Object.entries(s.cmds), ctx.prefix))
  }
  if (op === 'clearrecent') u.recent = []
  else if (op === 'clearfav') u.fav = []
  else if (!map.has(n)) return suggest(ctx, map, n)
  else if (op === 'delfav') u.fav = u.fav.filter((c) => c !== n)
  else {
    if (u.fav.length >= 90 && !u.fav.includes(n))
      return ctx.reply('Max 90 • ' + ctx.prefix + 'delfav ' + u.fav[0])
    u.fav = [...new Set([...u.fav, n])]
  }
  state.save(true)
  return ctx.reply(T('saved') + '  ' + ctx.prefix + (op === 'clearrecent' ? 'recent' : 'favorites'))
}
const top = (pairs, p) =>
  pairs
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([n, v]) => p + n + '  × ' + v)
    .join('\n') || '—'
async function greeting(ctx, op, q) {
  const s = state.group(ctx.from),
    kind = op.includes('goodbye') ? 'goodbye' : 'welcome',
    T = (k) => words.t(ctx, k)
  if (op === 'welcomesettings')
    return ctx.reply(
      ['welcome', 'goodbye']
        .map(
          (k) =>
            k +
            '   ' +
            (s[k] ?? 'legacy') +
            '   #' +
            (s[k + 'Style'] || state.data.defaults.theme || 1) +
            '\n' +
            (s[k + 'Text'] || state.data.defaults[k + 'Text'] || T(k)),
        )
        .join('\n'),
    )
  if (op.startsWith('preview'))
    return cards.greet(
      ctx.sock,
      ctx.from,
      ctx.sender,
      ctx.groupMetadata || (await ctx.sock.groupMetadata(ctx.from)),
      kind,
      ctx.msg.pushName,
      true,
      ctx.prefix,
    )
  if (op === kind && ['on', 'off'].includes(q)) {
    s[kind] = q === 'on'
    require('../groups').setGroup(ctx.from, { [kind === 'goodbye' ? 'leave' : kind]: s[kind] })
  } else if (op.endsWith('bg')) {
    if (!(await cards.background(ctx, ctx.from + kind))) return ctx.reply(T('photo'))
    s[kind + 'Background'] = q !== 'reset'
  } else if (op.endsWith('style')) {
    const style = cards.number(q)
    if (!style) return ctx.reply(ctx.prefix + op + ' 1-10')
    s[kind + 'Style'] = style
  } else if (op.startsWith('set') && q) s[kind + 'Text'] = cards.clip(ctx.text, 700)
  else if (op.startsWith('reset')) {
    delete s[kind + 'Text']
    delete s[kind + 'Style']
    delete s[kind + 'Background']
    await cards.background({ ...ctx, text: 'reset' }, ctx.from + kind)
  } else return ctx.reply(ctx.prefix + op + ' ' + ctx.definition.usage)
  state.save(true)
  return ctx.reply(T('saved'))
}
async function run(input, map, legacy) {
  const ctx = { ...input, started: performance.now() },
    c = ctx.command,
    pl = map.get(c),
    op = pl.name,
    q = clean(ctx.text),
    p = ctx.prefix
  ctx.lang = state.language(ctx.sender, ctx.from)
  ctx.definition = pl
  const u = state.user(ctx.sender),
    s = state.data.defaults,
    theme = cards.number(u.theme) || cards.number(s.theme) || 1,
    T = (k) => words.t(ctx, k)
  const arg = q.split(/\s+/),
    num = arg.at(-1),
    target = nameOf(arg[0], p)
  const old = () => (legacy.has(c) ? legacy.get(c).run(input) : ctx.reply(T('failed')))
  if ((op === 'speed' && q) || (op === 'tutorial' && !q) || (op === 'storage' && q !== 'system'))
    return old()
  if (state.privateNames.has(op)) return personal(ctx, map, op, q)
  if (/welcome|goodbye/.test(op)) return greeting(ctx, op, q)
  if (op === 'version') return ctx.reply('Abdul MD  ' + require('../../package.json').version)
  if (op === 'runtime') return ctx.reply('Abdul MD  ·  ' + T('uptime') + '  ' + uptime())
  if (['ping', 'speed'].includes(op))
    return ctx.reply(
      'Abdul MD 8.0.0   •   Pong!  ' + elapsed(ctx) + ' ms\n' + T('uptime') + '  ' + uptime(),
    )
  if (op === 'help' && q) return help(ctx, map, target)
  if (op === 'tutorial') return help(ctx, map, target)
  if (op === 'similar') return suggest(ctx, map, target)
  if (op === 'randomcmd') return help(ctx, map, pick(index(map).names))
  if (op === 'totalcommands') {
    const idx = index(map)
    const top = [...idx.byCategory].sort((a, b) => b[1].length - a[1].length).slice(0, 12)
    return ctx.reply(
      [
        idx.names.length + ' commands  ·  ' + map.size + ' names',
        map.catalog.length + ' plugins  ·  ' + idx.byCategory.size + ' categories',
        '',
        ...top.map(([cat, items]) => cat + '   ' + items.length),
      ].join('\n'),
    )
  }
  if (op === 'topcommands') return ctx.reply(top(stats.topCmds(), p))
  if (op === 'newcommands')
    return list(
      ctx,
      'Abdul MD 8.0',
      [...new Set(map.v8added.map((n) => index(map).canonical.get(n)))].sort(),
      q,
      'newcommands',
    )
  if (op === 'searchcmd') {
    if (!q) return ctx.reply(p + 'searchcmd video')
    const term = nameOf(arg.length > 1 && /^\d+$/.test(num) ? arg.slice(0, -1).join(' ') : q, p)
    if (!term || term.length > 96) return ctx.reply(p + 'searchcmd video')
    const idx = index(map)
    const matches = idx.allNames.filter((n) => n.includes(term))
    const found = new Map()
    if (map.has(term)) found.set(idx.canonical.get(term), term)
    for (const n of matches) {
      const primary = idx.canonical.get(n)
      if (!found.has(primary)) found.set(primary, n)
    }
    const arr = [...found.values()]
    return arr.length
      ? list(ctx, term, arr, arg.length > 1 ? num : 1, 'searchcmd ' + term)
      : suggest(ctx, map, q)
  }
  if (['listmenu', 'category', 'menu', 'help', 'allmenu'].includes(op)) {
    if ((op === 'menu' || op === 'help') && (!q || q === 'text'))
      return home({ ...ctx, textOnly: q === 'text' }, map, theme)
    if (op === 'listmenu' || target === 'list' || (!q && op === 'category'))
      return list(ctx, T('categories'), [...categories(map), [T('more'), 'menu tags']], num, 'categories')
    const idx = index(map)
    if (target === 'aliases')
      return list(ctx, 'Commands & aliases', idx.allNames, num, 'menu aliases', { back: 'categories' })
    if (target === 'tags')
      return list(
        ctx,
        T('categories'),
        [...idx.byCategory.keys()].sort().map((k) => [k, 'menu tag-' + k]),
        num,
        'menu tags',
        { back: 'categories' },
      )
    const all = op === 'allmenu' || target === 'all' || /^\d+$/.test(target)
    const tag = target.startsWith('tag-') ? target.slice(4) : null
    const group = groups.resolveMenuGroup(target)
    const a = all
      ? idx.names
      : tag
        ? idx.byCategory.get(tag)
        : idx.byGroup.get(group) || idx.byCategory.get(target)
    if (!a) return suggest(ctx, map, target)
    return list(
      ctx,
      all ? T('all') : tag || groups.labelOf(group),
      a,
      num,
      'menu ' + (all ? 'all' : target),
      { back: tag ? 'menu tags' : 'categories' },
    )
  }
  if (op === 'themes')
    return list(
      ctx,
      'Abdul MD',
      cards.themes.map(([label], i) => [i + 1 + ' ' + label, 'theme ' + (i + 1)]),
      q,
      'themes',
    )
  if (op === 'mytheme' || op === 'menusettings')
    return ctx.reply([cards.themes[theme - 1][0], s.style || 'rich', s.caption].filter(Boolean).join('\n'))
  if (['theme', 'settheme', 'previewtheme'].includes(op)) {
    const n = cards.number(q)
    if (!n) return ctx.reply(p + 'themes')
    if (op === 'previewtheme') return home({ ...ctx, preview: true }, map, n)
    ;(op === 'theme' ? u : s).theme = n
  } else if (op === 'randomtheme')
    u.theme = pick(cards.themes.map((_, i) => i + 1).filter((i) => i !== theme))
  else if (op === 'resettheme') delete u.theme
  else if (op === 'setmenubg') {
    if (!(await cards.background(ctx, 'menu'))) return ctx.reply(T('photo'))
  } else if (op === 'setmenucaption') s.caption = cards.clip(ctx.text, 240)
  else if (op === 'setmenustyle') {
    if (!['rich', 'text'].includes(q)) return ctx.reply(p + op + ' text | rich')
    s.style = q
  } else if (op === 'languages' || (op === 'language' && !q))
    return list(
      ctx,
      T('language'),
      words.labels.map((l, i) => [l, 'lang ' + words.codes[i]]),
      1,
      'languages',
    )
  else if (op === 'mylanguage') return ctx.reply(words.labels[words.codes.indexOf(ctx.lang)])
  else if (op === 'resetlanguage') {
    delete u.lang
    require('../i18n').setUserLang(ctx.sender, 'ur')
  } else if (op.endsWith('language')) {
    const code = words.parse(q)
    if (!code) return ctx.reply(p + 'languages')
    const dest = op === 'language' ? u : op === 'grouplanguage' ? state.group(ctx.from) : s
    dest.lang = code
    ctx.lang = code
    if (op === 'language') require('../i18n').setUserLang(ctx.sender, code === 'en' ? 'en' : 'ur')
  } else return require('./diagnostics').run(ctx, map, op, target, old)
  state.save(true)
  return ctx.reply(T('saved') + '  ' + p + 'menu')
}
module.exports = { run, page, details }
