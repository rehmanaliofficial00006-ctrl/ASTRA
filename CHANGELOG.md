# Abdul MD 8.0.0

This release is based on all-main-fixed.zip, version 7.2.1. Abdul MD branding and the original CREDITS.md are retained.

## Commands and compatibility

The runtime accepts 8,882 names. The menu shows 5,070 primary entries, with 3,775 aliases and 37 v7 routes also available through .menu aliases. The v8 definitions include 105 names after the count commands were consolidated. All names in the supplied archive still resolve. See BUG_FIX_REPORT.md for results, setup changes and remaining warnings.

- .speed reports local response time without an argument. Reply to a video with .speed 1.5 for the original media function.
- .storage retains RPG inventory. .storage system is an owner-only disk report.
- .theme selects an individual theme. .settheme sets the owner's global default. The previous owner theme handler remains owner-only at .v7theme.
- .lang ur now chooses Urdu script. Use .lang roman for Roman Urdu. The original language handler remains accessible as .v7lang.
- .tutorial without arguments keeps the original guide. .botstatus gives an uptime summary. The old slot report is available at .myslot or .v7botstatus.
- .fav add ping and .fav remove ping are supported alongside .fav ping and .unfav ping. Version 8 imports the legacy favorites list on first use. Changes are kept separately after that. Personal lists require private chat.
- Group administrators control new welcome and goodbye messages. The existing owner restriction on .welcomestyle and .goodbyestyle is preserved. Owner-only controls and group-only settings remain separate. .ram and .cpu now require owner authorization.
- All 37 compatibility routes follow. The original handler receives its original trigger.

.alive → .v7alive  
.allmenu → .v7allmenu  
.apistatus → .v7apistatus  
.backup → .v7backup  
.botstatus → .v7botstatus  
.category → .v7category  
.clearcache → .v7clearcache  
.cleartemp → .v7cleartemp  
.cpu → .v7cpu  
.fav → .v7fav  
.favorite → .v7favorite  
.favorites → .v7favorites  
.goodbye → .v7goodbye  
.goodbyestyle → .v7goodbyestyle  
.health → .v7health  
.help → .v7help  
.lang → .v7lang  
.language → .v7language  
.listmenu → .v7listmenu  
.menu → .v7menu  
.menuall → .v7menuall  
.ping → .v7ping  
.ram → .v7ram  
.reloadplugins → .v7reloadplugins  
.resetgoodbye → .v7resetgoodbye  
.resetwelcome → .v7resetwelcome  
.runtime → .v7runtime  
.setgoodbye → .v7setgoodbye  
.setwelcome → .v7setwelcome  
.speed → .v7speed  
.storage → .v7storage  
.theme → .v7theme  
.tutorial → .v7tutorial  
.uptime → .v7uptime  
.welcome → .v7welcome  
.welcomestyle → .v7welcomestyle  
.zaban → .v7zaban

## Display and administration

- Ten canvas themes, personal and default preferences, paginated command and category lists, text fallback, search, suggestions, command information, private recent names, usage statistics and favorites.
- Custom join and leave cards, ten styles, fallback profile images, customizable backgrounds, mention and date tokens and group navigation.
- Roman Urdu as the default for new screens, four-language navigation and common responses, and a request-scoped legacy phrase dictionary. Translation coverage is partial for the imported packs.
- A responsive Studio tab extends the existing authenticated admin panel. It shows live memory and average CPU, controls menu appearance and greeting defaults, and works alongside the existing command, API, users, premium, maintenance and backup views.

## Runtime

Registry snapshot caching, media queue limits, pinned HTTP transfers, bounded temporary files, reconnect backoff, shutdown cleanup, locally stored preference recovery and additional offline tests. See BUG_FIX_REPORT.md and SOURCE_AUDIT.json for verification limits.
