// BioWorkbench v0.3 Intelligent Discovery Edition — classic DSH client module (no ESM).
window.__ModuleLoader__.load({
  id: 'bioworkbench-dsh',
  factory(require) {
    const { createElement: h, useState, useEffect, useCallback, useMemo, useRef } = require('react')
    const id = 'bioworkbench-dsh'
    const seat = 'sidebar.right.pane.tab'
    const zh = /^zh\b/i.test(navigator.language)
    const t = (cn, en) => zh ? cn : en
    const title = () => 'BioWorkbench'
    const navEvent = 'bioworkbench:navigate'

    const css = `
      .bw{--bw-brand:#1f6f54;--bw-brand-hover:#37a37e;--bw-bg:#fbfaf7;--bw-surface:#fffefa;--bw-raised:#f3f5f0;--bw-text:#24352e;--bw-muted:#66736c;--bw-line:color-mix(in srgb,currentColor 14%,transparent);--bw-tint:color-mix(in srgb,currentColor 5%,transparent);--bw-selected:color-mix(in srgb,var(--bw-brand) 10%,transparent);--bw-danger:#b54034;--bw-warning:#9a7416;--bw-info:#397892;color:var(--bw-text);background:var(--bw-bg);font:12.5px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color-scheme:light;min-height:100%;height:100%}
      @media(prefers-color-scheme:dark){.bw{--bw-brand:#55b691;--bw-brand-hover:#76c8aa;--bw-bg:#141916;--bw-surface:#1b211d;--bw-raised:#222a25;--bw-text:#e3ebe6;--bw-muted:#a0aea5;--bw-danger:#ed877b;--bw-warning:#d9b65c;--bw-info:#79b9d7;color-scheme:dark}}
      .bw *{box-sizing:border-box}.bw h1,.bw h2,.bw h3,.bw h4,.bw p,.bw ul,.bw ol{margin:0}.bw h1{font-size:22px;line-height:1.25;font-weight:650;letter-spacing:-.03em}.bw h2{font-size:15px;line-height:1.35;font-weight:650;letter-spacing:-.015em}.bw h3{font-size:13px;line-height:1.4;font-weight:650}.bw h4{font-size:12px;font-weight:650}.bw a{color:var(--bw-brand);text-underline-offset:3px}.bw button,.bw input,.bw select,.bw textarea{font:inherit;color:inherit}.bw button{cursor:pointer}.bw button:disabled{cursor:not-allowed;opacity:.48}.bw button:focus-visible,.bw input:focus-visible,.bw select:focus-visible,.bw textarea:focus-visible,.bw a:focus-visible,.bw summary:focus-visible{outline:2px solid var(--bw-brand);outline-offset:2px}.bw ::selection{background:color-mix(in srgb,var(--bw-brand) 25%,transparent)}
      .bw-shell{height:100%;min-height:520px;display:flex;overflow:hidden;container-type:inline-size;background:var(--bw-bg)}.bw-nav{width:176px;flex:0 0 auto;padding:18px 10px 12px;border-inline-end:1px solid var(--bw-line);background:var(--bw-surface);display:flex;flex-direction:column;gap:16px;z-index:4}.bw-brand{display:flex;align-items:center;gap:9px;padding:0 7px}.bw-brand-mark{width:29px;height:29px;display:grid;place-items:center;border-radius:9px;background:var(--bw-brand);color:#fff;flex:none}.bw-brand-name{font-weight:680;font-size:13px;letter-spacing:-.02em}.bw-edition{font:600 8.5px/1.4 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:var(--bw-muted)}.bw-navlist{display:grid;gap:3px}.bw-navitem{position:relative;width:100%;display:flex;align-items:center;gap:9px;padding:8px 9px;border:1px solid transparent;border-radius:8px;background:transparent;text-align:start;font-size:11.5px;color:var(--bw-muted);white-space:nowrap}.bw-navitem svg{flex:none}.bw-navitem:hover{background:var(--bw-tint);color:var(--bw-text)}.bw-navitem[aria-current=page]{background:var(--bw-selected);border-color:color-mix(in srgb,var(--bw-brand) 24%,transparent);color:var(--bw-brand);font-weight:650}.bw-navitem[aria-current=page]::before{content:"";position:absolute;inset-inline-start:-10px;width:2px;height:18px;border-radius:2px;background:var(--bw-brand)}.bw-navfoot{margin-top:auto;padding:9px 7px;border-top:1px solid var(--bw-line)}.bw-main{min-width:0;flex:1;display:flex;flex-direction:column;height:100%}.bw-topbar{min-height:55px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 20px;border-bottom:1px solid var(--bw-line);background:var(--bw-surface)}.bw-session{display:flex;align-items:center;gap:7px;min-width:0}.bw-session select{max-width:210px}.bw-session-label{font-size:10px;color:var(--bw-muted);white-space:nowrap}.bw-topactions{display:flex;align-items:center;gap:7px}.bw-content{flex:1;overflow:auto;padding:20px;container-type:inline-size;scroll-behavior:smooth}.bw-view{max-width:1380px;margin:0 auto;display:grid;gap:16px}.bw-pagehead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.bw-pagehead>div{min-width:0}.bw-kicker{font:600 9.5px/1.4 ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--bw-brand);margin-bottom:4px!important}.bw-lede{font-size:11.5px;line-height:1.6;color:var(--bw-muted);margin-top:5px!important;max-width:72ch}.bw-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bw-btn{min-height:31px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 10px;border:1px solid var(--bw-line);border-radius:8px;background:var(--bw-surface);font-size:11px;font-weight:570;line-height:1.3;white-space:nowrap}.bw-btn:hover:not(:disabled){background:var(--bw-raised);border-color:color-mix(in srgb,currentColor 25%,transparent)}.bw-primary{background:var(--bw-brand)!important;border-color:transparent!important;color:#fff!important}.bw-primary:hover:not(:disabled){background:var(--bw-brand-hover)!important}.bw-danger{color:var(--bw-danger)!important}.bw-iconbtn{width:30px;min-width:30px;padding:5px}.bw-quiet{border-color:transparent;background:transparent}.bw-input,.bw-select,.bw-textarea{width:100%;min-width:0;border:1px solid var(--bw-line);border-radius:8px;background:var(--bw-surface);padding:7px 9px;font-size:11.5px;line-height:1.45}.bw-input,.bw-select{min-height:33px}.bw-textarea{resize:vertical;min-height:80px}.bw-code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:10.5px;overflow-wrap:anywhere}.bw-muted{color:var(--bw-muted);font-size:11px}.bw-small{font-size:10.5px}.bw-card{border:1px solid var(--bw-line);border-radius:12px;background:var(--bw-surface);padding:14px;min-width:0}.bw-card-header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.bw-section{display:grid;gap:10px}.bw-section-title{display:flex;align-items:end;justify-content:space-between;gap:12px}.bw-grid{display:grid;gap:10px}.bw-metrics{grid-template-columns:repeat(4,minmax(0,1fr))}.bw-two{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-three{grid-template-columns:repeat(3,minmax(0,1fr))}.bw-four{grid-template-columns:repeat(4,minmax(0,1fr))}.bw-metric{position:relative;overflow:hidden;min-height:94px;display:flex;flex-direction:column;justify-content:space-between;gap:8px}.bw-metric strong{font-size:23px;line-height:1.05;font-weight:650;letter-spacing:-.035em;font-variant-numeric:tabular-nums}.bw-metric small{font-size:10px;color:var(--bw-muted)}.bw-metric .bw-icon{color:var(--bw-brand)}.bw-status{display:inline-flex;align-items:center;gap:5px;max-width:100%;font-size:10px;font-weight:600;color:var(--bw-muted);white-space:nowrap}.bw-dot{width:6px;height:6px;border-radius:50%;background:#8b9690;flex:none}.bw-ok .bw-dot,.bw-dot.bw-ok{background:#2f8f6f}.bw-error .bw-dot,.bw-dot.bw-error{background:var(--bw-danger)}.bw-warning .bw-dot,.bw-dot.bw-warning{background:var(--bw-warning)}.bw-badge{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:2px 6px;border:1px solid var(--bw-line);border-radius:5px;background:var(--bw-tint);font-size:9.5px;font-weight:600;line-height:1.5;color:var(--bw-muted)}.bw-badge.bw-verified,.bw-badge.bw-available{color:#247759;border-color:color-mix(in srgb,#2f8f6f 35%,transparent);background:color-mix(in srgb,#2f8f6f 8%,transparent)}.bw-badge.bw-requires-credentials,.bw-badge.bw-unavailable,.bw-badge.bw-error{color:var(--bw-danger);border-color:color-mix(in srgb,var(--bw-danger) 30%,transparent)}.bw-badge.bw-requires-dependencies{color:var(--bw-warning)}.bw-domain{display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--bw-muted)}.bw-domain i{display:block;width:6px;height:6px;border-radius:50%;background:var(--domain-color,#788d82);flex:none}.bw-chips{display:flex;gap:5px;flex-wrap:wrap}.bw-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 7px;border:1px solid var(--bw-line);border-radius:6px;background:var(--bw-surface);font-size:10px;line-height:1.4;color:var(--bw-muted)}button.bw-chip[aria-pressed=true]{color:var(--bw-brand);border-color:color-mix(in srgb,var(--bw-brand) 40%,transparent);background:var(--bw-selected)}.bw-state{display:flex;align-items:flex-start;gap:10px;padding:16px;border:1px dashed var(--bw-line);border-radius:10px;background:var(--bw-tint);font-size:11.5px;line-height:1.6;color:var(--bw-muted)}.bw-state svg{flex:none;margin-top:2px}.bw-state[role=alert]{color:var(--bw-danger);border-color:color-mix(in srgb,var(--bw-danger) 35%,transparent);background:color-mix(in srgb,var(--bw-danger) 5%,transparent)}.bw-notice{padding:9px 11px;border:1px solid color-mix(in srgb,var(--bw-brand) 30%,transparent);border-radius:8px;background:var(--bw-selected);font-size:11px}.bw-notice[role=alert]{border-color:color-mix(in srgb,var(--bw-danger) 35%,transparent);color:var(--bw-danger);background:color-mix(in srgb,var(--bw-danger) 5%,transparent)}.bw-spinner{width:15px;height:15px;border:1.5px solid var(--bw-line);border-top-color:var(--bw-brand);border-radius:50%;animation:bw-spin .8s linear infinite;flex:none}@keyframes bw-spin{to{transform:rotate(360deg)}}
      .bw-toast{position:fixed;bottom:18px;inset-inline-end:18px;z-index:9999;max-width:min(440px,92vw);border-radius:12px;box-shadow:0 10px 34px #0004;background:var(--bw-surface);border:1px solid var(--bw-line);overflow:hidden}
      .bw-toast .bw-notice,.bw-toast .bw-state{border:0;border-radius:0;background:var(--bw-surface)}
      .bw-toast .bw-toast-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-bottom:1px solid var(--bw-line);background:var(--bw-tint);font-size:10px;color:var(--bw-muted)}
      .bw-toast .bw-toast-close{border:0;background:transparent;cursor:pointer;color:inherit;font-size:13px;padding:0 2px}
      .bw-hero{padding:20px;border:1px solid color-mix(in srgb,var(--bw-brand) 22%,var(--bw-line));border-radius:14px;background:linear-gradient(115deg,color-mix(in srgb,var(--bw-brand) 8%,var(--bw-surface)),var(--bw-surface) 65%)}.bw-question{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:13px}.bw-question textarea{min-height:62px;max-height:150px}.bw-template{position:relative;display:flex;flex-direction:column;align-items:flex-start;text-align:start;gap:7px;min-height:160px;transition:border-color .15s,transform .15s}.bw-template:hover{border-color:color-mix(in srgb,var(--bw-brand) 40%,transparent);transform:translateY(-1px)}.bw-template p{font-size:10.5px;color:var(--bw-muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.bw-template .bw-actions{margin-top:auto}.bw-domain-card{text-align:start;display:grid;gap:7px;min-height:98px}.bw-domain-card strong{font-size:12px}.bw-domain-card b{font-size:19px;font-weight:620}.bw-domain-card small{color:var(--bw-muted);font-size:9.5px}.bw-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.bw-toolbar>.bw-input{flex:1;min-width:160px}.bw-toolbar>.bw-select{width:auto;min-width:120px}.bw-filterbar{display:grid;grid-template-columns:minmax(180px,2fr) repeat(3,minmax(110px,1fr));gap:7px}.bw-resource{display:grid;gap:5px;text-align:start;min-height:120px}.bw-resource p{font-size:10px;color:var(--bw-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bw-list{list-style:none;padding:0;display:grid;gap:7px}.bw-tool{padding:12px;display:grid;gap:8px}.bw-tool-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.bw-tool-title{font-size:12px;font-weight:630;line-height:1.45;overflow-wrap:anywhere}.bw-tool-id{color:var(--bw-muted);font-size:9.5px;margin-top:2px}.bw-tool-desc{font-size:10.5px;color:var(--bw-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bw-tool-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}.bw-check{display:inline-flex;align-items:center;gap:6px;font-size:10.5px}.bw-check input{accent-color:var(--bw-brand);width:14px;height:14px}.bw-pagination{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:3px}.bw-drawer-backdrop{position:fixed;inset:0;z-index:30;background:#0c17134d;display:flex;justify-content:flex-end}.bw-drawer{width:min(540px,94vw);height:100%;overflow:auto;padding:20px;background:var(--bw-bg);color:var(--bw-text);border-inline-start:1px solid var(--bw-line);box-shadow:-15px 0 45px #0c171326;container-type:inline-size}.bw-drawer-head{position:sticky;top:-20px;z-index:2;display:flex;justify-content:space-between;gap:10px;padding:15px 0;background:var(--bw-bg);border-bottom:1px solid var(--bw-line);margin-bottom:14px}.bw-schema{display:grid;gap:6px}.bw-schema-row{padding:8px 9px;border:1px solid var(--bw-line);border-radius:8px;background:var(--bw-surface)}.bw-schema-row summary{cursor:pointer;font-size:10.5px}.bw-schema-row p{margin-top:6px;color:var(--bw-muted);font-size:10px}.bw-json{font:10px/1.55 ui-monospace,SFMono-Regular,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:420px;overflow:auto;padding:10px;border-radius:8px;background:var(--bw-raised);border:1px solid var(--bw-line)}
      .bw-graph-layout{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:10px}.bw-graph-wrap{position:relative;min-height:480px;overflow:hidden;border:1px solid var(--bw-line);border-radius:12px;background:var(--bw-surface)}.bw-graph{width:100%;height:480px;display:block;touch-action:none;cursor:grab}.bw-graph:active{cursor:grabbing}.bw-graph-node{cursor:pointer}.bw-graph-node text{pointer-events:none;font:9px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;fill:var(--bw-text)}.bw-graph-controls{position:absolute;inset-inline-end:10px;top:10px;display:flex;gap:4px}.bw-graph-legend{position:absolute;left:10px;bottom:9px;display:flex;gap:10px;flex-wrap:wrap;padding:5px 7px;border-radius:6px;background:color-mix(in srgb,var(--bw-surface) 90%,transparent);font-size:9px;color:var(--bw-muted)}.bw-node-detail{display:grid;align-content:start;gap:10px}.bw-node-detail .bw-card{padding:11px}.bw-progress{height:5px;border-radius:5px;background:var(--bw-tint);overflow:hidden}.bw-progress i{display:block;height:100%;background:var(--bw-brand);border-radius:inherit}.bw-toolbox-layout{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(250px,.8fr);gap:12px}.bw-loaded-row{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--bw-line)}.bw-loaded-row:last-child{border-bottom:0}.bw-loaded-row>div{min-width:0;flex:1}.bw-pin[aria-pressed=true]{color:var(--bw-brand);background:var(--bw-selected)}
      .bw-playground{display:grid;grid-template-columns:minmax(230px,.7fr) minmax(0,1.3fr);gap:12px}.bw-picker{display:grid;gap:8px;align-content:start}.bw-picker-list{max-height:420px;overflow:auto;display:grid;gap:4px}.bw-picker-item{padding:8px;border:1px solid transparent;border-radius:7px;background:transparent;text-align:start;font-size:10.5px}.bw-picker-item:hover{background:var(--bw-tint)}.bw-picker-item[aria-pressed=true]{background:var(--bw-selected);border-color:color-mix(in srgb,var(--bw-brand) 25%,transparent)}.bw-form{display:grid;gap:11px}.bw-field{display:grid;gap:5px}.bw-field-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:620}.bw-field-desc{font-size:9.5px;line-height:1.5;color:var(--bw-muted)}.bw-required{color:var(--bw-danger)}.bw-result-tabs{display:flex;gap:3px;padding:3px;background:var(--bw-tint);border-radius:8px;flex-wrap:wrap}.bw-result-tabs button{flex:1;padding:5px 8px;border:0;border-radius:6px;background:transparent;font-size:10px}.bw-result-tabs button[aria-pressed=true]{background:var(--bw-surface);color:var(--bw-brand);font-weight:650}.bw-table-wrap{overflow:auto;border:1px solid var(--bw-line);border-radius:9px}.bw-table{width:100%;border-collapse:collapse;font-size:10.5px;font-variant-numeric:tabular-nums}.bw-table th,.bw-table td{text-align:start;vertical-align:top;padding:8px 9px;border-bottom:1px solid var(--bw-line);max-width:280px;overflow-wrap:anywhere}.bw-table th{position:sticky;top:0;background:var(--bw-raised);font-size:9.5px;color:var(--bw-muted);font-weight:650;white-space:nowrap}.bw-table tr:last-child td{border-bottom:0}.bw-tree,.bw-tree ul{list-style:none;padding-inline-start:13px}.bw-tree{padding-inline-start:0;font:10px/1.6 ui-monospace,monospace}.bw-tree li{border-inline-start:1px solid var(--bw-line);padding-inline-start:7px}.bw-tree summary{cursor:pointer;color:var(--bw-brand)}.bw-image{max-width:100%;max-height:440px;object-fit:contain;border:1px solid var(--bw-line);border-radius:8px;background:#fff}
      .bw-studio-layout{display:grid;grid-template-columns:250px minmax(0,1fr);gap:12px}.bw-task-list{display:grid;gap:5px;align-content:start}.bw-task-item{padding:10px;border:1px solid transparent;border-radius:8px;background:transparent;text-align:start;display:grid;gap:4px}.bw-task-item:hover{background:var(--bw-tint)}.bw-task-item[aria-pressed=true]{background:var(--bw-selected);border-color:color-mix(in srgb,var(--bw-brand) 25%,transparent)}.bw-task-item strong{font-size:11px}.bw-task-item small{font-size:9px;color:var(--bw-muted)}.bw-step{display:flex;align-items:flex-start;gap:7px;padding:6px 0;border-bottom:1px solid var(--bw-line);font-size:10.5px}.bw-step:last-child{border:0}.bw-step-index{width:19px;height:19px;display:grid;place-items:center;border-radius:50%;background:var(--bw-tint);font-size:9px;flex:none}.bw-timeline{position:relative;display:grid;gap:0}.bw-trace{position:relative;display:grid;grid-template-columns:22px 110px minmax(0,1fr);gap:8px;padding:7px 0}.bw-trace::before{content:"";position:absolute;left:10px;top:0;bottom:0;width:1px;background:var(--bw-line)}.bw-trace:first-child::before{top:14px}.bw-trace:last-child::before{bottom:calc(100% - 14px)}.bw-trace-dot{z-index:1;width:21px;height:21px;display:grid;place-items:center;border-radius:50%;background:var(--bw-surface);border:1px solid var(--bw-line);color:var(--bw-brand)}.bw-trace-time{font:9px/1.7 ui-monospace,monospace;color:var(--bw-muted)}.bw-trace-body{font-size:10.5px;min-width:0}.bw-evidence{display:grid;gap:8px}.bw-entity{font-family:ui-monospace,monospace;font-size:9px;color:var(--bw-info);border-color:color-mix(in srgb,var(--bw-info) 30%,transparent)}.bw-benchmark-modes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.bw-mode{display:grid;gap:7px}.bw-mode-letter{width:25px;height:25px;display:grid;place-items:center;border-radius:7px;background:var(--bw-selected);color:var(--bw-brand);font-weight:700}.bw-mode strong{font-size:17px;font-variant-numeric:tabular-nums}.bw-report{max-height:540px;overflow:auto;white-space:pre-wrap;font-size:10.5px;line-height:1.65}.bw-settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.bw-definition{display:grid;grid-template-columns:minmax(100px,.5fr) minmax(0,1fr);gap:7px 12px;font-size:10.5px}.bw-definition dt{color:var(--bw-muted)}.bw-definition dd{margin:0;overflow-wrap:anywhere}.bw-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
      @container(max-width:1050px){.bw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-four,.bw-benchmark-modes{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-three{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-graph-layout{grid-template-columns:1fr}.bw-node-detail{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-toolbox-layout{grid-template-columns:1fr}.bw-filterbar{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @container(max-width:760px){.bw-cap-filters{order:1}.bw-cap-results{order:2}.bw-cap-domains{order:3}.bw-cap-resources{order:4}.bw-topbar{flex-wrap:wrap}.bw-session{flex:1;min-width:180px}.bw-session select{min-width:90px}.bw-session-caption{display:none}.bw-nav{width:52px;padding:14px 6px 10px}.bw-brand{padding:0;justify-content:center}.bw-brand>div,.bw-navitem span,.bw-navfoot{display:none}.bw-navitem{justify-content:center;padding:9px}.bw-navitem[aria-current=page]::before{inset-inline-start:-6px}.bw-topbar{padding:8px 12px}.bw-content{padding:14px}.bw-two,.bw-three,.bw-playground,.bw-studio-layout,.bw-settings-grid{grid-template-columns:1fr}.bw-picker-list{max-height:220px}.bw-graph-wrap{min-height:400px}.bw-graph{height:400px}.bw-pagehead{flex-direction:column}.bw-pagehead>.bw-actions{align-self:stretch}.bw-question{grid-template-columns:1fr}.bw-question .bw-btn{justify-self:start}.bw-node-detail{grid-template-columns:1fr}.bw-filterbar{grid-template-columns:1fr 1fr}}
      @container(max-width:480px){.bw-session{min-width:0}.bw-session select{min-width:0}.bw-view[data-view=capabilities]>.bw-section .bw-four{grid-template-columns:repeat(2,minmax(0,1fr))}.bw-view[data-view=capabilities] .bw-domain-card{min-height:82px}.bw-topbar{gap:6px;flex-wrap:wrap}.bw-session-label,.bw-topactions .bw-session-caption{display:none}.bw-session select{max-width:145px}.bw-content{padding:11px}.bw-view{gap:12px}.bw-metrics,.bw-two,.bw-three,.bw-four,.bw-benchmark-modes,.bw-filterbar{grid-template-columns:1fr}.bw-metric{min-height:78px}.bw-card{padding:11px}.bw-hero{padding:14px}.bw-tool-head,.bw-tool-foot{align-items:flex-start;flex-direction:column}.bw-tool-foot .bw-actions{width:100%}.bw-toolbar>.bw-select{width:100%}.bw-trace{grid-template-columns:22px minmax(0,1fr)}.bw-trace-time{display:none}.bw-graph{height:350px}.bw-graph-wrap{min-height:350px}.bw-definition{grid-template-columns:1fr}.bw-table,.bw-table tbody,.bw-table tr,.bw-table td{display:block;width:100%}.bw-table thead{display:none}.bw-table tr{padding:8px;border-bottom:1px solid var(--bw-line)}.bw-table td{display:grid;grid-template-columns:minmax(80px,.45fr) 1fr;gap:7px;border:0;padding:4px 6px;max-width:none}.bw-table td::before{content:attr(data-label);color:var(--bw-muted);font-size:9px}.bw-pagination{align-items:flex-start;flex-direction:column}.bw-navitem{padding:8px}.bw-topactions{margin-inline-start:auto}}
      @media(prefers-reduced-motion:reduce){.bw *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
    `
    const style = () => h('style', null, css)

    const paths = {
      dashboard: 'M3 10.5 8 6l5 4.5M4.5 9v4.5h7V9M6.5 13.5v-3h3v3', capabilities: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11M5 3v3M10 6.5v3M7 10v3', graph: 'M3 12.5 6 4l5 3 2 5M3 12.5l8-1M6 4l7 8M5 11l6-4', toolbox: 'M3 5.5h10v7H3zM5.5 5.5v-2h5v2M3 8.5h10M7 7.5v2', playground: 'M6 2.5h4M7 2.5v4l-3.5 5c-.6.9 0 2 1.1 2h6.8c1.1 0 1.7-1.1 1.1-2L9 6.5v-4M5.5 10h5', studio: 'M3 3.5h7l3 3v6H3zM10 3.5v3h3M5.5 8h5M5.5 10.5h4', evidence: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 5v3l2 1M5 1.8 3.5 3.3M11 1.8l1.5 1.5', benchmark: 'M3 13V8M6.5 13V3M10 13V6M13 13V9M2 13.5h12', settings: 'M8 5.5A2.5 2.5 0 1 0 8 10.5 2.5 2.5 0 0 0 8 5.5ZM8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M12.2 3.8l-1.4 1.4M5.2 10.8l-1.4 1.4', search: 'M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 10l3 3', plus: 'M8 3v10M3 8h10', close: 'm4 4 8 8M12 4l-8 8', chevron: 'm6 3 5 5-5 5', back: 'm10 3-5 5 5 5', load: 'M8 2v8M5 7l3 3 3-3M3 12v2h10v-2', trash: 'M3 4.5h10M6 2.5h4M4.5 4.5l.5 9h6l.5-9M6.5 7v4M9.5 7v4', pin: 'm5 3 6 0-1 4 2 2-4 1-1 4-2-5-2-1 3-2Z', star: 'm8 2 1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.4l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z', external: 'M9 3h4v4M13 3 7.5 8.5M12 9v4H3V4h4', download: 'M8 2v8M5 7l3 3 3-3M3 12v2h10v-2', copy: 'M5 5V2.5h8V11H9.5M3 5h7v8.5H3z', refresh: 'M12.5 6A5 5 0 1 0 13 10M12.5 2.5V6H9', info: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 7v4M8 4.8v.2', error: 'M8 2.5 14 13H2ZM8 6v3M8 11.5v.2', check: 'm3 8 3 3 7-7', expand: 'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3', send: 'm2.5 2.5 11 5.5-11 5.5 2-5.5ZM4.5 8h9', filter: 'M2.5 3.5h11l-4 4.5v5l-3-1.5V8Z', more: 'M4 8h.1M8 8h.1M12 8h.1', menu: 'M3 4h10M3 8h10M3 12h10', database: 'M3 4c0-1 2.2-1.8 5-1.8S13 3 13 4s-2.2 1.8-5 1.8S3 5 3 4Zm0 0v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V4M3 8c0 1 2.2 1.8 5 1.8S13 9 13 8', clock: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 4.5V8l2.5 1.5', file: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3M6 8h4M6 10.5h4', eye: 'M1.8 8s2.2-4 6.2-4 6.2 4 6.2 4-2.2 4-6.2 4S1.8 8 1.8 8ZM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', zoom: 'M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 10l3 3M5 7h4M7 5v4'
    }
    function Icon({ name, size = 15, className = '' }) {
      return h('svg', { className: `bw-icon ${className}`, width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: paths[name] || paths.info }))
    }
    const BrandGlyph = ({ size = 16 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' }, h('path', { d: 'M5 2.5v11M11 2.5v11M3 5h10M3 11h10M5 5c4 0 2 6 6 6M11 5c-4 0-2 6-6 6', stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round' }))
    const Button = (label, onClick, opts = {}) => h('button', { type: 'button', className: 'bw-btn', onClick, ...opts }, opts.icon ? h(Icon, { name: opts.icon, size: 13 }) : null, label)
    const IconButton = (name, label, onClick, opts = {}) => h('button', { type: 'button', className: 'bw-btn bw-iconbtn', title: label, 'aria-label': label, onClick, ...opts }, h(Icon, { name, size: 13 }))
    const DomainColors = { genomics: '#4c8791', proteomics: '#4f969a', drug_target: '#ad884b', disease_phenotype: '#8b75a5', pathways_networks: '#7181ad', literature_evidence: '#748c9d', transcriptomics: '#5c9473', single_cell: '#ac7f96', metabolomics: '#b37c51', epigenomics: '#a76f7d', multi_omics: '#427f79', general_scientific: '#7e8881', unclassified: '#92978f' }
    const DomainNames = {
      genomics: ['基因组学', 'Genomics'], proteomics: ['蛋白质组学', 'Proteomics'], drug_target: ['药物与靶点', 'Drug & target'], disease_phenotype: ['疾病与表型', 'Disease & phenotype'], pathways_networks: ['通路与网络', 'Pathways & networks'], literature_evidence: ['文献与证据', 'Literature & evidence'], transcriptomics: ['转录组学', 'Transcriptomics'], single_cell: ['单细胞研究', 'Single-cell'], metabolomics: ['代谢组学', 'Metabolomics'], epigenomics: ['表观基因组学', 'Epigenomics'], multi_omics: ['多组学', 'Multi-omics'], general_scientific: ['通用科研', 'General scientific'], unclassified: ['待分类', 'Unclassified'],
    }
    const domainName = d => t(...(DomainNames[d] || [d, d]))
    const DomainBadge = ({ domain }) => h('span', { className: 'bw-domain', style: { '--domain-color': DomainColors[domain] || '#788d82' } }, h('i', null), domainName(domain))
    const AvailabilityNames = { verified: ['已验证', 'Verified'], available: ['后端可用', 'Backend available'], 'requires-credentials': ['需要密钥', 'Requires credentials'], 'requires-dependencies': ['缺少依赖', 'Requires dependencies'], unavailable: ['后端不可用', 'Unavailable'], 'catalogued-only': ['仅收录', 'Catalogued only'], unknown: ['状态未知', 'Unknown'] }
    const availabilityName = a => t(...(AvailabilityNames[a] || AvailabilityNames.unknown))
    const Badge = (label, kind = '') => h('span', { className: `bw-badge ${kind ? `bw-${kind}` : ''}` }, label)
    const StatusDot = ({ state, label }) => h('span', { className: `bw-status ${state === 'connected' ? 'bw-ok' : state === 'error' ? 'bw-error' : ''}` }, h('i', { className: `bw-dot ${state === 'connected' ? 'bw-ok' : state === 'error' ? 'bw-error' : ''}` }), label || state || t('未知', 'Unknown'))
    const fmtNumber = n => Number(n ?? 0).toLocaleString(zh ? 'zh-CN' : 'en-US')
    const versionText = value => !value ? '' : typeof value === 'string' ? value : value.version ? `${value.name ? `${value.name} ` : ''}${value.version}` : safeText(value)
    const fmtBytes = n => { const v = Number(n); if (!Number.isFinite(v)) return '—'; if (v >= 1048576) return `${(v / 1048576).toFixed(2)} MiB`; if (v >= 1024) return `${(v / 1024).toFixed(1)} KiB`; return `${fmtNumber(v)} B` }
    const fmtDate = value => { if (!value) return '—'; const d = new Date(value); return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
    const safeText = value => typeof value === 'string' ? value : JSON.stringify(value)
    const truncate = (value, length = 100) => { const s = String(value ?? ''); return s.length > length ? s.slice(0, length - 1) + '…' : s }
    const localizedName = (tool, isZh = zh) => String((isZh ? tool?.nameZh : tool?.nameEn) || tool?.name || '')
    const localizedSummary = (tool, isZh = zh) => String((isZh ? tool?.summaryZh : tool?.summaryEn) || tool?.description || '')
    const primaryToolLabel = tool => truncate(localizedName(tool), 105)

    async function request(endpoint, signal, options = {}) {
      const response = await fetch(`/api/bioworkbench/${endpoint}`, { ...options, signal, credentials: 'same-origin', headers: { 'x-bioworkbench': '1', ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers } })
      const text = await response.text()
      let data = {}
      try { data = text ? JSON.parse(text) : {} } catch { data = { message: text || `HTTP ${response.status}` } }
      if (!response.ok) throw Object.assign(new Error(data.message || `HTTP ${response.status}`), { status: response.status })
      return data
    }
    const post = (endpoint, body, method = 'POST') => request(endpoint, undefined, { method, body: JSON.stringify(body ?? {}) })
    function useData(endpoint, revision = 0) {
      const [state, setState] = useState({})
      const [attempt, setAttempt] = useState(0)
      useEffect(() => {
        if (!endpoint) { setState({}); return }
        const controller = new AbortController()
        request(endpoint, controller.signal).then(data => { if (!controller.signal.aborted) setState({ endpoint, revision, attempt, data }) }, error => { if (!controller.signal.aborted) setState({ endpoint, revision, attempt, error }) })
        return () => controller.abort()
      }, [endpoint, revision, attempt])
      const current = state.endpoint === endpoint && state.revision === revision && state.attempt === attempt ? state : { pending: Boolean(endpoint) }
      return { ...current, retry: () => setAttempt(v => v + 1) }
    }
    function usePersistentSet(key) {
      const read = storageKey => { try { return new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')) } catch { return new Set() } }
      const [value, setValue] = useState(() => read(key))
      const activeKey = useRef(key)
      useEffect(() => { setValue(read(key)) }, [key])
      useEffect(() => { if (activeKey.current !== key) { activeKey.current = key; return } try { localStorage.setItem(key, JSON.stringify([...value])) } catch { /* storage may be disabled */ } }, [key, value])
      const toggle = useCallback(item => setValue(previous => { const next = new Set(previous); if (next.has(item)) next.delete(item); else next.add(item); return next }), [])
      return [value, toggle, setValue]
    }
    function StateCard({ pending, error, empty, children, retry }) {
      if (pending) return h('div', { className: 'bw-state', role: 'status' }, h('i', { className: 'bw-spinner' }), h('span', null, t('正在读取真实数据…', 'Loading live data…')))
      if (error) return h('div', { className: 'bw-state', role: 'alert' }, h(Icon, { name: 'error' }), h('div', null, h('strong', null, t('无法完成请求', 'Request failed')), h('div', null, error.message || String(error)), retry ? h('div', { className: 'bw-actions', style: { marginTop: '7px' } }, Button(t('重试', 'Retry'), retry, { icon: 'refresh' })) : null))
      if (empty) return h('div', { className: 'bw-state', role: 'status' }, h(Icon, { name: 'info' }), h('span', null, empty))
      return children || null
    }
    const Notice = ({ notice }) => notice ? h('div', { className: 'bw-notice', role: notice.error ? 'alert' : 'status' }, notice.text || notice.message || String(notice)) : null
    const PageHead = ({ kicker, title: heading, description, children }) => h('header', { className: 'bw-pagehead' }, h('div', null, h('p', { className: 'bw-kicker' }, kicker), h('h1', null, heading), description ? h('p', { className: 'bw-lede' }, description) : null), children ? h('div', { className: 'bw-actions' }, children) : null)
    const Metric = ({ icon, value, label, note }) => h('div', { className: 'bw-card bw-metric' }, h('div', { className: 'bw-card-header' }, h('small', null, label), h(Icon, { name: icon })), h('strong', null, value), note ? h('small', null, note) : null)
    const Section = ({ title: heading, action, children, className = '' }) => h('section', { className: `bw-section ${className}` }, h('div', { className: 'bw-section-title' }, h('h2', null, heading), action || null), children)
    function downloadJson(name, value) { const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }
    async function copyText(value) { try { await navigator.clipboard.writeText(String(value)); return true } catch { return false } }

    function useSessionOperations(session, recordTrace, refresh) {
      const [operation, setOperation] = useState(null)
      const run = async (kind, names) => {
        setOperation({ pending: true, kind })
        try {
          const outcome = await post(kind, { session, tools: names })
          setOperation({ kind, outcome })
          recordTrace?.(kind, { tools: names, outcome, session })
          refresh?.()
          return outcome
        } catch (error) {
          setOperation({ kind, error })
          recordTrace?.(kind, { tools: names, session, error: error.message, failed: true })
          return null
        }
      }
      return { operation, setOperation, load: names => run('load', names), unload: names => run('unload', names) }
    }
    const OperationResult = ({ operation }) => {
      if (!operation) return null
      if (operation.pending) return h(StateCard, { pending: true })
      if (operation.error) return h(StateCard, { error: operation.error })
      const result = operation.outcome || {}
      const failed = result.failed || []
      const success = result.loaded || result.removed || []
      return h('div', { className: 'bw-notice', role: failed.length ? 'alert' : 'status' }, h('strong', null, success.length ? `${operation.kind === 'load' ? t('已加载', 'Loaded') : t('已移除', 'Removed')}: ${success.join(', ')}` : t('操作已处理，没有新增变更。', 'Operation completed with no new changes.')), result.skipped?.length ? h('div', null, `${t('已存在而跳过', 'Skipped as already loaded')}: ${result.skipped.join(', ')}`) : null, result.notFound?.length ? h('div', null, `${t('未找到', 'Not found')}: ${result.notFound.join(', ')}`) : null, failed.map((f, i) => h('div', { key: `${f.name}-${i}` }, `${f.name}: ${f.reason}`)))
    }

    const FloatingOperation = ({ operation, onClose }) => {
      const [hidden, setHidden] = useState(false)
      useEffect(() => { setHidden(false) }, [operation])
      useEffect(() => {
        // 成功/无变更 6 秒后自动收起；执行中与失败保持可见直至关闭。
        if (operation && !operation.pending && !operation.error) {
          const timer = setTimeout(() => setHidden(true), 6000)
          return () => clearTimeout(timer)
        }
      }, [operation])
      if (!operation || hidden) return null
      return h('div', { className: 'bw-toast' },
        h('div', { className: 'bw-toast-head' },
          h('span', null, operation.pending ? t('正在更新会话工具…', 'Updating session tools…') : operation.error ? t('操作失败', 'Operation failed') : t('会话工具已更新', 'Session tools updated')),
          h('button', { className: 'bw-toast-close', type: 'button', onClick: onClose, 'aria-label': t('关闭', 'Close') }, '×')),
        h(OperationResult, { operation }))
    }

    function ToolCard({ tool, onDetails, onLoad, onPlayground, favorite, onFavorite, checked, onCheck, loading }) {
      const availability = tool.availability || (tool.gated ? 'requires-credentials' : null)
      const displayName = primaryToolLabel(tool)
      const summary = localizedSummary(tool)
      const showSummary = summary && summary.trim() !== displayName.trim()
      return h('li', { className: 'bw-card bw-tool', 'data-tool': tool.name },
        h('div', { className: 'bw-tool-head' }, h('div', null, h('div', { className: 'bw-tool-title' }, displayName), h('div', { className: 'bw-tool-id', style: { display: 'flex', alignItems: 'center', gap: '3px' } }, h('span', { className: 'bw-code' }, tool.name), IconButton('copy', t('复制原始工具 ID', 'Copy original tool ID'), () => copyText(tool.name), { className: 'bw-btn bw-iconbtn bw-quiet', style: { width: '22px', minWidth: '22px', minHeight: '22px', padding: '3px' } }))), h('div', { className: 'bw-actions' }, availability ? Badge(availabilityName(availability), availability) : Badge(t('目录已收录', 'Catalogued')), onFavorite ? IconButton('star', favorite ? t('取消收藏', 'Remove favorite') : t('收藏', 'Favorite'), () => onFavorite(tool.name), { className: `bw-btn bw-iconbtn ${favorite ? 'bw-pin' : ''}`, 'aria-pressed': Boolean(favorite) }) : null)),
        h('div', { className: 'bw-chips' }, (tool.domains || []).map(d => h(DomainBadge, { domain: d, key: d })), tool.category ? Badge(tool.category) : null),
        showSummary ? h('p', { className: 'bw-tool-desc' }, summary) : null,
        tool.score != null ? h('div', { className: 'bw-muted bw-small' }, `${t('检索评分', 'Relevance score')} ${tool.score}`) : null,
        tool.reasons?.length ? h('div', { className: 'bw-chips' }, tool.reasons.map(reason => Badge(t(...(ReasonNames[reason.split(':')[0]] || [reason, reason])), ''))) : null,
        tool.risks?.length ? h('div', { className: 'bw-muted bw-small' }, `${t('注意', 'Caution')}: ${tool.risks.map(r => t(...(ReasonNames[r.split(':')[0]] || [r, r]))).join(' · ')}`) : null,
        h('div', { className: 'bw-tool-foot' }, onCheck ? h('label', { className: 'bw-check' }, h('input', { type: 'checkbox', checked: Boolean(checked), onChange: e => onCheck(tool.name, e.target.checked), 'aria-label': `${t('选择', 'Select')} ${tool.name}` }), t('加入批量操作', 'Select for bulk action')) : h('span', { className: 'bw-muted bw-small' }, tool.gated ? t('执行前需配置认证', 'Credentials required before execution') : t('参数与状态可在详情中核对', 'Inspect parameters and status in details')),
        h('div', { className: 'bw-actions' }, Button(t('详情', 'Details'), () => onDetails?.(tool), { icon: 'eye' }), onPlayground ? Button(t('实验', 'Run'), () => onPlayground(tool.name), { icon: 'playground' }) : null, onLoad ? Button(t('加入会话', 'Add'), () => onLoad([tool.name]), { className: 'bw-btn bw-primary', icon: 'load', disabled: loading }) : null)))
    }
    const ReasonNames = {
      'domain-routed': ['符合路由领域', 'Matches routed domain'], 'known-structure-db': ['已知结构数据库', 'Known-structure database'], 'not-molecular-structure': ['并非分子结构工具', 'Not a molecular-structure tool'], 'prediction-not-retrieval': ['预测而非已有结构检索', 'Prediction, not retrieval'], 'prediction-capable': ['支持结构预测', 'Supports prediction'], 'literature-source': ['文献数据源', 'Literature source'], 'pathway-source': ['通路数据源', 'Pathway source'], 'drug-target-source': ['药靶数据源', 'Drug/target source'], 'pathogen-scope-mismatch': ['物种范围可能不匹配', 'Possible species mismatch'], 'species-human': ['符合人类研究范围', 'Matches human scope'], 'entity-match': ['匹配研究实体', 'Matches research entity'], 'unavailable-backend': ['后端当前不可用', 'Unavailable in backend'], 'requires-credentials': ['需要配置密钥', 'Credentials required'], matched: ['匹配查询词', 'Matched query terms'],
    }
    function CandidateList({ result, onLoad, onDetails, onPlayground, loading }) {
      const [checked, setChecked] = useState(new Set())
      useEffect(() => { setChecked(new Set()) }, [result])
      const candidates = result?.candidates || []
      const toggle = (name, value) => setChecked(previous => { const next = new Set(previous); if (value) next.add(name); else next.delete(name); return next })
      if (!candidates.length) return h(StateCard, { empty: t('没有匹配候选。尝试缩短问题或更换同义词。', 'No matching candidates. Try a shorter question or alternative terms.') })
      return h('div', { className: 'bw-section' },
        result.intent ? h('div', { className: 'bw-card', style: { padding: '10px 12px' } }, h('div', { className: 'bw-chips' }, Badge(t('识别意图', 'Detected intent')), h('strong', null, zh ? result.intent.label?.zh : result.intent.label?.en), result.intent.species?.map(s => Badge(`${t('物种', 'Species')}: ${s}`)), result.intent.entities?.slice(0, 6).map(e => Badge(`${t('实体', 'Entity')}: ${e}`, 'verified')))) : null,
        h('div', { className: 'bw-section-title' }, h('p', { className: 'bw-muted' }, `${fmtNumber(candidates.length)} ${t('个可解释候选；评分仅用于排序。', 'explainable candidates; scores are for ranking only.')}`), Button(t('加载所选', 'Load selected'), () => onLoad([...checked]), { className: 'bw-btn bw-primary', icon: 'load', disabled: !checked.size || loading })),
        h('ul', { className: 'bw-list' }, candidates.map(tool => h(ToolCard, { key: tool.name, tool, onLoad, onDetails, onPlayground, loading, checked: checked.has(tool.name), onCheck: toggle }))))
    }
    function SchemaProperties({ schema }) {
      const parameter = schema?.parameter || schema || {}
      const properties = parameter.properties || {}
      const required = new Set(parameter.required || [])
      const entries = Object.entries(properties)
      if (!entries.length) return h(StateCard, { empty: t('此工具没有已声明的输入参数，可使用 JSON 模式核对。', 'No declared input parameters. Use JSON mode to inspect the schema.') })
      return h('div', { className: 'bw-schema' }, entries.map(([name, definition]) => h('details', { key: name, className: 'bw-schema-row' }, h('summary', null, h('strong', { className: 'bw-code' }, name), ' ', Badge(Array.isArray(definition.type) ? definition.type.join(' | ') : definition.type || 'any'), required.has(name) ? Badge(t('必填', 'Required'), 'error') : Badge(t('可选', 'Optional'))), definition.description ? h('p', null, definition.description) : null, h('pre', { className: 'bw-json' }, JSON.stringify(definition, null, 2)))))
    }
    function ToolDrawer({ tool, onClose, onLoad, onPlayground, loading, recordTrace }) {
      const provided = tool && typeof tool === 'object' ? tool : {}
      const name = typeof tool === 'string' ? tool : tool?.name
      const detail = useData(name ? `tool?name=${encodeURIComponent(name)}` : null)
      const closeRef = useRef(null)
      useEffect(() => {
        if (!name) return
        const listener = event => { if (event.key === 'Escape') onClose() }
        document.addEventListener('keydown', listener)
        closeRef.current?.focus()
        return () => document.removeEventListener('keydown', listener)
      }, [name, onClose])
      useEffect(() => { if (detail.data?.schema) recordTrace?.('schema', { tool: name, available: true }) }, [detail.data, name])
      if (!name) return null
      const data = detail.data ? { ...provided, ...detail.data } : null
      const displayName = localizedName(data || { ...provided, name })
      const summary = data ? localizedSummary(data) : ''
      const availability = data?.availability || (data?.gated ? 'requires-credentials' : data?.available === true ? 'available' : data?.available === false ? 'unavailable' : 'unknown')
      const authentication = data?.required_api_keys?.length ? data.required_api_keys.join(', ') : data?.gated ? t('需要配置认证', 'Credentials must be configured') : t('无需 API 密钥', 'No API key required')
      return h('div', { className: 'bw-drawer-backdrop', onMouseDown: event => { if (event.target === event.currentTarget) onClose() } }, h('aside', { className: 'bw-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${t('工具详情', 'Tool details')}: ${displayName}` },
        h('div', { className: 'bw-drawer-head' }, h('div', null, h('p', { className: 'bw-kicker' }, t('能力详情', 'Capability detail')), h('h2', null, displayName), h('p', { className: 'bw-code bw-muted' }, name)), IconButton('close', t('关闭详情', 'Close details'), onClose, { ref: closeRef })),
        h(StateCard, { pending: detail.pending || !data && !detail.error, error: detail.error, retry: detail.retry }, data ? h('div', { className: 'bw-section' },
          summary && summary.trim() !== displayName.trim() && summary.trim() !== String(data.description || '').trim() ? h('p', { className: 'bw-muted' }, summary) : null,
          h('div', null, h('p', { className: 'bw-kicker' }, t('原始英文描述', 'Original description')), h('p', null, data.description || '—')),
          h('div', { className: 'bw-chips' }, (data.domains || []).map(d => h(DomainBadge, { domain: d, key: d })), data.gated ? Badge(availabilityName('requires-credentials'), 'requires-credentials') : null),
          h('dl', { className: 'bw-definition' },
            h('dt', null, t('数据资源', 'Resource')), h('dd', { className: 'bw-code' }, data.category || '—'),
            h('dt', null, t('来源', 'Source')), h('dd', { className: 'bw-code' }, data.source || data.category || '—'),
            h('dt', null, t('来源文件', 'Source file')), h('dd', { className: 'bw-code' }, data.source_file || '—'),
            h('dt', null, t('子领域', 'Subdomain')), h('dd', null, data.subdomain || '—'),
            h('dt', null, t('原始工具 ID', 'Original tool ID')), h('dd', { className: 'bw-code' }, data.name),
            h('dt', null, t('可用性', 'Availability')), h('dd', null, availabilityName(availability)),
            h('dt', null, t('认证要求', 'Authentication')), h('dd', { className: 'bw-code' }, authentication)),
          data.required_api_keys?.length ? h('div', { className: 'bw-notice', role: 'alert' }, `${t('所需密钥由后端环境配置，不要粘贴到对话中', 'Configure required keys in the backend environment; never paste them into chat')}: ${data.required_api_keys.join(', ')}`) : null,
          h('div', { className: 'bw-actions' }, Button(t('加入当前会话', 'Add to current session'), () => onLoad([name]), { className: 'bw-btn bw-primary', icon: 'load', disabled: loading }), Button(t('在实验台打开', 'Open in Playground'), () => { onPlayground(name); onClose() }, { icon: 'playground' })),
          h(Section, { title: t('参数 Schema', 'Parameter schema') }, h(SchemaProperties, { schema: data.schema })),
          data.schema?.return_schema ? h('details', { className: 'bw-card' }, h('summary', null, t('返回 Schema', 'Return schema')), h('pre', { className: 'bw-json' }, JSON.stringify(data.schema.return_schema, null, 2))) : null) : null)))
    }

    function Dashboard({ session, navigate, discovery, setDiscovery, onLoad, operation, refresh, recordTrace }) {
      const overview = useData('overview', refresh)
      const templates = useData('templates', refresh)
      const tasks = useData('tasks', refresh)
      const loaded = useData(`loaded?session=${encodeURIComponent(session)}`, refresh)
      const activity = useData('activity?limit=20', refresh)
      const [question, setQuestion] = useState('')
      const [searchState, setSearchState] = useState(null)
      const submit = async event => {
        event?.preventDefault()
        if (!question.trim()) return
        setSearchState({ pending: true })
        recordTrace?.('route', { task: question, session })
        try {
          const result = await request(`search2?task=${encodeURIComponent(question)}&limit=10`)
          setDiscovery({ question, result })
          setSearchState({ result })
          recordTrace?.('discover', { task: question, session, count: result.candidates?.length, intent: result.intent })
        } catch (error) { setSearchState({ error }) }
      }
      const catalog = overview.data?.catalog
      const errors = (activity.data?.entries || []).filter(e => e.status !== 'ok').slice(0, 3)
      const recentTasks = [...(tasks.data?.tasks || [])].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 4)
      const cards = (overview.data?.catalog?.domains || []).slice(0, 8)
      return h('div', { className: 'bw-view', 'data-view': 'dashboard' },
        h(PageHead, { kicker: 'Research workspace / 01', title: t('从研究问题开始', 'Start with a research question'), description: t('发现、验证并组织生物医学工具。目录收录、后端可用和真实执行验证始终分开呈现。', 'Discover, verify, and organize biomedical tools. Catalogued, backend-available, and execution-verified are always distinct.') }, Button(t('打开完整能力目录', 'Browse all capabilities'), () => navigate('capabilities'), { icon: 'capabilities' })),
        h('section', { className: 'bw-hero' }, h('p', { className: 'bw-kicker' }, t('研究入口', 'Research entry')), h('h2', null, t('今天想回答什么生物医学问题？', 'What biomedical question are you investigating?')), h('form', { className: 'bw-question', onSubmit: submit }, h('textarea', { className: 'bw-textarea', value: question, onChange: e => setQuestion(e.target.value), placeholder: t('例如：查找人类 TP53 的已知蛋白结构与相关文献', 'e.g. Find known protein structures and literature for human TP53'), 'aria-label': t('研究问题', 'Research question'), required: true }), h('button', { className: 'bw-btn bw-primary', type: 'submit', disabled: searchState?.pending || !question.trim() }, h(Icon, { name: 'search' }), t('发现研究工具', 'Discover tools'))), h('p', { className: 'bw-muted', style: { marginTop: '8px' } }, t('提交只执行本地目录检索；只有明确的“加入会话”或“执行”操作才会修改 Agent 或调用外部工具。', 'Submit searches the local catalog only. Agent changes and external calls require explicit actions.'))),
        h(StateCard, { pending: searchState?.pending, error: searchState?.error }),
        (searchState?.result || discovery?.result) ? h(Section, { title: t('研究发现结果', 'Discovery results'), action: Button(t('在工具箱中管理', 'Manage in Toolbox'), () => navigate('toolbox'), { icon: 'toolbox' }) }, h(CandidateList, { result: searchState?.result || discovery.result, onLoad, onDetails: tool => navigate('capabilities', { tool: tool.name }), onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending })) : null,
        h(StateCard, { pending: overview.pending, error: overview.error, retry: overview.retry }, catalog ? h('div', { className: 'bw-grid bw-metrics' },
          h(Metric, { icon: 'database', value: fmtNumber(catalog.total), label: t('已收录工具', 'Catalogued tools'), note: t('不等于全部已验证', 'Not all execution-verified') }),
          h(Metric, { icon: 'check', value: fmtNumber(catalog.available), label: t('目录对齐可用', 'Catalog-aligned available'), note: t('当前目录可用性字段', 'Catalog availability field') }),
          h(Metric, { icon: 'toolbox', value: fmtNumber(loaded.data?.tools?.length), label: t('当前会话已加载', 'Loaded in this session'), note: session }),
          h(Metric, { icon: 'clock', value: fmtNumber(overview.data.activityCount), label: t('本次活动记录', 'Activity this runtime'), note: versionText(overview.data.backend?.serverVersion) || t('后端版本未知', 'Backend version unknown') })) : null),
        overview.data?.backend?.lastError ? h('div', { className: 'bw-notice', role: 'alert' }, `${t('后端异常', 'Backend issue')}: ${overview.data.backend.lastError}`) : null,
        errors.length ? h(Section, { title: t('需要注意的执行异常', 'Execution issues needing attention') }, h('div', { className: 'bw-grid bw-three' }, errors.map(e => h('button', { key: e.id || e.time + e.originalName, className: 'bw-card', style: { textAlign: 'start' }, onClick: () => navigate('evidence') }, h('strong', { className: 'bw-code' }, e.originalName), h('p', { className: 'bw-muted' }, truncate(e.error || e.resultPreview, 150)), h('small', { className: 'bw-muted' }, fmtDate(e.time)))))) : null,
        h(Section, { title: t('研究任务模板', 'Research task templates'), action: Button(t('全部模板', 'All templates'), () => navigate('studio'), { icon: 'studio' }) }, h(StateCard, { pending: templates.pending, error: templates.error }, h('div', { className: 'bw-grid bw-four' }, (templates.data?.templates || []).slice(0, 4).map(template => h('button', { key: template.id, className: 'bw-card bw-template', onClick: () => navigate('studio', { template: template.id }) }, h(Icon, { name: 'studio', className: 'bw-icon' }), h('h3', null, zh ? template.title_zh : template.title), h('p', null, zh ? template.description_zh : template.description), h('span', { className: 'bw-muted bw-small' }, `${template.steps?.length || 0} ${t('个研究步骤', 'research steps')}`)))))),
        h('div', { className: 'bw-grid bw-two' },
          h(Section, { title: t('领域能力概览', 'Capability domains'), action: Button(t('查看图谱', 'Open graph'), () => navigate('graph'), { icon: 'graph' }) }, h('div', { className: 'bw-grid bw-two' }, cards.map(d => h('button', { key: d.id, className: 'bw-card bw-domain-card', onClick: () => navigate('capabilities', { domain: d.id }) }, h(DomainBadge, { domain: d.id }), h('b', null, fmtNumber(d.count)), h('small', null, t('目录条目', 'Catalog entries')))))),
          h(Section, { title: t('近期研究', 'Recent research'), action: Button(t('研究工作室', 'Research Studio'), () => navigate('studio'), { icon: 'studio' }) }, h(StateCard, { pending: tasks.pending, error: tasks.error, empty: !tasks.pending && !recentTasks.length && t('还没有研究任务。从模板创建，或先发现一个研究问题。', 'No research tasks yet. Start from a template or a research question.') }, h('div', { className: 'bw-task-list' }, recentTasks.map(task => h('button', { key: task.id, className: 'bw-task-item bw-card', onClick: () => navigate('studio', { task: task.id }) }, h('strong', null, task.title), h('small', null, `${fmtDate(task.updatedAt)} · ${task.status}`), h('span', { className: 'bw-muted bw-small' }, truncate(task.question, 100)))))))))
    }

    function Capabilities({ session, navigate, initial, onLoad, operation, refresh, recordTrace }) {
      const domains = useData('domains', refresh)
      const resources = useData('resources', refresh)
      const [query, setQuery] = useState(initial?.query || '')
      const [searchTerm, setSearchTerm] = useState(initial?.query || '')
      const [domain, setDomain] = useState(initial?.domain || '')
      const [gated, setGated] = useState('')
      const [availability, setAvailability] = useState('')
      const [sort, setSort] = useState('relevance')
      const [favoritesOnly, setFavoritesOnly] = useState(false)
      const [favorites, toggleFavorite] = usePersistentSet('bioworkbench:favorites')
      const [page, setPage] = useState(0)
      const [drawer, setDrawer] = useState(initial?.tool || null)
      const [showResources, setShowResources] = useState(false)
      useEffect(() => {
        if (initial?.tool) setDrawer(initial.tool)
        if (initial?.domain) setDomain(initial.domain)
        if (initial?.query !== undefined) { setQuery(initial.query); setSearchTerm(initial.query) }
      }, [initial])
      useEffect(() => { setPage(0) }, [searchTerm, domain, gated, availability, favoritesOnly, sort])
      const endpoint = searchTerm ? `search2?task=${encodeURIComponent(searchTerm)}&limit=100${domain ? `&domain=${encodeURIComponent(domain)}` : ''}` : `tools?limit=20&offset=${page * 20}${domain ? `&domain=${encodeURIComponent(domain)}` : ''}${gated === 'exclude' ? '&gated=exclude' : ''}`
      const tools = useData(endpoint, refresh)
      const rawTools = searchTerm ? tools.data?.candidates || [] : tools.data?.tools || []
      const filtered = rawTools.filter(tool => { const effectiveAvailability = tool.availability || (tool.gated ? 'requires-credentials' : null); return (!gated || gated === 'exclude' || tool.gated) && (!availability || effectiveAvailability === availability) && (!favoritesOnly || favorites.has(tool.name)) })
      const sorted = [...filtered].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'domain' ? String(a.domains?.[0]).localeCompare(String(b.domains?.[0])) || a.name.localeCompare(b.name) : Number(b.score || 0) - Number(a.score || 0) || a.name.localeCompare(b.name))
      const visible = searchTerm ? sorted.slice(page * 20, page * 20 + 20) : sorted
      const total = searchTerm ? sorted.length : tools.data?.total || 0
      const submit = event => { event.preventDefault(); setSearchTerm(query.trim()); recordTrace?.('discover', { task: query.trim(), session, source: 'capabilities' }) }
      const resourceItems = resources.data?.resources || []
      return h('div', { className: 'bw-view', 'data-view': 'capabilities' },
        h(PageHead, { kicker: 'Capability ecology / 02', title: t('科研能力生态', 'Capability ecosystem'), description: t('按科研领域、数据资源、认证与后端状态筛选。工具原始 ID 保留用于精确复现。', 'Filter by research domain, data resource, credentials, and backend state. Original IDs remain available for reproducibility.') }, Button(t('能力图谱', 'Capability graph'), () => navigate('graph', { domain }), { icon: 'graph' })),
        h(Section, { title: t('科研领域', 'Research domains'), className: 'bw-cap-domains' }, h(StateCard, { pending: domains.pending, error: domains.error }, h('div', { className: 'bw-grid bw-four' }, (domains.data?.domains || []).map(d => h('button', { key: d.id, className: 'bw-card bw-domain-card', 'aria-pressed': domain === d.id, onClick: () => setDomain(domain === d.id ? '' : d.id) }, h(DomainBadge, { domain: d.id }), h('b', null, fmtNumber(d.count)), h('small', null, t('点击筛选此领域', 'Filter this domain'))))))),
        h(Section, { title: t('数据资源', 'Data resources'), className: 'bw-cap-resources', action: Button(showResources ? t('收起', 'Show less') : t('展开全部', 'Show all'), () => setShowResources(!showResources), { icon: 'database' }) }, h(StateCard, { pending: resources.pending, error: resources.error }, h('div', { className: 'bw-grid bw-four' }, resourceItems.slice(0, showResources ? resourceItems.length : 8).map(resource => h('a', { key: resource.id, className: 'bw-card bw-resource', href: resource.officialUrl, target: '_blank', rel: 'noreferrer', style: { color: 'inherit', textDecoration: 'none' } }, h('div', { className: 'bw-card-header' }, h('h3', null, zh ? resource.name_zh || resource.name : resource.name), h(Icon, { name: 'external', size: 12 })), h('p', null, zh ? resource.description_zh || resource.description : resource.description), h('div', { className: 'bw-chips' }, Badge(`${fmtNumber(resource.availableCount)}/${fmtNumber(resource.toolCount)} ${t('可用/收录', 'available/catalogued')}`, resource.availableCount === resource.toolCount ? 'available' : ''), resource.requiresCredentials ? Badge(t('需认证', 'Credentials'), 'requires-credentials') : null)))))),
        h('section', { className: 'bw-card bw-cap-filters' }, h('form', { className: 'bw-filterbar', onSubmit: submit }, h('div', { style: { display: 'flex', gap: '6px' } }, h('input', { className: 'bw-input', value: query, onChange: e => setQuery(e.target.value), placeholder: t('搜索疾病、基因、资源或中文研究任务', 'Search diseases, genes, resources, or research tasks'), 'aria-label': t('搜索能力', 'Search capabilities') }), h('button', { className: 'bw-btn bw-primary', type: 'submit' }, h(Icon, { name: 'search' }), t('检索', 'Search'))),
          h('select', { className: 'bw-select', value: domain, onChange: e => setDomain(e.target.value), 'aria-label': t('领域筛选', 'Domain filter') }, h('option', { value: '' }, t('全部领域', 'All domains')), (domains.data?.domains || []).map(d => h('option', { key: d.id, value: d.id }, domainName(d.id)))),
          h('select', { className: 'bw-select', value: gated, onChange: e => setGated(e.target.value), 'aria-label': t('认证筛选', 'Credential filter') }, h('option', { value: '' }, t('全部认证状态', 'All credential states')), h('option', { value: 'exclude' }, t('无需密钥', 'No API key')), h('option', { value: 'only' }, t('仅需要密钥', 'Requires API key'))),
          h('select', { className: 'bw-select', value: availability, onChange: e => setAvailability(e.target.value), 'aria-label': t('可用性筛选', 'Availability filter'), title: searchTerm ? t('筛选检索结果可用性', 'Filter availability in ranked results') : t('输入检索词后可筛选真实后端状态', 'Run a search to filter real backend status') }, h('option', { value: '' }, t('全部可用性', 'All availability')), Object.entries(AvailabilityNames).map(([key, value]) => h('option', { key, value, disabled: !searchTerm && key !== 'requires-credentials' }, t(...value))))),
          h('div', { className: 'bw-toolbar', style: { marginTop: '9px' } }, h('select', { className: 'bw-select', value: sort, onChange: e => setSort(e.target.value), 'aria-label': t('排序', 'Sort') }, h('option', { value: 'relevance' }, t('相关度优先', 'Relevance')), h('option', { value: 'name' }, t('工具 ID', 'Tool ID')), h('option', { value: 'domain' }, t('科研领域', 'Domain'))), Button(t('仅看收藏', 'Favorites only'), () => setFavoritesOnly(!favoritesOnly), { icon: 'star', 'aria-pressed': favoritesOnly }), searchTerm ? Button(t('清除检索', 'Clear search'), () => { setQuery(''); setSearchTerm(''); setAvailability('') }, { icon: 'close' }) : null, h('span', { className: 'bw-muted', style: { marginInlineStart: 'auto' } }, searchTerm ? t('可用性来自本次 search2 真实检索结果', 'Availability comes from this live search2 result') : t('目录浏览 · 每页 20 项', 'Catalog browsing · 20 per page')))),
        h('section', { className: 'bw-section bw-cap-results' }, h(StateCard, { pending: tools.pending, error: tools.error, retry: tools.retry, empty: !tools.pending && !tools.error && !visible.length && t('没有匹配工具。调整筛选、取消收藏限制或尝试英文同义词。', 'No matching tools. Adjust filters, disable favorites-only, or try English synonyms.') }, visible.length ? h('ul', { className: 'bw-list' }, visible.map(tool => h(ToolCard, { key: tool.name, tool, onDetails: item => setDrawer(item), onLoad, onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending, favorite: favorites.has(tool.name), onFavorite: toggleFavorite }))) : null),
        h(OperationResult, { operation }),
        !tools.pending && !tools.error ? h('div', { className: 'bw-pagination' }, h('span', { className: 'bw-muted' }, `${fmtNumber(total)} ${t('项结果', 'results')} · ${t('第', 'Page')} ${total ? page + 1 : 0} / ${Math.max(1, Math.ceil(total / 20))}`), h('div', { className: 'bw-actions' }, Button(t('上一页', 'Previous'), () => setPage(Math.max(0, page - 1)), { disabled: page === 0 }), Button(t('下一页', 'Next'), () => setPage(page + 1), { disabled: page * 20 + 20 >= total }))) : null),
        drawer ? h(ToolDrawer, { tool: drawer, onClose: () => setDrawer(null), onLoad, onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending, recordTrace }) : null)
    }

    function CapabilityGraph({ navigate, initial, onLoad, operation, refresh, recordTrace }) {
      const domains = useData('domains', refresh)
      const [domain, setDomain] = useState(initial?.domain || '')
      const [expandTool, setExpandTool] = useState(initial?.tool || '')
      const [selected, setSelected] = useState(null)
      const [hovered, setHovered] = useState(null)
      const [query, setQuery] = useState('')
      const [resourceLimit, setResourceLimit] = useState(24)
      const [scale, setScale] = useState(1)
      const [pan, setPan] = useState({ x: 0, y: 0 })
      const [drawer, setDrawer] = useState(null)
      const drag = useRef(null)
      const endpoint = `graph?${domain ? `domain=${encodeURIComponent(domain)}` : expandTool ? `expand=${encodeURIComponent(expandTool)}` : ''}`
      const graph = useData(endpoint, refresh)
      const rawNodes = graph.data?.nodes || []
      const rawEdges = graph.data?.edges || []
      const { nodes, edges } = useMemo(() => {
        const resources = rawNodes.filter(node => node.type === 'resource').sort((a, b) => Number(b.count || 0) - Number(a.count || 0))
        const visibleResources = resources.slice(0, domain ? resourceLimit * 2 : resourceLimit)
        const hidden = resources.slice(visibleResources.length)
        const nextNodes = [...rawNodes.filter(node => node.type !== 'resource'), ...visibleResources]
        const visibleIds = new Set(nextNodes.map(node => node.id))
        const aggregateId = 'resource:__aggregate__'
        if (hidden.length) nextNodes.push({ id: aggregateId, type: 'resource', label: t('更多数据资源', 'More data resources'), count: hidden.reduce((sum, node) => sum + Number(node.count || 0), 0), aggregate: true, hiddenCount: hidden.length })
        const nextEdges = []
        const seen = new Set()
        const addEdge = (from, to, kind) => { const key = `${from}>${to}`; if (from === to || seen.has(key)) return; seen.add(key); nextEdges.push({ from, to, kind }) }
        rawEdges.forEach(edge => {
          const from = visibleIds.has(edge.from) ? edge.from : edge.from.startsWith('resource:') && hidden.some(node => node.id === edge.from) ? aggregateId : null
          const to = visibleIds.has(edge.to) ? edge.to : edge.to.startsWith('resource:') && hidden.some(node => node.id === edge.to) ? aggregateId : null
          if (from && to) addEdge(from, to, edge.kind)
        })
        return { nodes: nextNodes, edges: nextEdges }
      }, [rawNodes, rawEdges, resourceLimit, domain])
      const positioned = useMemo(() => {
        const groups = { domain: [], resource: [], template: [], tool: [] }
        nodes.forEach(node => (groups[node.type] || groups.tool).push(node))
        const result = {}
        const radii = { domain: domain ? 0 : 115, resource: domain ? 155 : 225, template: 165, tool: 240 }
        Object.entries(groups).forEach(([type, items]) => items.forEach((node, index) => {
          if (type === 'domain' && domain) { result[node.id] = { ...node, x: 450, y: 270 }; return }
          const angle = -Math.PI / 2 + (index / Math.max(1, items.length)) * Math.PI * 2 + (type === 'template' ? .18 : type === 'tool' ? .08 : 0)
          const radius = radii[type]
          result[node.id] = { ...node, x: 450 + Math.cos(angle) * radius, y: 270 + Math.sin(angle) * radius * (type === 'resource' ? .94 : .82) }
        }))
        return result
      }, [nodes, domain])
      const active = selected || hovered
      const neighbors = useMemo(() => { const set = new Set(active ? [active] : []); if (active) edges.forEach(edge => { if (edge.from === active) set.add(edge.to); if (edge.to === active) set.add(edge.from) }); return set }, [active, edges])
      const selectedNode = positioned[selected]
      const visibleTools = nodes.filter(n => n.type === 'tool')
      const locate = event => {
        event?.preventDefault()
        const needle = query.trim().toLowerCase()
        if (!needle) return
        const match = rawNodes.find(n => `${n.label || ''} ${n.id} ${n.nameZh || ''} ${n.nameEn || ''}`.toLowerCase().includes(needle))
        if (match) { if (!positioned[match.id] && match.type === 'resource') setResourceLimit(rawNodes.filter(node => node.type === 'resource').length); setSelected(match.id); setScale(1.35); const point = positioned[match.id]; if (point) setPan({ x: (450 - point.x) * .35, y: (270 - point.y) * .35 }) }
      }
      const fullNodeLabel = node => {
        if (node.type === 'domain') return domainName(node.id.slice(7))
        if (node.type === 'tool') return localizedName({ ...node, name: node.name || node.id.slice(5) })
        const localized = zh ? node.nameZh || node.name_zh || node.title_zh : node.nameEn || node.title_en
        return String(localized || node.label || node.name || node.id)
      }
      const nodeLabel = node => truncate(fullNodeLabel(node), domain ? 32 : 22)
      const showLabel = node => node.type === 'domain' || node.id === active || (scale > 1.2 && ['resource', 'tool', 'template'].includes(node.type))
      return h('div', { className: 'bw-view', 'data-view': 'graph' },
        h(PageHead, { kicker: 'Capability topology / 03', title: t('能力关系图谱', 'Capability graph'), description: t('展示领域、数据资源、工具和任务模板的真实目录关系；这不是分子互作网络。默认聚合，按需展开。', 'Real catalog relations among domains, resources, tools, and task templates. This is not a molecular-interaction network. Aggregate first, expand on demand.') }, Button(t('重置视图', 'Reset view'), () => { setDomain(''); setExpandTool(''); setSelected(null); setResourceLimit(24); setScale(1); setPan({ x: 0, y: 0 }) }, { icon: 'refresh' })),
        h('div', { className: 'bw-card' }, h('form', { className: 'bw-toolbar', onSubmit: locate }, h('input', { className: 'bw-input', value: query, onChange: e => setQuery(e.target.value), placeholder: t('搜索并定位节点', 'Search and locate a node'), 'aria-label': t('图谱节点搜索', 'Graph node search') }), h('button', { className: 'bw-btn bw-primary', type: 'submit', disabled: !query.trim() }, h(Icon, { name: 'search' }), t('定位', 'Locate')), h('select', { className: 'bw-select', value: domain, onChange: e => { setDomain(e.target.value); setExpandTool(''); setSelected(null) }, 'aria-label': t('图谱领域筛选', 'Graph domain filter') }, h('option', { value: '' }, t('聚合全部领域', 'Aggregate all domains')), (domains.data?.domains || []).map(d => h('option', { key: d.id, value: d.id }, domainName(d.id)))))),
        h('div', { className: 'bw-graph-layout' }, h('div', { className: 'bw-graph-wrap' },
          h(StateCard, { pending: graph.pending, error: graph.error, retry: graph.retry, empty: !graph.pending && !nodes.length && t('当前筛选没有图谱节点。', 'No graph nodes for this filter.') }),
          !graph.pending && nodes.length ? h('svg', { className: 'bw-graph', viewBox: '0 0 900 540', role: 'img', 'aria-label': t('科研能力拓扑，可缩放和平移', 'Interactive capability topology with zoom and pan'), onWheel: event => { setScale(value => Math.min(2.5, Math.max(.55, value + (event.deltaY < 0 ? .12 : -.12)))) }, onPointerDown: event => { if (event.target !== event.currentTarget) return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, pan } }, onPointerMove: event => { if (!drag.current) return; setPan({ x: drag.current.pan.x + event.clientX - drag.current.x, y: drag.current.pan.y + event.clientY - drag.current.y }) }, onPointerUp: () => { drag.current = null }, onPointerCancel: () => { drag.current = null } },
            h('g', { transform: `translate(${pan.x} ${pan.y}) translate(450 270) scale(${scale}) translate(-450 -270)` },
              edges.map((edge, index) => { const a = positioned[edge.from], b = positioned[edge.to]; if (!a || !b) return null; const emphasized = active && (edge.from === active || edge.to === active); return h('line', { key: `${edge.from}-${edge.to}-${index}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: emphasized ? 'var(--bw-brand)' : 'currentColor', strokeOpacity: active ? emphasized ? .65 : .035 : .1, strokeWidth: emphasized ? 1.4 : .65 }) }),
              Object.values(positioned).map(node => { const isActive = node.id === active; const dim = active && !neighbors.has(node.id); const color = node.type === 'domain' ? DomainColors[node.id.slice(7)] || '#1f6f54' : node.type === 'resource' ? '#668b9a' : node.type === 'template' ? '#94799c' : node.gated ? '#ad884b' : '#4c8b72'; return h('g', { key: node.id, className: 'bw-graph-node', transform: `translate(${node.x} ${node.y})`, opacity: dim ? .18 : 1, role: 'button', tabIndex: 0, 'aria-label': `${node.type}: ${fullNodeLabel(node)}`, onClick: () => setSelected(node.id), onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(node.id) } }, onMouseEnter: () => setHovered(node.id), onMouseLeave: () => setHovered(null) },
                node.type === 'resource' ? h('rect', { x: -10, y: -10, width: 20, height: 20, rx: 3, fill: isActive ? color : 'var(--bw-surface)', stroke: color, strokeWidth: isActive ? 2.5 : 1.4 }) : node.type === 'template' ? h('path', { d: 'M0-11 11 0 0 11-11 0Z', fill: isActive ? color : 'var(--bw-surface)', stroke: color, strokeWidth: isActive ? 2.5 : 1.4 }) : h('circle', { r: node.type === 'domain' ? 24 : node.type === 'tool' ? 8 : 9, fill: isActive ? color : 'var(--bw-surface)', stroke: color, strokeWidth: isActive ? 2.5 : 1.4 }),
                showLabel(node) ? h('text', { x: node.type === 'domain' ? 31 : node.type === 'resource' ? 15 : node.type === 'template' ? 16 : 13, y: 3, style: { fontWeight: isActive ? 650 : 500 } }, nodeLabel(node)) : null,
                h('title', null, `${node.type}: ${fullNodeLabel(node)}${node.count != null ? ` · ${node.count}` : ''}`)) }))) : null,
          h('div', { className: 'bw-graph-controls' }, IconButton('zoom', t('放大', 'Zoom in'), () => setScale(v => Math.min(2.5, v + .2))), Button('−', () => setScale(v => Math.max(.55, v - .2)), { className: 'bw-btn bw-iconbtn', 'aria-label': t('缩小', 'Zoom out') }), IconButton('expand', t('适应画布', 'Fit graph'), () => { setScale(1); setPan({ x: 0, y: 0 }) })),
          h('div', { className: 'bw-graph-legend' }, h('span', null, t('领域 · 圆形', 'Domains · circles')), h('span', null, t('资源 · 方形', 'Resources · squares')), h('span', null, t('模板 · 菱形', 'Templates · diamonds')), h('span', null, t('工具 · 小圆点', 'Tools · small circles')), h('span', null, `${nodes.length} ${t('节点', 'nodes')} / ${edges.length} ${t('边', 'edges')}`))),
          h('aside', { className: 'bw-node-detail' }, h('div', { className: 'bw-card' }, h('p', { className: 'bw-kicker' }, t('节点详情', 'Node detail')), selectedNode ? h('div', { className: 'bw-section' }, h('div', null, h('h3', null, fullNodeLabel(selectedNode)), h('p', { className: 'bw-code bw-muted' }, selectedNode.id)), h('div', { className: 'bw-chips' }, Badge(selectedNode.type), selectedNode.count != null ? Badge(`${selectedNode.count} ${t('关联条目', 'related entries')}`) : null, selectedNode.gated ? Badge(t('需密钥', 'Requires key'), 'requires-credentials') : null),
            selectedNode.type === 'domain' ? h('div', { className: 'bw-actions' }, Button(t('展开此领域工具', 'Expand domain tools'), () => { setDomain(selectedNode.id.slice(7)); setExpandTool('') }, { className: 'bw-btn bw-primary', icon: 'expand' }), Button(t('在目录中定位', 'Locate in catalog'), () => navigate('capabilities', { domain: selectedNode.id.slice(7) }), { icon: 'capabilities' })) : null,
            selectedNode.type === 'tool' ? h('div', { className: 'bw-actions' }, Button(t('加入会话', 'Add to session'), () => onLoad([selectedNode.id.slice(5)]), { className: 'bw-btn bw-primary', icon: 'load', disabled: operation?.pending }), Button(t('查看 Schema', 'Inspect schema'), () => setDrawer({ ...selectedNode, name: selectedNode.id.slice(5) }), { icon: 'eye' }), Button(t('在目录中定位', 'Locate in catalog'), () => navigate('capabilities', { tool: selectedNode.id.slice(5) }), { icon: 'capabilities' })) : null,
            selectedNode.type === 'template' ? Button(t('在工作室创建任务', 'Create task in Studio'), () => navigate('studio', { template: selectedNode.id.slice(9) }), { icon: 'studio' }) : null,
            selectedNode.aggregate ? Button(`${t('展开更多资源', 'Expand more resources')} (${selectedNode.hiddenCount})`, () => setResourceLimit(value => value + 48), { icon: 'expand' }) : selectedNode.type === 'resource' ? Button(t('浏览相关能力', 'Browse related capabilities'), () => navigate('capabilities', { domain: domain || undefined, query: selectedNode.label }), { icon: 'capabilities' }) : null) : h('p', { className: 'bw-muted' }, t('选择节点查看关系与可用操作；悬停高亮相邻节点。', 'Select a node for relations and actions; hover to highlight neighbors.'))),
          h('div', { className: 'bw-card' }, h('h3', null, t('按需加载', 'On-demand loading')), h('p', { className: 'bw-muted' }, domain ? t('领域展开最多读取后端返回的 40 个工具节点，不会绘制整个目录。', 'Domain expansion reads at most 40 tool nodes returned by the backend, never the full catalog.') : t('选择领域后展开工具。当前仅显示聚合领域、资源与模板。', 'Choose a domain to expand tools. Only aggregate domains, resources, and templates are currently shown.')), visibleTools.length ? Button(`${t('添加图中相关工具', 'Add visible related tools')} (${visibleTools.length})`, () => onLoad(visibleTools.map(n => n.id.slice(5))), { icon: 'load', disabled: operation?.pending, style: { marginTop: '9px', whiteSpace: 'normal' } }) : null))),
        h(OperationResult, { operation }),
        drawer ? h(ToolDrawer, { tool: drawer, onClose: () => setDrawer(null), onLoad, onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending, recordTrace }) : null)
    }

    function Toolbox({ session, navigate, discovery, setDiscovery, onLoad, onUnload, operation, refresh, recordTrace }) {
      const loaded = useData(`loaded?session=${encodeURIComponent(session)}`, refresh)
      const settings = useData('settings', refresh)
      const activity = useData('activity?limit=100', refresh)
      const agents = useData('agents', refresh)
      const [question, setQuestion] = useState(discovery?.question || '')
      const [localResult, setLocalResult] = useState(null)
      const [searchState, setSearchState] = useState(null)
      const [drawer, setDrawer] = useState(null)
      const [confirmClear, setConfirmClear] = useState(false)
      const [pins, togglePin] = usePersistentSet(`bioworkbench:pins:${session}`)
      const result = localResult || discovery?.result
      const tools = [...(loaded.data?.tools || [])].sort((a, b) => Number(pins.has(b.originalName)) - Number(pins.has(a.originalName)) || a.originalName.localeCompare(b.originalName))
      const budget = settings.data?.loadBudget || 0
      const live = (agents.data?.sessions || []).includes(session)
      const domainsUsed = [...new Set((result?.candidates || []).flatMap(c => c.domains || []))]
      const recent = (activity.data?.entries || []).filter(e => e.sessionId === session).slice(0, 8)
      const discover = async event => {
        event.preventDefault()
        if (!question.trim()) return
        setSearchState({ pending: true })
        recordTrace?.('route', { task: question, session, source: 'toolbox' })
        try { const data = await request(`search2?task=${encodeURIComponent(question)}&limit=${settings.data?.candidateLimit || 10}`); setLocalResult(data); setDiscovery({ question, result: data }); setSearchState({ data }); recordTrace?.('discover', { task: question, session, count: data.candidates?.length, intent: data.intent }) } catch (error) { setSearchState({ error }) }
      }
      return h('div', { className: 'bw-view', 'data-view': 'toolbox' },
        h(PageHead, { kicker: 'Agent-scoped tools / 04', title: t('会话工具箱', 'Session toolbox'), description: t('候选、固定和已加载工具均对应当前会话。加载与移除直接调用真实 Agent 作用域 API。', 'Candidates, pins, and loaded tools belong to this session. Load and removal call the real agent-scoped API.') }, Button(t('打开实验台', 'Open Playground'), () => navigate('playground'), { icon: 'playground' })),
        h('div', { className: 'bw-grid bw-two' }, h('div', { className: 'bw-card' }, h('div', { className: 'bw-card-header' }, h('h2', null, t('当前 Agent', 'Current agent')), h(StatusDot, { state: live ? 'connected' : 'error', label: live ? t('活动 Agent', 'Live agent') : t('无活动 Agent', 'No live agent') })), h('dl', { className: 'bw-definition' }, h('dt', null, t('会话 ID', 'Session ID')), h('dd', { className: 'bw-code' }, session), h('dt', null, t('作用域', 'Scope')), h('dd', null, t('仅此会话的 Agent', 'Only this session’s agent')), h('dt', null, t('加载状态', 'Registration')), h('dd', null, live ? t('可执行加载 / 移除', 'Load / removal available') : t('请先在 Harness 打开或新建会话', 'Open or create a Harness session first')))), h('div', { className: 'bw-card' }, h('div', { className: 'bw-card-header' }, h('h2', null, t('加载预算', 'Load budget')), h('strong', null, `${tools.length} / ${budget || '—'}`)), h('div', { className: 'bw-progress', role: 'progressbar', 'aria-valuenow': tools.length, 'aria-valuemax': budget || 1 }, h('i', { style: { width: `${budget ? Math.min(100, tools.length / budget * 100) : 0}%` } })), h('p', { className: 'bw-muted', style: { marginTop: '8px' } }, t('预算由后端强制执行。超出的工具会返回真实失败原因。', 'The backend enforces this budget. Excess tools return real failure reasons.')))),
        h('section', { className: 'bw-card' }, h('form', { className: 'bw-question', onSubmit: discover }, h('textarea', { className: 'bw-textarea', value: question, onChange: e => setQuestion(e.target.value), placeholder: t('描述新任务以发现更多工具', 'Describe a new task to discover more tools'), 'aria-label': t('工具发现任务', 'Tool discovery task'), required: true }), h('button', { className: 'bw-btn bw-primary', type: 'submit', disabled: searchState?.pending || !question.trim() }, h(Icon, { name: 'search' }), t('发现更多', 'Discover more')))),
        h(StateCard, { pending: searchState?.pending, error: searchState?.error }),
        result ? h(Section, { title: t('当前候选', 'Current candidates'), action: Button(t('加载全部候选', 'Load all candidates'), () => onLoad((result.candidates || []).map(c => c.name)), { icon: 'load', disabled: operation?.pending || !result.candidates?.length }) }, domainsUsed.length ? h('div', { className: 'bw-chips' }, h('span', { className: 'bw-muted' }, t('已选领域', 'Selected domains')), domainsUsed.map(d => h(DomainBadge, { domain: d, key: d }))) : null, h(CandidateList, { result, onLoad, onDetails: item => setDrawer(item), onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending })) : h(StateCard, { empty: t('尚无候选。输入研究任务，或从能力目录加入工具。', 'No candidates yet. Enter a research task or add tools from the capability catalog.') }),
        h(OperationResult, { operation }),
        h('div', { className: 'bw-toolbox-layout' }, h(Section, { title: `${t('已加载与固定', 'Loaded & pinned')} (${tools.length})`, action: h('div', { className: 'bw-actions' }, Button(t('刷新', 'Refresh'), loaded.retry, { icon: 'refresh' }), Button(t('清空未固定', 'Clear unpinned'), () => setConfirmClear(true), { icon: 'trash', disabled: !tools.some(tool => !pins.has(tool.originalName)) })) },
          confirmClear ? h('div', { className: 'bw-notice', role: 'alert' }, h('p', null, t('确定从当前 Agent 移除全部未固定工具？固定项会保留。', 'Remove all unpinned tools from this agent? Pinned items remain.')), h('div', { className: 'bw-actions', style: { marginTop: '7px' } }, Button(t('确认清空', 'Confirm clear'), async () => { await onUnload(tools.filter(tool => !pins.has(tool.originalName)).map(tool => tool.originalName)); setConfirmClear(false) }, { className: 'bw-btn bw-danger' }), Button(t('取消', 'Cancel'), () => setConfirmClear(false)))) : null,
          h(StateCard, { pending: loaded.pending, error: loaded.error, retry: loaded.retry, empty: !loaded.pending && !tools.length && t('当前会话没有已加载工具。', 'No tools are loaded in this session.') }, h('div', { className: 'bw-card' }, tools.map(tool => h('div', { className: 'bw-loaded-row', key: tool.registeredName }, IconButton('pin', pins.has(tool.originalName) ? t('取消固定', 'Unpin') : t('固定', 'Pin'), () => togglePin(tool.originalName), { className: 'bw-btn bw-iconbtn bw-pin', 'aria-pressed': pins.has(tool.originalName) }), h('div', null, h('strong', { className: 'bw-code' }, tool.originalName), h('div', { className: 'bw-chips' }, (tool.domains || []).map(d => h(DomainBadge, { domain: d, key: d }))), h('small', { className: 'bw-muted' }, `${t('注册名', 'Registered')}: ${tool.registeredName} · ${fmtDate(tool.loadedAt)}`)), h('div', { className: 'bw-actions' }, IconButton('playground', t('在实验台打开', 'Open in Playground'), () => navigate('playground', { tool: tool.originalName })), IconButton('eye', t('查看详情', 'View details'), () => setDrawer(tool.originalName)), IconButton('trash', t('移除', 'Remove'), () => onUnload([tool.originalName]), { disabled: operation?.pending })))))),
          h('p', { className: 'bw-muted' }, t('固定是本浏览器中的管理偏好；清空时保留固定项，不修改后端工具定义。', 'Pins are browser-local management preferences. Clearing preserves pinned items and never edits backend definitions.'))),
          h(Section, { title: t('最近调用', 'Recent calls') }, h(StateCard, { pending: activity.pending, error: activity.error, empty: !activity.pending && !recent.length && t('此会话尚无执行记录。实验台或 Agent 真实调用后会显示。', 'No executions for this session. Real Playground or agent calls will appear here.') }, h('div', { className: 'bw-card', style: { padding: '5px 12px' } }, recent.map(entry => h('button', { key: entry.id || entry.time + entry.originalName, className: 'bw-task-item', style: { borderBottom: '1px solid var(--bw-line)', borderRadius: 0 }, onClick: () => navigate('evidence') }, h('strong', { className: 'bw-code' }, entry.originalName), h('small', null, `${entry.status} · ${entry.durationMs ?? '—'} ms · ${fmtDate(entry.time)}`))))))),
        drawer ? h(ToolDrawer, { tool: drawer, onClose: () => setDrawer(null), onLoad, onPlayground: name => navigate('playground', { tool: name }), loading: operation?.pending, recordTrace }) : null)
    }

    function normalizeResult(value) {
      if (typeof value === 'string') { try { return normalizeResult(JSON.parse(value)) } catch { return value } }
      if (Array.isArray(value)) return value.map(normalizeResult)
      if (value && typeof value === 'object') {
        if (Array.isArray(value.content) && value.content.every(part => part && typeof part === 'object')) {
          const texts = value.content.filter(part => part.type === 'text').map(part => part.text).filter(Boolean)
          if (texts.length) return normalizeResult(texts.join('\n'))
        }
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, normalizeResult(child)]))
      }
      return value
    }
    function findRecords(value, depth = 0) {
      if (depth > 4 || !value || typeof value !== 'object') return null
      if (Array.isArray(value)) return value.length && value.every(item => item && typeof item === 'object' && !Array.isArray(item)) ? value : null
      for (const child of Object.values(value)) { const found = findRecords(child, depth + 1); if (found) return found }
      return null
    }
    function findImage(value, depth = 0) {
      if (depth > 6 || value == null) return null
      if (typeof value === 'string') { if (value.startsWith('data:image/')) return value; return null }
      if (Array.isArray(value)) { for (const child of value) { const found = findImage(child, depth + 1); if (found) return found } return null }
      if (typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
          if (typeof child === 'string' && /^(image|data|base64|b64_json)$/i.test(key) && child.length > 80 && /^[A-Za-z0-9+/=\r\n]+$/.test(child)) return `data:image/png;base64,${child}`
          const found = findImage(child, depth + 1); if (found) return found
        }
      }
      return null
    }
    function JsonTree({ value, label = 'result', depth = 0 }) {
      if (value === null || typeof value !== 'object') return h('div', { className: 'bw-tree' }, h('span', { className: 'bw-code' }, `${label}: `), h('span', null, value === undefined ? 'undefined' : String(value)))
      const entries = Array.isArray(value) ? value.map((v, i) => [i, v]) : Object.entries(value)
      return h('ul', { className: 'bw-tree' }, h('li', null, h('details', { open: depth < 2 }, h('summary', null, `${label} ${Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}`), h('ul', { className: 'bw-tree' }, entries.slice(0, 300).map(([key, child]) => h('li', { key }, child && typeof child === 'object' ? h(JsonTree, { value: child, label: String(key), depth: depth + 1 }) : h('div', null, h('span', { className: 'bw-code' }, `${key}: `), h('span', null, truncate(safeText(child), 600))))), entries.length > 300 ? h('li', null, t('仅展开前 300 项；完整内容见原始 JSON。', 'First 300 items only; full content is in raw JSON.')) : null))))
    }
    function ResultViewer({ response }) {
      const value = normalizeResult(response?.result)
      const records = findRecords(value)
      const image = findImage(value)
      const [tab, setTab] = useState(records ? 'table' : image ? 'image' : 'tree')
      useEffect(() => { setTab(records ? 'table' : image ? 'image' : 'tree') }, [response])
      const columns = records ? [...new Set(records.slice(0, 50).flatMap(row => Object.keys(row)))].slice(0, 10) : []
      return h('div', { className: 'bw-section' },
        h('div', { className: 'bw-result-tabs', role: 'tablist', 'aria-label': t('结果呈现方式', 'Result presentation') }, records ? Button(t('结构化表格', 'Table'), () => setTab('table'), { 'aria-pressed': tab === 'table', role: 'tab' }) : null, Button('JSON', () => setTab('tree'), { 'aria-pressed': tab === 'tree', role: 'tab' }), Button(t('文本', 'Text'), () => setTab('text'), { 'aria-pressed': tab === 'text', role: 'tab' }), image ? Button(t('图像', 'Image'), () => setTab('image'), { 'aria-pressed': tab === 'image', role: 'tab' }) : null),
        tab === 'table' && records ? h('div', { className: 'bw-table-wrap' }, h('table', { className: 'bw-table' }, h('thead', null, h('tr', null, columns.map(column => h('th', { key: column, scope: 'col' }, column)))), h('tbody', null, records.slice(0, 50).map((row, index) => h('tr', { key: index }, columns.map(column => h('td', { key: column, 'data-label': column }, truncate(safeText(row[column]), 400)))))), records.length > 50 ? h('caption', { style: { padding: '8px', textAlign: 'start' } }, t('表格显示前 50 行；导出原始 JSON 查看全部。', 'Table shows the first 50 rows; export raw JSON for all.')) : null)) : null,
        tab === 'tree' ? h('div', { className: 'bw-card', style: { overflow: 'auto', maxHeight: '520px' } }, h(JsonTree, { value })) : null,
        tab === 'text' ? h('pre', { className: 'bw-json', style: { maxHeight: '520px' } }, typeof value === 'string' ? value : JSON.stringify(value, null, 2)) : null,
        tab === 'image' && image ? h('img', { className: 'bw-image', src: image, alt: t('工具返回的真实图像结果', 'Real image returned by the tool') }) : null)
    }
    function defaultsFor(schema) {
      const values = {}
      Object.entries(schema?.parameter?.properties || {}).forEach(([name, definition]) => { if (definition.default !== undefined) values[name] = definition.default; else if (definition.type === 'boolean') values[name] = false; else values[name] = '' })
      return values
    }
    function Playground({ session, initial, recordTrace }) {
      const [selected, setSelected] = useState(initial?.tool || '')
      const [query, setQuery] = useState('')
      const [debounced, setDebounced] = useState('')
      const [values, setValues] = useState({})
      const [mode, setMode] = useState('form')
      const [jsonText, setJsonText] = useState('{}')
      const [errors, setErrors] = useState({})
      const [confirmed, setConfirmed] = useState(false)
      const [run, setRun] = useState(null)
      const [notice, setNotice] = useState(null)
      const [taskId, setTaskId] = useState('')
      const tasks = useData('tasks')
      const tools = useData(`tools?q=${encodeURIComponent(debounced)}&limit=20`)
      const detail = useData(selected ? `tool?name=${encodeURIComponent(selected)}` : null)
      useEffect(() => { const timer = setTimeout(() => setDebounced(query.trim()), 250); return () => clearTimeout(timer) }, [query])
      useEffect(() => { if (initial?.tool) setSelected(initial.tool) }, [initial])
      useEffect(() => { if (!selected || !detail.data) return; const next = defaultsFor(detail.data.schema); setValues(next); setJsonText(JSON.stringify(next, null, 2)); setErrors({}); setRun(null); setConfirmed(false) }, [selected, detail.data])
      const parameter = detail.data?.schema?.parameter || {}
      const properties = parameter.properties || {}
      const required = new Set(parameter.required || [])
      const update = (name, value) => setValues(previous => ({ ...previous, [name]: value }))
      const validate = () => {
        const nextErrors = {}
        let args = {}
        if (mode === 'json') {
          try { args = JSON.parse(jsonText); if (!args || Array.isArray(args) || typeof args !== 'object') throw new Error(t('参数必须是 JSON 对象', 'Arguments must be a JSON object')) } catch (error) { nextErrors._json = error.message; setErrors(nextErrors); return null }
        } else {
          for (const [name, definition] of Object.entries(properties)) {
            let value = values[name]
            if (value === '' || value === undefined) { if (required.has(name)) nextErrors[name] = t('此参数必填', 'This parameter is required'); continue }
            const types = Array.isArray(definition.type) ? definition.type : [definition.type]
            try {
              if (types.includes('array') || types.includes('object')) { if (typeof value === 'string') value = JSON.parse(value); if (types.includes('array') && !Array.isArray(value)) throw new Error(t('请输入 JSON 数组', 'Enter a JSON array')); if (types.includes('object') && (typeof value !== 'object' || value === null || Array.isArray(value))) throw new Error(t('请输入 JSON 对象', 'Enter a JSON object')) }
              else if (types.includes('number') || types.includes('integer')) { value = Number(value); if (!Number.isFinite(value) || types.includes('integer') && !Number.isInteger(value)) throw new Error(t('请输入有效数字', 'Enter a valid number')); if (definition.minimum != null && value < definition.minimum) throw new Error(`${t('最小值', 'Minimum')} ${definition.minimum}`); if (definition.maximum != null && value > definition.maximum) throw new Error(`${t('最大值', 'Maximum')} ${definition.maximum}`) }
              else if (definition.enum) { const match = definition.enum.find(option => String(option) === String(value)); if (match === undefined) throw new Error(t('请选择有效枚举值', 'Choose a valid enum value')); value = match }
              args[name] = value
            } catch (error) { nextErrors[name] = error.message }
          }
        }
        for (const name of required) if (args[name] === undefined || args[name] === '') nextErrors[name] = t('此参数必填', 'This parameter is required')
        setErrors(nextErrors)
        return Object.keys(nextErrors).length ? null : args
      }
      const execute = async () => {
        const args = validate()
        if (!args || !confirmed || run?.pending) return
        setRun({ pending: true }); setNotice(null)
        recordTrace?.('call', { tool: selected, session, args: JSON.stringify(args).slice(0, 300) })
        try {
          const response = await post('playground/execute', { tool: selected, session, args })
          setRun({ response })
          recordTrace?.('result', { tool: selected, session, status: response.status, durationMs: response.durationMs, ok: response.ok })
        } catch (error) { setRun({ error }); recordTrace?.('result', { tool: selected, session, ok: false, error: error.message }) }
      }
      const addToTask = async () => {
        const task = (tasks.data?.tasks || []).find(item => item.id === taskId)
        if (!task || !run?.response) return
        const response = run.response
        const step = { id: `step-playground-${Date.now().toString(36)}`, text: `Playground: ${selected} — ${response.status} (${response.durationMs} ms)`, done: response.status === 'success' }
        try { await post(`tasks/item?id=${encodeURIComponent(task.id)}`, { selectedTools: [...new Set([...(task.selectedTools || []), selected])], steps: [...(task.steps || []), step] }); setNotice({ text: t('已将真实执行步骤与工具写入研究任务。', 'Added the real execution step and tool to the research task.') }); tasks.retry() } catch (error) { setNotice({ error: true, text: error.message }) }
      }
      const response = run?.response
      return h('div', { className: 'bw-view', 'data-view': 'playground' },
        h(PageHead, { kicker: 'Real tool execution / 05', title: t('工具实验台', 'Tool Playground'), description: t('由真实 Schema 生成参数表单。执行会调用 ToolUniverse 外部工具并记录活动；不会模拟结果。', 'Forms are generated from real schemas. Execution calls ToolUniverse and records activity; results are never simulated.') }),
        h('div', { className: 'bw-playground' }, h('aside', { className: 'bw-card bw-picker' }, h('h2', null, t('选择工具', 'Choose a tool')), h('input', { className: 'bw-input', value: query, onChange: e => setQuery(e.target.value), placeholder: t('搜索工具 ID 或描述', 'Search tool IDs or descriptions'), 'aria-label': t('实验台工具搜索', 'Playground tool search') }), h(StateCard, { pending: tools.pending, error: tools.error }), h('div', { className: 'bw-picker-list' }, (tools.data?.tools || []).map(tool => h('button', { key: tool.name, className: 'bw-picker-item', 'aria-pressed': selected === tool.name, onClick: () => setSelected(tool.name) }, h('strong', null, primaryToolLabel(tool)), h('div', { className: 'bw-code bw-muted' }, tool.name)))), selected ? h('div', { className: 'bw-notice' }, h('span', { className: 'bw-muted' }, t('当前选择', 'Selected')), h('div', { className: 'bw-code' }, selected)) : null),
          h('div', { className: 'bw-section' }, !selected ? h(StateCard, { empty: t('先从左侧选择一个工具。', 'Choose a tool from the left to begin.') }) : h(StateCard, { pending: detail.pending, error: detail.error, retry: detail.retry }, detail.data ? h('div', { className: 'bw-card' }, h('div', { className: 'bw-card-header' }, h('div', null, h('h2', null, primaryToolLabel(detail.data)), h('p', { className: 'bw-code bw-muted' }, selected)), h('div', { className: 'bw-result-tabs' }, Button(t('表单', 'Form'), () => setMode('form'), { 'aria-pressed': mode === 'form' }), Button('JSON', () => { setJsonText(JSON.stringify(values, null, 2)); setMode('json') }, { 'aria-pressed': mode === 'json' }))), h('p', { className: 'bw-muted' }, localizedSummary(detail.data)),
            mode === 'json' ? h('div', { className: 'bw-field', style: { marginTop: '12px' } }, h('label', { className: 'bw-field-label', htmlFor: 'bw-json-args' }, t('高级 JSON 参数', 'Advanced JSON arguments')), h('textarea', { id: 'bw-json-args', className: 'bw-textarea bw-code', style: { minHeight: '260px' }, value: jsonText, onChange: e => setJsonText(e.target.value), spellCheck: false }), errors._json ? h('span', { role: 'alert', className: 'bw-danger bw-small' }, errors._json) : null) : h('div', { className: 'bw-form', style: { marginTop: '12px' } }, Object.keys(properties).length ? Object.entries(properties).map(([name, definition]) => {
              const types = Array.isArray(definition.type) ? definition.type.filter(x => x !== 'null') : [definition.type]
              const type = types[0] || 'string'
              const value = values[name]
              let control
              if (definition.enum) control = h('select', { className: 'bw-select', value: String(value ?? ''), onChange: e => update(name, e.target.value), id: `bw-field-${name}` }, h('option', { value: '' }, t('请选择', 'Choose')), definition.enum.map(option => h('option', { key: String(option), value: String(option) }, String(option))))
              else if (type === 'boolean') control = h('label', { className: 'bw-check' }, h('input', { id: `bw-field-${name}`, type: 'checkbox', checked: Boolean(value), onChange: e => update(name, e.target.checked) }), value ? t('是', 'True') : t('否', 'False'))
              else if (type === 'array' || type === 'object') control = h('textarea', { id: `bw-field-${name}`, className: 'bw-textarea bw-code', value: typeof value === 'string' ? value : JSON.stringify(value), onChange: e => update(name, e.target.value), placeholder: type === 'array' ? '[]' : '{}', spellCheck: false })
              else control = h('input', { id: `bw-field-${name}`, className: 'bw-input', type: type === 'number' || type === 'integer' ? 'number' : 'text', value: value ?? '', min: definition.minimum, max: definition.maximum, step: type === 'integer' ? 1 : 'any', onChange: e => update(name, e.target.value) })
              return h('div', { className: 'bw-field', key: name }, h('label', { className: 'bw-field-label', htmlFor: `bw-field-${name}` }, h('span', { className: 'bw-code' }, name, required.has(name) ? h('span', { className: 'bw-required' }, ' *') : null), Badge(type)), control, definition.description ? h('div', { className: 'bw-field-desc' }, definition.description) : null, errors[name] ? h('span', { role: 'alert', className: 'bw-danger bw-small' }, errors[name]) : null)
            }) : h(StateCard, { empty: t('此工具无需参数，确认后可直接执行。', 'This tool takes no parameters. Confirm and execute directly.') })),
            h('label', { className: 'bw-check', style: { marginTop: '13px', alignItems: 'flex-start' } }, h('input', { type: 'checkbox', checked: confirmed, onChange: e => setConfirmed(e.target.checked) }), h('span', null, t('我确认执行真实外部工具调用，并已核对参数、潜在费用与数据分享范围。', 'I confirm a real external tool call and have reviewed parameters, potential cost, and data sharing.'))),
            h('div', { className: 'bw-actions', style: { marginTop: '10px' } }, h('button', { className: 'bw-btn bw-primary', type: 'button', onClick: execute, disabled: !confirmed || run?.pending }, h(Icon, { name: 'playground' }), run?.pending ? t('执行中…', 'Executing…') : t('执行真实调用', 'Execute real call')), Button(t('复制参数', 'Copy arguments'), async () => { const args = mode === 'json' ? jsonText : JSON.stringify(values, null, 2); setNotice({ text: await copyText(args) ? t('参数已复制', 'Arguments copied') : t('无法访问剪贴板，请手动复制。', 'Clipboard unavailable; copy manually.') }) }, { icon: 'copy' }))) : null))),
        h(Notice, { notice }),
        run?.pending ? h(StateCard, { pending: true }) : null,
        run?.error ? h(StateCard, { error: run.error }) : null,
        response ? h('section', { className: 'bw-card bw-section', 'data-execution-result': response.status }, h('div', { className: 'bw-card-header' }, h('div', null, h('p', { className: 'bw-kicker' }, t('真实执行结果', 'Real execution result')), h('h2', null, response.tool)), h('div', { className: 'bw-chips' }, Badge(response.status, response.ok ? 'verified' : 'error'), Badge(`${response.durationMs} ms`), response.backendVersion ? Badge(versionText(response.backendVersion)) : null)), response.error ? h('div', { className: 'bw-notice', role: 'alert' }, response.error) : null, h(ResultViewer, { response }), h('div', { className: 'bw-actions' }, Button(t('导出原始 JSON', 'Export raw JSON'), () => downloadJson(`${selected}-result.json`, response), { icon: 'download' }), h('select', { className: 'bw-select', style: { width: 'auto', maxWidth: '260px' }, value: taskId, onChange: e => setTaskId(e.target.value), 'aria-label': t('加入研究任务', 'Add to research task') }, h('option', { value: '' }, t('选择研究任务', 'Choose research task')), (tasks.data?.tasks || []).map(task => h('option', { key: task.id, value: task.id }, task.title))), Button(t('加入任务', 'Add to task'), addToTask, { icon: 'studio', disabled: !taskId }))) : null)
    }

    function TaskCreator({ template, domains, onCancel, onCreated }) {
      const localized = key => template ? zh ? template[`${key}_zh`] || template[key] : template[key] : ''
      const [draft, setDraft] = useState(() => ({ title: localized('title'), question: template?.inputs?.map(input => `${zh ? input.label_zh || input.label : input.label}: ${input.example || ''}`).join('; ') || '', subject: template?.inputs?.[0]?.example || '', expectedOutput: localized('expectedOutput'), domains: template?.domains || [], steps: (template?.steps || []).join('\n'), candidateTools: template?.candidateTools || [], selectedTools: template?.candidateTools || [], templateId: template?.id, type: template?.id || 'custom' }))
      const [state, setState] = useState(null)
      const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
      const submit = async event => {
        event.preventDefault(); setState({ pending: true })
        try { const result = await post('tasks', { ...draft, steps: draft.steps.split('\n').filter(Boolean).map(text => ({ text })) }); setState({ result }); onCreated(result.task) } catch (error) { setState({ error }) }
      }
      return h('form', { className: 'bw-card bw-form', onSubmit: submit }, h('div', { className: 'bw-card-header' }, h('div', null, h('p', { className: 'bw-kicker' }, t('新建研究任务', 'New research task')), h('h2', null, template ? localized('title') : t('自定义研究', 'Custom research'))), Button(t('取消', 'Cancel'), onCancel, { icon: 'close' })),
        template ? h('p', { className: 'bw-muted' }, localized('description')) : null,
        h('div', { className: 'bw-grid bw-two' }, h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('任务标题', 'Task title')), h('input', { className: 'bw-input', value: draft.title, onChange: e => update('title', e.target.value), required: true })), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('研究对象', 'Research subject')), h('input', { className: 'bw-input', value: draft.subject, onChange: e => update('subject', e.target.value), placeholder: 'TP53 / EGFR / human lung' }))),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('研究问题', 'Research question')), h('textarea', { className: 'bw-textarea', value: draft.question, onChange: e => update('question', e.target.value), required: true })),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('期望产物', 'Expected output')), h('textarea', { className: 'bw-textarea', value: draft.expectedOutput, onChange: e => update('expectedOutput', e.target.value) })),
        h('div', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('科研领域', 'Research domains')), h('div', { className: 'bw-chips' }, domains.map(domain => { const active = draft.domains.includes(domain.id); return h('button', { key: domain.id, type: 'button', className: 'bw-chip', 'aria-pressed': active, onClick: () => update('domains', active ? draft.domains.filter(d => d !== domain.id) : [...draft.domains, domain.id]) }, domainName(domain.id)) }))),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('研究步骤（每行一步）', 'Research steps (one per line)')), h('textarea', { className: 'bw-textarea', style: { minHeight: '150px' }, value: draft.steps, onChange: e => update('steps', e.target.value) })),
        template?.cautions ? h('div', { className: 'bw-notice' }, `${t('注意事项', 'Cautions')}: ${template.cautions}`) : null,
        h(StateCard, { pending: state?.pending, error: state?.error }), h('div', null, h('button', { className: 'bw-btn bw-primary', type: 'submit', disabled: state?.pending }, h(Icon, { name: 'plus' }), t('保存研究任务', 'Save research task'))))
    }
    function buildPlanPrompt(task) {
      const steps = (task.steps || []).map((step, index) => `${index + 1}. ${step.text}`).join('\n')
      return zh ? `请协助执行以下研究计划。先核对工具可用性与输入，再逐步调用真实工具；不得编造执行结果或引用。数据库返回与模型推断必须分开标注，并记录 PMID、accession、ChEMBL、Reactome 等来源标识。\n\n研究任务：${task.title}\n研究问题：${task.question}\n研究对象：${task.subject || '未指定'}\n科研领域：${(task.domains || []).map(domainName).join('、') || '待确定'}\n期望产物：${task.expectedOutput || '未指定'}\n建议工具：${(task.selectedTools || task.candidateTools || []).join(', ') || '请先发现工具'}\n\n步骤：\n${steps || '1. 先制定并核对研究步骤'}\n\n请从第一步开始；如遇依赖、密钥或后端不可用，明确报告，不要假装成功。` : `Help execute this research plan. Verify tool availability and inputs before each real call. Never fabricate execution results or citations. Separate database responses from model inference and retain PMID, accession, ChEMBL, Reactome, and other source identifiers.\n\nResearch task: ${task.title}\nQuestion: ${task.question}\nSubject: ${task.subject || 'Not specified'}\nDomains: ${(task.domains || []).map(domainName).join(', ') || 'To be determined'}\nExpected output: ${task.expectedOutput || 'Not specified'}\nSuggested tools: ${(task.selectedTools || task.candidateTools || []).join(', ') || 'Discover tools first'}\n\nSteps:\n${steps || '1. Define and verify the research steps'}\n\nStart with the first step. Report unavailable dependencies, credentials, or backend failures explicitly; never pretend success.`
    }
    function TaskEditor({ task, domains, onSaved, onDeleted, onLoad, insertDraft, operation }) {
      const [draft, setDraft] = useState(task)
      const [stepsText, setStepsText] = useState((task.steps || []).map(step => step.text).join('\n'))
      const [state, setState] = useState(null)
      const [confirmDelete, setConfirmDelete] = useState(false)
      useEffect(() => { setDraft(task); setStepsText((task.steps || []).map(step => step.text).join('\n')); setState(null) }, [task])
      const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
      const save = async () => {
        setState({ pending: true })
        try { const steps = stepsText.split('\n').filter(Boolean).map((text, index) => ({ id: draft.steps?.[index]?.id || `step-${Date.now().toString(36)}-${index}`, text, done: draft.steps?.[index]?.done || false })); const result = await post(`tasks/item?id=${encodeURIComponent(task.id)}`, { ...draft, steps }); setState({ result }); onSaved(result.task) } catch (error) { setState({ error }) }
      }
      const remove = async () => { setState({ pending: true }); try { await post(`tasks/item?id=${encodeURIComponent(task.id)}`, {}, 'DELETE'); onDeleted(task.id) } catch (error) { setState({ error }) } }
      const prepare = () => {
        const applied = insertDraft(buildPlanPrompt(draft))
        setState(applied ? { notice: t('真实计划已插入当前会话输入框，尚未发送。请检查后由你发送。', 'The real plan was inserted into the current session composer, not sent. Review and send it yourself.') } : { error: new Error(t('无法写入当前输入框。请确认会话正在运行且输入框可编辑。', 'Could not write to the current composer. Ensure the session is live and editable.')) })
      }
      return h('div', { className: 'bw-section' }, h('div', { className: 'bw-card bw-form' },
        h('div', { className: 'bw-grid bw-two' }, h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('任务标题', 'Task title')), h('input', { className: 'bw-input', value: draft.title || '', onChange: e => update('title', e.target.value) })), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('状态', 'Status')), h('select', { className: 'bw-select', value: draft.status || 'draft', onChange: e => update('status', e.target.value) }, ['draft', 'ready', 'running', 'done', 'failed'].map(status => h('option', { key: status, value: status }, t(...({ draft: ['草稿', 'Draft'], ready: ['已准备', 'Ready'], running: ['进行中', 'Running'], done: ['已完成', 'Done'], failed: ['失败', 'Failed'] }[status])))))),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('研究问题', 'Research question')), h('textarea', { className: 'bw-textarea', value: draft.question || '', onChange: e => update('question', e.target.value) })),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('研究对象', 'Research subject')), h('input', { className: 'bw-input', value: draft.subject || '', onChange: e => update('subject', e.target.value) })),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('期望产物', 'Expected output')), h('textarea', { className: 'bw-textarea', value: draft.expectedOutput || '', onChange: e => update('expectedOutput', e.target.value) })),
        h('div', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('科研领域', 'Research domains')), h('div', { className: 'bw-chips' }, domains.map(domain => { const active = (draft.domains || []).includes(domain.id); return h('button', { key: domain.id, type: 'button', className: 'bw-chip', 'aria-pressed': active, onClick: () => update('domains', active ? draft.domains.filter(d => d !== domain.id) : [...(draft.domains || []), domain.id]) }, domainName(domain.id)) }))),
        h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('可编辑研究步骤', 'Editable research steps')), h('textarea', { className: 'bw-textarea', style: { minHeight: '180px' }, value: stepsText, onChange: e => setStepsText(e.target.value) })),
        h('div', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('选定工具', 'Selected tools')), (draft.selectedTools || []).length ? h('div', { className: 'bw-chips' }, draft.selectedTools.map(name => Badge(name))) : h('p', { className: 'bw-muted' }, t('尚未选择工具。可保存下方能力组合或在实验台加入。', 'No tools selected yet. Save a capability combo below or add one from Playground.'))),
        h('div', { className: 'bw-actions' }, Button(t('保存修改', 'Save changes'), save, { className: 'bw-btn bw-primary', icon: 'check', disabled: state?.pending }), Button(t('准备并发送给当前 Agent', 'Prepare & send to current agent'), prepare, { icon: 'send' }), (draft.selectedTools || []).length ? Button(t('加载所选工具', 'Load selected tools'), () => onLoad(draft.selectedTools), { icon: 'load', disabled: operation?.pending }) : null, Button(t('删除任务', 'Delete task'), () => setConfirmDelete(true), { icon: 'trash', className: 'bw-btn bw-danger' })),
        confirmDelete ? h('div', { className: 'bw-notice', role: 'alert' }, h('p', null, t('永久删除此研究任务？已有执行日志不会删除。', 'Permanently delete this research task? Existing execution logs remain.')), h('div', { className: 'bw-actions' }, Button(t('确认删除', 'Confirm delete'), remove, { className: 'bw-btn bw-danger' }), Button(t('取消', 'Cancel'), () => setConfirmDelete(false)))) : null,
        h(StateCard, { pending: state?.pending, error: state?.error }), state?.notice ? h(Notice, { notice: { text: state.notice } }) : null),
        h(OperationResult, { operation })))
    }

    function CapabilityCombos({ onLoad, operation, initialTools = [] }) {
      const combos = useData('combos')
      const [editor, setEditor] = useState(null)
      const [importText, setImportText] = useState('')
      const [state, setState] = useState(null)
      const startEdit = combo => setEditor(combo ? { ...combo, toolsText: (combo.tools || []).join('\n') } : { name: '', description: '', toolsText: initialTools.join('\n') })
      const save = async () => {
        if (!editor?.name.trim()) return
        setState({ pending: true })
        const body = { name: editor.name.trim(), description: editor.description || '', tools: editor.toolsText.split(/[\n,]/).map(x => x.trim()).filter(Boolean) }
        try { await post(editor.id ? `combos/item?id=${encodeURIComponent(editor.id)}` : 'combos', body); setEditor(null); setState({ notice: t('能力组合已保存。', 'Capability combo saved.') }); combos.retry() } catch (error) { setState({ error }) }
      }
      const remove = async combo => { setState({ pending: true }); try { await post(`combos/item?id=${encodeURIComponent(combo.id)}`, {}, 'DELETE'); setState({ notice: t('组合已删除。', 'Combo deleted.') }); combos.retry() } catch (error) { setState({ error }) } }
      const importCombos = async () => {
        setState({ pending: true })
        try {
          const parsed = JSON.parse(importText)
          const items = Array.isArray(parsed) ? parsed : parsed.combos || [parsed]
          if (!items.length || items.some(item => !item || typeof item.name !== 'string' || !Array.isArray(item.tools))) throw new Error(t('配置必须包含 name 和 tools 数组', 'Configuration requires name and a tools array'))
          for (const item of items) await post('combos', { name: item.name, description: item.description || '', tools: item.tools.map(String) })
          setImportText(''); setState({ notice: `${t('已导入', 'Imported')} ${items.length} ${t('个组合；加载时仍会重新验证。', 'combos; validation still occurs on load.')}` }); combos.retry()
        } catch (error) { setState({ error }) }
      }
      return h('div', { className: 'bw-section' }, h('div', { className: 'bw-section-title' }, h('h2', null, t('可复用能力组合', 'Reusable capability combos')), h('div', { className: 'bw-actions' }, Button(t('新建组合', 'New combo'), () => startEdit(null), { icon: 'plus' }), Button(t('导出全部', 'Export all'), () => downloadJson('bioworkbench-combos.json', { version: 1, combos: combos.data?.combos || [] }), { icon: 'download', disabled: !combos.data?.combos?.length }))),
        h(StateCard, { pending: combos.pending, error: combos.error, retry: combos.retry, empty: !combos.pending && !combos.data?.combos?.length && t('尚无能力组合。保存一组工具后可跨研究任务复用。', 'No capability combos yet. Save a set of tools to reuse across research tasks.') }, h('div', { className: 'bw-grid bw-two' }, (combos.data?.combos || []).map(combo => h('div', { className: 'bw-card bw-section', key: combo.id }, h('div', null, h('h3', null, combo.name), h('p', { className: 'bw-muted' }, combo.description)), h('div', { className: 'bw-chips' }, (combo.tools || []).slice(0, 8).map(name => Badge(name)), combo.tools?.length > 8 ? Badge(`+${combo.tools.length - 8}`) : null), h('small', { className: 'bw-muted' }, `${fmtDate(combo.updatedAt)} · ${combo.tools?.length || 0} ${t('个工具', 'tools')}`), h('div', { className: 'bw-actions' }, Button(t('加载', 'Load'), () => onLoad(combo.tools || []), { className: 'bw-btn bw-primary', icon: 'load', disabled: operation?.pending }), Button(t('编辑', 'Edit'), () => startEdit(combo), { icon: 'studio' }), Button(t('导出', 'Export'), () => downloadJson(`${combo.name}.json`, combo), { icon: 'download' }), Button(t('删除', 'Delete'), () => remove(combo), { icon: 'trash', className: 'bw-btn bw-danger' }))))),
        editor ? h('div', { className: 'bw-card bw-form' }, h('h3', null, editor.id ? t('编辑能力组合', 'Edit combo') : t('新建能力组合', 'New combo')), h('label', { className: 'bw-field' }, h('span', null, t('名称', 'Name')), h('input', { className: 'bw-input', value: editor.name, onChange: e => setEditor({ ...editor, name: e.target.value }), required: true })), h('label', { className: 'bw-field' }, h('span', null, t('说明', 'Description')), h('input', { className: 'bw-input', value: editor.description || '', onChange: e => setEditor({ ...editor, description: e.target.value }) })), h('label', { className: 'bw-field' }, h('span', null, t('工具 ID（每行一个）', 'Tool IDs (one per line)')), h('textarea', { className: 'bw-textarea bw-code', value: editor.toolsText, onChange: e => setEditor({ ...editor, toolsText: e.target.value }) })), h('div', { className: 'bw-actions' }, Button(t('保存组合', 'Save combo'), save, { className: 'bw-btn bw-primary', disabled: !editor.name.trim() || state?.pending }), Button(t('取消', 'Cancel'), () => setEditor(null)))) : null,
        h('details', { className: 'bw-card' }, h('summary', null, t('导入结构化配置', 'Import structured configuration')), h('p', { className: 'bw-muted', style: { margin: '8px 0' } }, t('支持单个组合、组合数组或 {combos:[…]}。导入只保存配置，加载时才调用真实 Agent API。', 'Accepts one combo, an array, or {combos:[…]}. Import saves configuration; loading calls the real agent API.')), h('textarea', { className: 'bw-textarea bw-code', value: importText, onChange: e => setImportText(e.target.value), placeholder: '{"name":"Literature review","tools":["PubMed_search_articles"]}' }), h('div', { className: 'bw-actions', style: { marginTop: '8px' } }, Button(t('验证并导入', 'Validate & import'), importCombos, { icon: 'load', disabled: !importText.trim() || state?.pending }))),
        h(StateCard, { pending: state?.pending, error: state?.error }), state?.notice ? h(Notice, { notice: { text: state.notice } }) : null, h(OperationResult, { operation })))
    }
    function Studio({ initial, insertDraft, onLoad, operation, refresh }) {
      const tasks = useData('tasks', refresh)
      const templates = useData('templates', refresh)
      const domains = useData('domains', refresh)
      const [selectedId, setSelectedId] = useState(initial?.task || null)
      const [mode, setMode] = useState(initial?.template ? 'templates' : 'tasks')
      const [creating, setCreating] = useState(initial?.template || null)
      useEffect(() => { if (initial?.task) { setSelectedId(initial.task); setMode('tasks') }; if (initial?.template) { setCreating(initial.template); setMode('templates') } }, [initial])
      useEffect(() => { if (!selectedId && tasks.data?.tasks?.length) setSelectedId(tasks.data.tasks[0].id) }, [tasks.data, selectedId])
      const selected = (tasks.data?.tasks || []).find(task => task.id === selectedId)
      const template = (templates.data?.templates || []).find(item => item.id === creating)
      const created = task => { setCreating(null); setSelectedId(task.id); setMode('tasks'); tasks.retry() }
      return h('div', { className: 'bw-view', 'data-view': 'studio' },
        h(PageHead, { kicker: 'Research organization / 06', title: t('研究工作室', 'Research Studio'), description: t('组织可编辑、可复用的研究计划。提交给 Agent 只会插入真实草稿，不会假装自动执行。', 'Organize editable, reusable research plans. Preparing for the agent inserts a real draft; it never fakes autonomous execution.') }, Button(t('新建研究任务', 'New research task'), () => { setCreating('custom'); setMode('templates') }, { icon: 'plus' })),
        h('div', { className: 'bw-result-tabs', role: 'tablist' }, [['tasks', t('研究任务', 'Research tasks')], ['templates', t('任务模板', 'Task templates')], ['combos', t('能力组合', 'Capability combos')]].map(([key, label]) => Button(label, () => { setMode(key); if (key !== 'templates') setCreating(null) }, { key, role: 'tab', 'aria-pressed': mode === key }))),
        mode === 'templates' ? h('div', { className: 'bw-section' }, creating ? h(TaskCreator, { key: creating, template: creating === 'custom' ? null : template, domains: domains.data?.domains || [], onCancel: () => setCreating(null), onCreated: created }) : h(StateCard, { pending: templates.pending, error: templates.error }, h('div', { className: 'bw-grid bw-four' }, (templates.data?.templates || []).map(item => h('div', { className: 'bw-card bw-template', key: item.id }, h(Icon, { name: 'studio' }), h('h3', null, zh ? item.title_zh : item.title), h('p', null, zh ? item.description_zh : item.description), h('div', { className: 'bw-chips' }, (item.domains || []).map(d => h(DomainBadge, { domain: d, key: d }))), h('small', { className: 'bw-muted' }, `${item.candidateTools?.length || 0} ${t('个真实候选工具', 'real candidate tools')} · ${item.steps?.length || 0} ${t('步', 'steps')}`), h('div', { className: 'bw-actions' }, Button(t('从模板创建', 'Create from template'), () => setCreating(item.id), { className: 'bw-btn bw-primary', icon: 'plus' }))))))) : null,
        mode === 'tasks' ? h('div', { className: 'bw-studio-layout' }, h('aside', { className: 'bw-card' }, h('div', { className: 'bw-card-header' }, h('h2', null, t('研究任务', 'Research tasks')), Badge(tasks.data?.tasks?.length || 0)), h(StateCard, { pending: tasks.pending, error: tasks.error, retry: tasks.retry, empty: !tasks.pending && !tasks.data?.tasks?.length && t('还没有研究任务。', 'No research tasks yet.') }, h('div', { className: 'bw-task-list' }, (tasks.data?.tasks || []).map(task => h('button', { key: task.id, className: 'bw-task-item', 'aria-pressed': selectedId === task.id, onClick: () => setSelectedId(task.id) }, h('strong', null, task.title), h('small', null, `${task.status} · ${fmtDate(task.updatedAt)}`)))))), h('div', null, selected ? h(TaskEditor, { key: selected.id, task: selected, domains: domains.data?.domains || [], onSaved: () => tasks.retry(), onDeleted: () => { setSelectedId(null); tasks.retry() }, onLoad, insertDraft, operation }) : h(StateCard, { empty: t('选择任务查看详情，或从模板新建。', 'Select a task to inspect, or create one from a template.') }))) : null,
        mode === 'combos' ? h(CapabilityCombos, { onLoad, operation, initialTools: selected?.selectedTools || [] }) : null)
    }

    const TraceLabels = { route: ['领域路由', 'Domain route'], discover: ['工具发现', 'Discovery'], schema: ['Schema 获取', 'Schema inspection'], load: ['加载注册', 'Load registration'], unload: ['移除注册', 'Unload registration'], call: ['工具调用', 'Tool call'], result: ['结果返回', 'Result returned'] }
    function extractEntities(entry) {
      const text = `${entry.argsPreview || ''} ${entry.resultPreview || ''}`
      const found = new Map()
      const patterns = [
        ['PMID', /\bPMID[:\s"']*(\d{5,9})\b/gi, match => `PMID:${match}`],
        ['ChEMBL', /\bCHEMBL\d+\b/gi, match => match.toUpperCase()],
        ['Reactome', /\bR-[A-Z]{3}-\d+\b/gi, match => match.toUpperCase()],
        ['Ensembl', /\bENS(?:G|T|P|R)\d{6,}(?:\.\d+)?\b/gi, match => match.toUpperCase()],
        ['Dataset', /\b(?:GSE|GSM|SRP|SRR|ERP|ERR|E-MTAB-)\d+\b/gi, match => match.toUpperCase()],
        ['PDB', /\bPDB[:\s"']*([0-9][A-Z0-9]{3})\b/gi, match => `PDB:${match.toUpperCase()}`],
        ['UniProt', /\b[OPQ][0-9][A-Z0-9]{3}[0-9](?:-\d+)?\b/g, match => match],
      ]
      patterns.forEach(([type, regex, normalize]) => { for (const match of text.matchAll(regex)) { const value = normalize(match[1] || match[0]); found.set(value, type) } })
      return [...found].slice(0, 12).map(([value, type]) => ({ value, type }))
    }
    function Evidence({ session, traces, refresh }) {
      const tasks = useData('tasks', refresh)
      const [scope, setScope] = useState('session')
      const [query, setQuery] = useState('')
      const [taskId, setTaskId] = useState('')
      const [exportState, setExportState] = useState(null)
      const evidence = useData(scope === 'session' ? `evidence?session=${encodeURIComponent(session)}` : 'evidence', refresh)
      const entries = (evidence.data?.entries || []).filter(entry => !query.trim() || `${entry.originalName} ${entry.source} ${entry.argsPreview} ${entry.resultPreview}`.toLowerCase().includes(query.toLowerCase()))
      const scopedTraces = traces.filter(event => !event.detail?.session || event.detail.session === session)
      const exportBundle = async () => {
        setExportState({ pending: true })
        try { const data = await request(`evidence/export${taskId ? `?task=${encodeURIComponent(taskId)}` : ''}`); downloadJson(`bioworkbench-evidence-${taskId || 'all'}.json`, { format: 'BioWorkbench Evidence Bundle v1', files: data.files, bundle: data.bundle }); setExportState({ notice: `${t('已导出真实证据包', 'Exported real evidence bundle')}: ${data.files.join(', ')}` }) } catch (error) { setExportState({ error }) }
      }
      return h('div', { className: 'bw-view', 'data-view': 'evidence' },
        h(PageHead, { kicker: 'Provenance & reproducibility / 07', title: t('证据与执行追踪', 'Evidence & activity'), description: t('时间轴来自本次界面中的真实路由、发现、Schema、加载与调用事件；证据浏览器读取持久化执行日志。', 'The timeline uses real route, discovery, schema, load, and call events from this UI session. The evidence browser reads the persisted execution log.') }, Button(t('刷新日志', 'Refresh logs'), evidence.retry, { icon: 'refresh' })),
        h(Section, { title: t('执行链路时间轴', 'Execution-trace timeline') }, h('div', { className: 'bw-card' }, scopedTraces.length ? h('div', { className: 'bw-timeline' }, scopedTraces.map(event => h('div', { className: 'bw-trace', key: event.id }, h('span', { className: 'bw-trace-dot' }, h(Icon, { name: event.detail?.failed || event.detail?.ok === false || event.detail?.status === 'error' ? 'error' : event.type === 'result' ? 'check' : event.type === 'call' ? 'playground' : event.type === 'load' ? 'load' : 'clock', size: 11 })), h('time', { className: 'bw-trace-time' }, new Date(event.time).toLocaleTimeString()), h('div', { className: 'bw-trace-body' }, h('strong', null, t(...(TraceLabels[event.type] || [event.type, event.type]))), h('div', { className: 'bw-code bw-muted' }, event.detail?.tool || (event.detail?.tools || []).join(', ') || event.detail?.task || ''), h('div', { className: 'bw-muted' }, event.detail?.error || (event.detail?.count != null ? `${event.detail.count} ${t('个候选', 'candidates')}` : event.detail?.status || event.detail?.outcome?.failed?.map(f => `${f.name}: ${f.reason}`).join('; ') || '')))))) : h(StateCard, { empty: t('本次工作台尚无链路事件。历史日志不会伪造路由或加载阶段；开始一次真实发现或执行后在此显示。', 'No trace events in this workbench yet. Historical logs never fabricate route or load stages; start a real discovery or execution.') }))),
        h('div', { className: 'bw-card' }, h('div', { className: 'bw-toolbar' }, h('input', { className: 'bw-input', value: query, onChange: e => setQuery(e.target.value), placeholder: t('搜索工具、来源、参数或结果标识符', 'Search tools, sources, arguments, or result identifiers'), 'aria-label': t('证据搜索', 'Evidence search') }), Button(scope === 'session' ? t('当前会话', 'Current session') : t('全部会话', 'All sessions'), () => setScope(scope === 'session' ? 'all' : 'session'), { icon: 'filter', 'aria-pressed': scope === 'session' })), h('div', { className: 'bw-toolbar' }, h('select', { className: 'bw-select', style: { width: 'auto', maxWidth: '300px' }, value: taskId, onChange: e => setTaskId(e.target.value), 'aria-label': t('证据包研究任务', 'Evidence bundle task') }, h('option', { value: '' }, t('全部执行记录', 'All execution records')), (tasks.data?.tasks || []).map(task => h('option', { key: task.id, value: task.id }, task.title))), Button(t('导出证据包', 'Export evidence bundle'), exportBundle, { className: 'bw-btn bw-primary', icon: 'download', disabled: exportState?.pending })), h(StateCard, { pending: exportState?.pending, error: exportState?.error }), exportState?.notice ? h(Notice, { notice: { text: exportState.notice } }) : null),
        h('div', { className: 'bw-notice' }, h('strong', null, t('证据边界', 'Evidence boundary')), h('p', null, t('以下内容是工具/数据库返回及其调用元数据，不是模型推断。当前执行日志不包含模型生成的推断，二者不会混合展示。导出前请自行复核隐私与敏感参数。', 'Entries below are tool/database responses and call metadata, not model inference. This execution log contains no model-generated inference. Review privacy and sensitive arguments before export.'))),
        h(StateCard, { pending: evidence.pending, error: evidence.error, retry: evidence.retry, empty: !evidence.pending && !entries.length && t('没有匹配证据。真实工具执行后，记录会持久化显示在这里。', 'No matching evidence. Records appear here after real tool execution.') }, h('div', { className: 'bw-evidence' }, entries.map(entry => { const entities = extractEntities(entry); return h('article', { className: 'bw-card', key: entry.id || entry.time + entry.originalName }, h('div', { className: 'bw-tool-head' }, h('div', null, h('h3', { className: 'bw-code' }, entry.originalName), h('p', { className: 'bw-muted' }, `${entry.source || 'ToolUniverse'} · ${fmtDate(entry.time)}`)), h('div', { className: 'bw-chips' }, Badge(t('数据库/工具返回', 'Database/tool response'), entry.status === 'ok' ? 'verified' : 'error'), Badge(entry.status), entry.durationMs != null ? Badge(`${entry.durationMs} ms`) : null)), entities.length ? h('div', { className: 'bw-chips', style: { margin: '9px 0' } }, entities.map(entity => h('span', { key: entity.value, className: 'bw-badge bw-entity', title: entity.type }, `${entity.type} · ${entity.value}`))) : null, h('dl', { className: 'bw-definition' }, h('dt', null, t('会话', 'Session')), h('dd', { className: 'bw-code' }, entry.sessionId || '—'), h('dt', null, t('脱敏参数预览', 'Redacted args preview')), h('dd', { className: 'bw-code' }, entry.argsPreview || '—')), entry.error ? h('div', { className: 'bw-notice', role: 'alert', style: { marginTop: '8px' } }, entry.error) : null, h('details', { style: { marginTop: '8px' } }, h('summary', null, t('结果预览与原始记录', 'Result preview & raw record')), entry.resultPreview ? h('pre', { className: 'bw-json' }, entry.resultPreview) : null, h('pre', { className: 'bw-json' }, JSON.stringify(entry, null, 2)), Button(t('导出此记录', 'Export this record'), () => downloadJson(`${entry.originalName}-${entry.time}.json`, entry), { icon: 'download' }))) }))))
    }

    function BenchmarkV3({ data, report, refresh }) {
      const [selectedMode, setSelectedMode] = useState('G-domain-aware')
      const modeResult = useData(`benchmark/mode?mode=${encodeURIComponent(selectedMode)}`, refresh)
      const modes = Array.isArray(data.modes) ? data.modes : []
      const splitCounts = data.splitCounts || {}
      const langCounts = data.langCounts || {}
      const methodology = data.methodology || {}
      const fmtMetric = value => value == null || value === '' || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(3)
      const recall10Values = modes.map(mode => mode.frozen?.recall10).filter(value => value != null && Number.isFinite(Number(value))).map(Number)
      const bestRecall10 = recall10Values.length ? Math.max(...recall10Values) : null
      const rows = Array.isArray(modeResult.data?.rows) ? modeResult.data.rows : []
      const failureRows = rows.filter(row => row.zeroRecall === 1 || row.recall10 === 0)
      const visibleFailures = failureRows.slice(0, 50)
      return h('div', { className: 'bw-section', 'data-benchmark-version': 'v3' },
        h(Section, { title: t('v3 七模式消融概览', 'v3 seven-mode ablation overview') },
          h('div', { className: 'bw-grid bw-metrics' },
            h(Metric, { icon: 'file', value: fmtNumber(data.taskCount), label: t('任务总数', 'Total tasks'), note: t('v3 真实消融数据集', 'Real v3 ablation dataset') }),
            h(Metric, { icon: 'filter', value: `${fmtNumber(splitCounts.dev)} / ${fmtNumber(splitCounts.frozen)}`, label: t('dev / frozen 分布', 'dev / frozen split'), note: t('开发集 / 冻结集任务数', 'Development / frozen task counts') }),
            h(Metric, { icon: 'capabilities', value: `${fmtNumber(langCounts.en)} / ${fmtNumber(langCounts.zh)} / ${fmtNumber(langCounts.mixed)}`, label: 'EN / ZH / mixed', note: t('英文、中文与混合语言任务数', 'English, Chinese, and mixed-language task counts') }),
            h(Metric, { icon: 'clock', value: fmtDate(data.generatedAt), label: t('生成时间', 'Generated at'), note: t('v3 summary 生成时间', 'v3 summary generation time') })),
          h('div', { className: 'bw-notice' }, h('strong', null, t('语义索引', 'Semantic index')), h('p', null, data.semanticBuild?.note || t('未提供语义索引构建信息。', 'Semantic index build information was not provided.')), data.semanticBuild?.indexPath ? h('p', { className: 'bw-code bw-muted' }, data.semanticBuild.indexPath) : null)),
        h(Section, { title: t('七模式消融结果', 'Seven-mode ablation results') }, h('div', { className: 'bw-table-wrap' }, h('table', { className: 'bw-table' },
          h('thead', null, h('tr', null, [t('模式', 'Mode'), 'frozen Recall@5', 'frozen Recall@10', 'frozen MRR', 'frozen nDCG', t('overall 零召回率', 'Overall zero-recall rate'), t('overall 误推荐', 'Overall unsuitable in Top-K'), 'P50 (ms)', 'P95 (ms)'].map(label => h('th', { key: label }, label)))),
          h('tbody', null, modes.map(mode => {
            const isBest = bestRecall10 !== null && mode.frozen?.recall10 != null && Number(mode.frozen.recall10) === bestRecall10
            return h('tr', { key: mode.mode },
              h('td', { 'data-label': t('模式', 'Mode') }, h('div', { className: 'bw-chips' }, h('strong', null, mode.mode), isBest ? Badge(t('最优', 'Best'), 'verified') : null)),
              h('td', { 'data-label': 'frozen Recall@5' }, fmtMetric(mode.frozen?.recall5)),
              h('td', { 'data-label': 'frozen Recall@10' }, isBest ? h('strong', null, fmtMetric(mode.frozen?.recall10)) : fmtMetric(mode.frozen?.recall10)),
              h('td', { 'data-label': 'frozen MRR' }, fmtMetric(mode.frozen?.mrr)),
              h('td', { 'data-label': 'frozen nDCG' }, fmtMetric(mode.frozen?.ndcg)),
              h('td', { 'data-label': t('overall 零召回率', 'Overall zero-recall rate') }, fmtMetric(mode.overall?.zeroRecallRate)),
              h('td', { 'data-label': t('overall 误推荐', 'Overall unsuitable in Top-K') }, fmtMetric(mode.overall?.unsuitableInTopK)),
              h('td', { 'data-label': 'P50 (ms)' }, fmtMetric(mode.overall?.latencyP50)),
              h('td', { 'data-label': 'P95 (ms)' }, fmtMetric(mode.overall?.latencyP95)))
          }))))),
        h(Section, { title: t('中英分组 frozen Recall@10', 'Language-group frozen Recall@10') }, h('div', { className: 'bw-table-wrap' }, h('table', { className: 'bw-table' },
          h('thead', null, h('tr', null, [t('模式', 'Mode'), 'EN', 'ZH', 'mixed'].map(label => h('th', { key: label }, label)))),
          h('tbody', null, modes.map(mode => h('tr', { key: mode.mode },
            h('td', { 'data-label': t('模式', 'Mode') }, mode.mode),
            h('td', { 'data-label': 'EN' }, fmtMetric(mode.byLang?.en?.recall10)),
            h('td', { 'data-label': 'ZH' }, fmtMetric(mode.byLang?.zh?.recall10)),
            h('td', { 'data-label': 'mixed' }, fmtMetric(mode.byLang?.mixed?.recall10)))))))),
        h(Section, { title: t('失败案例下钻', 'Failure-case drilldown') },
          h('div', { className: 'bw-toolbar' }, h('label', { className: 'bw-field', style: { width: 'min(300px, 100%)', maxWidth: '100%' } }, h('span', { className: 'bw-field-label' }, t('选择模式', 'Select mode')), h('select', { className: 'bw-select', value: selectedMode, onChange: event => setSelectedMode(event.target.value), 'aria-label': t('失败案例模式', 'Failure-case mode') }, modes.map(mode => h('option', { key: mode.mode, value: mode.mode }, mode.mode))))),
          modeResult.data ? h('p', { className: 'bw-muted' }, `${t('失败案例总数', 'Total failure cases')}: ${failureRows.length} · ${t('当前显示', 'Showing')}: ${visibleFailures.length}${failureRows.length > 50 ? t('（最多 50 行）', ' (maximum 50 rows)') : ''}`) : null,
          h(StateCard, { pending: modeResult.pending, error: modeResult.error, retry: modeResult.retry, empty: !modeResult.pending && !failureRows.length && t('该模式无零召回案例', 'This mode has no zero-recall cases') }, visibleFailures.length ? h('div', { className: 'bw-table-wrap' }, h('table', { className: 'bw-table' },
            h('thead', null, h('tr', null, [t('题号', 'Task ID'), t('语言', 'Language'), t('数据集', 'Split'), t('失败说明', 'Failure explanation')].map(label => h('th', { key: label }, label)))),
            h('tbody', null, visibleFailures.map((row, index) => h('tr', { key: `${row.id}-${row.split}-${index}` },
              h('td', { 'data-label': t('题号', 'Task ID') }, h('span', { className: 'bw-code' }, row.id)),
              h('td', { 'data-label': t('语言', 'Language') }, row.lang || '—'),
              h('td', { 'data-label': t('数据集', 'Split') }, row.split || '—'),
              h('td', { 'data-label': t('失败说明', 'Failure explanation') }, row.zeroRecall === 1 ? t('零召回：Top-K 结果未命中相关工具。', 'Zero recall: no relevant tool appeared in the Top-K results.') : t('Recall@10 为 0：前 10 个结果未命中相关工具。', 'Recall@10 is zero: no relevant tool appeared in the top 10 results.'))))))) : null)),
        h(Section, { title: t('方法学说明', 'Methodology') }, h('div', { className: 'bw-grid bw-three' },
          h('article', { className: 'bw-card' }, h('h3', null, t('相关性判定', 'Relevance')), h('p', { className: 'bw-muted', style: { marginTop: '7px', overflowWrap: 'anywhere' } }, methodology.relevance || '—')),
          h('article', { className: 'bw-card' }, h('h3', null, t('真实模型', 'Real model')), h('p', { className: 'bw-muted', style: { marginTop: '7px', overflowWrap: 'anywhere' } }, methodology.realModel || '—')),
          h('article', { className: 'bw-card' }, h('h3', null, t('Token 成本', 'Token cost')), h('p', { className: 'bw-muted', style: { marginTop: '7px', overflowWrap: 'anywhere' } }, methodology.tokenCost || '—')))),
        h(Section, { title: t('原始报告', 'Raw report') }, h('pre', { className: 'bw-card bw-report bw-code' }, report || '—')))
    }

    function BenchmarkLab({ refresh }) {
      const benchmark = useData('benchmark', refresh)
      const overview = useData('overview', refresh)
      const summary = benchmark.data?.summary
      const v3 = benchmark.data?.v3
      const report = benchmark.data?.report || ''
      const modes = summary ? [
        { id: 'A', name: t('全量工具暴露', 'Full tool exposure'), bytes: summary.staticSizes?.A_full_exposure_bytes, tools: summary.staticSizes?.A_full_exposure_tools, status: t('静态精确测量', 'Exact static measurement'), note: t('完整工具定义', 'Complete tool definitions') },
        { id: 'B', name: 'ToolUniverse Compact', bytes: summary.staticSizes?.B_compact_bytes, tools: summary.staticSizes?.B_compact_tools, status: t('静态精确测量', 'Exact static measurement'), note: t('入口工具与真实 Server Instructions', 'Entry tools and real server instructions') },
        { id: 'C', name: 'DSH on-demand', bytes: summary.staticSizes?.C_directory_proxy_bytes, tools: null, status: t('目录代理近似', 'Directory-proxy approximation'), note: summary.staticSizes?.C_note },
        { id: 'D', name: 'BioWorkbench', bytes: summary.staticSizes?.D_bioworkbench_initial_bytes, tools: null, status: t('混合：精确 + 注明近似', 'Mixed: exact + labelled approximation'), note: summary.staticSizes?.D_entry_tools_bytes_approx != null ? `${t('入口工具描述字节为近似', 'Entry-tool description bytes are approximate')}: ${summary.staticSizes.D_entry_tools_bytes_approx}` : null },
      ] : []
      const failureLines = report.split('\n').filter(line => line.includes('✗'))
      return h('div', { className: 'bw-view', 'data-view': 'benchmark' },
        h(PageHead, { kicker: 'Evaluation laboratory / 08', title: t('Benchmark Lab', 'Benchmark Lab'), description: t('只读取 benchmark/results 的真实结果。字节、Token、近似测量和未运行实验严格区分。', 'Reads only real benchmark/results data. Bytes, tokens, approximations, and unrun experiments remain explicitly distinct.') }, h('div', { className: 'bw-actions' }, Button(t('原始结果 JSON', 'Raw results JSON'), () => downloadJson('bioworkbench-benchmark-summary.json', summary), { icon: 'download', disabled: !summary }), Button(t('原始报告', 'Raw report'), () => { const blob = new Blob([report], { type: 'text/markdown' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'bioworkbench-benchmark-report.md'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }, { icon: 'file', disabled: !report }))),
        v3 ? h(BenchmarkV3, { data: v3, report, refresh }) : h(StateCard, { pending: benchmark.pending, error: benchmark.error, retry: benchmark.retry, empty: !benchmark.pending && !summary && t('尚未生成 Benchmark 结果。本页不会填入演示数据。', 'No benchmark results have been generated. This page never inserts demo data.') }, summary ? h('div', { className: 'bw-section' },
          h('div', { className: 'bw-grid bw-metrics' }, h(Metric, { icon: 'file', value: fmtNumber(summary.taskCount), label: t('数据集任务数', 'Dataset tasks'), note: t('覆盖目录中的真实研究问题', 'Research questions in the evaluation dataset') }), h(Metric, { icon: 'search', value: summary.K ?? '—', label: 'K / recall@K', note: t('检索截断位置', 'Retrieval cutoff') }), h(Metric, { icon: 'clock', value: fmtDate(summary.generatedAt), label: t('生成时间', 'Generated at'), note: versionText(overview.data?.backend?.serverVersion) || 'ToolUniverse' }), h(Metric, { icon: 'check', value: t('未测量', 'Not measured'), label: t('真实任务完成率', 'Real task completion'), note: t('静态检索实验不推断任务完成', 'Static retrieval does not imply task completion') })),
          h(Section, { title: t('实验配置与边界', 'Experiment configuration & limits') }, h('div', { className: 'bw-card' }, h('p', null, summary.staticSizes?.note), h('p', { className: 'bw-muted', style: { marginTop: '7px' } }, benchmark.data.note))),
          h(Section, { title: t('A / B / C / D 模式对比', 'Mode comparison A / B / C / D') }, h('div', { className: 'bw-benchmark-modes' }, modes.map(mode => h('div', { className: 'bw-card bw-mode', key: mode.id }, h('div', { className: 'bw-card-header' }, h('span', { className: 'bw-mode-letter' }, mode.id), Badge(mode.status, mode.id === 'C' ? 'requires-dependencies' : '')), h('h3', null, mode.name), h('strong', null, fmtBytes(mode.bytes)), h('small', { className: 'bw-muted' }, mode.tools != null ? `${fmtNumber(mode.tools)} ${t('工具', 'tools')}` : t('工具数未单独报告', 'Tool count not separately reported')), h('p', { className: 'bw-muted' }, mode.note))))),
          h('div', { className: 'bw-notice' }, t('上下文/Token 说明：此处数值为序列化字节，不是模型 Token，也不等于整段 Harness 会话成本。未报告的数据保持“未测量”。', 'Context/token note: these values are serialized bytes, not model tokens or total Harness session cost. Unreported data remains “not measured”.')),
          h(Section, { title: t('真实检索指标', 'Measured retrieval metrics') }, h('div', { className: 'bw-table-wrap' }, h('table', { className: 'bw-table' }, h('thead', null, h('tr', null, [t('模式', 'Mode'), 'recall@K', t('领域命中', 'Domain precision'), t('方法与证据', 'Method & evidence')].map(label => h('th', { key: label }, label)))), h('tbody', null, Object.entries(summary.routing || {}).map(([name, metrics]) => h('tr', { key: name }, h('td', { 'data-label': t('模式', 'Mode') }, name), h('td', { 'data-label': 'recall@K' }, metrics.recallAtK == null ? t('未运行', 'Not run') : `${(metrics.recallAtK * 100).toFixed(1)}%`), h('td', { 'data-label': t('领域命中', 'Domain precision') }, metrics.domainPrecision == null ? t('未测量', 'Not measured') : `${(metrics.domainPrecision * 100).toFixed(1)}%`), h('td', { 'data-label': t('方法与证据', 'Method & evidence') }, metrics.method || metrics.note || '—'))))))),
          h('div', { className: 'bw-notice', role: 'alert' }, h('strong', null, t('真实模型四模式对照未在此实验中运行', 'Four-mode real-model comparison was not run in this experiment')), h('p', null, summary.realModelExperiment)),
          h('div', { className: 'bw-grid bw-two' }, h(Section, { title: t('失败案例', 'Failure cases') }, h('div', { className: 'bw-card' }, failureLines.length ? failureLines.map((line, index) => h('p', { className: 'bw-code', key: index }, line)) : h('p', { className: 'bw-muted' }, t('报告中没有逐任务失败行；这不代表真实模型执行全部成功。', 'No per-task failure rows in the report; this does not imply all real-model executions succeeded.')))), h(Section, { title: t('实验局限', 'Limitations') }, h('div', { className: 'bw-card' }, h('ul', { style: { paddingInlineStart: '18px' } }, (summary.limitations || []).map((item, index) => h('li', { key: index }, item)))))),
          h(Section, { title: t('原始报告', 'Raw report') }, h('pre', { className: 'bw-card bw-report bw-code' }, report))) : null))
    }

    function SettingsView({ refresh }) {
      const backend = useData('backend', refresh)
      const settings = useData('settings', refresh)
      const overview = useData('overview', refresh)
      const [command, setCommand] = useState('')
      const [args, setArgs] = useState('')
      const [config, setConfig] = useState({ candidateLimit: 10, loadBudget: 10, logging: true, autoConnect: false })
      const [state, setState] = useState(null)
      useEffect(() => { if (backend.data?.config) { setCommand(backend.data.config.command || ''); setArgs((backend.data.config.args || []).join(' ')) } }, [backend.data])
      useEffect(() => { if (settings.data) setConfig({ candidateLimit: settings.data.candidateLimit, loadBudget: settings.data.loadBudget, logging: settings.data.logging, autoConnect: settings.data.autoConnect }) }, [settings.data])
      const saveBackend = async () => { setState({ pending: true }); try { await post('backend', { command, args: args.split(/\s+/).filter(Boolean) }); setState({ notice: t('后端配置已保存。请测试连接确认实际状态。', 'Backend configuration saved. Test the connection to confirm actual state.') }); backend.retry(); overview.retry() } catch (error) { setState({ error }) } }
      const test = async () => { setState({ pending: true }); try { const result = await post('backend-test', {}); setState({ test: result }); backend.retry(); overview.retry() } catch (error) { setState({ error }) } }
      const saveSettings = async () => { setState({ pending: true }); try { const result = await post('settings', { ...config, candidateLimit: Number(config.candidateLimit), loadBudget: Number(config.loadBudget) }); setConfig(result); setState({ notice: t('工作台设置已保存并应用。', 'Workbench settings saved and applied.') }); settings.retry(); overview.retry() } catch (error) { setState({ error }) } }
      const catalog = overview.data?.catalog
      return h('div', { className: 'bw-view', 'data-view': 'settings' },
        h(PageHead, { kicker: 'Backend & catalog / 09', title: t('后端与目录设置', 'Backend & catalog settings'), description: t('管理本机 ToolUniverse 连接、检索预算与日志。密钥只从后端环境读取，不在此收集。', 'Manage the local ToolUniverse connection, discovery budgets, and logs. Keys are read only from the backend environment, never collected here.') }),
        h('div', { className: 'bw-settings-grid' }, h('section', { className: 'bw-card bw-form' }, h('div', { className: 'bw-card-header' }, h('h2', null, t('后端连接', 'Backend connection')), h(StatusDot, { state: backend.data?.state || 'unknown', label: backend.data?.state || t('读取中', 'Loading') })), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('后端命令', 'Backend command')), h('input', { className: 'bw-input bw-code', value: command, onChange: e => setCommand(e.target.value), spellCheck: false })), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('参数（空格分隔）', 'Arguments (space separated)')), h('input', { className: 'bw-input bw-code', value: args, onChange: e => setArgs(e.target.value), spellCheck: false })), h('div', { className: 'bw-actions' }, Button(t('保存后端', 'Save backend'), saveBackend, { className: 'bw-btn bw-primary', disabled: state?.pending }), Button(t('测试真实连接', 'Test real connection'), test, { icon: 'refresh', disabled: state?.pending })), backend.data?.lastError ? h('div', { className: 'bw-notice', role: 'alert' }, backend.data.lastError) : null, state?.test ? h('div', { className: 'bw-notice', role: state.test.ok ? 'status' : 'alert' }, h('strong', null, state.test.ok ? t('连接成功', 'Connection succeeded') : t('连接失败', 'Connection failed')), h('p', null, state.test.ok ? `${versionText(state.test.serverVersion)} · ${(state.test.compactTools || []).join(', ')}` : state.test.error)) : null),
          h('section', { className: 'bw-card bw-form' }, h('h2', null, t('发现与加载', 'Discovery & loading')), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('默认候选数量', 'Default candidate limit')), h('input', { className: 'bw-input', type: 'number', min: 1, max: 100, value: config.candidateLimit, onChange: e => setConfig({ ...config, candidateLimit: e.target.value }) })), h('label', { className: 'bw-field' }, h('span', { className: 'bw-field-label' }, t('每会话加载预算', 'Per-session load budget')), h('input', { className: 'bw-input', type: 'number', min: 1, max: 200, value: config.loadBudget, onChange: e => setConfig({ ...config, loadBudget: e.target.value }) })), h('label', { className: 'bw-check' }, h('input', { type: 'checkbox', checked: Boolean(config.logging), onChange: e => setConfig({ ...config, logging: e.target.checked }) }), t('记录真实执行活动', 'Log real execution activity')), h('label', { className: 'bw-check' }, h('input', { type: 'checkbox', checked: Boolean(config.autoConnect), onChange: e => setConfig({ ...config, autoConnect: e.target.checked }) }), t('启动时自动连接后端', 'Auto-connect backend on startup')), Button(t('保存工作台设置', 'Save workbench settings'), saveSettings, { className: 'bw-btn bw-primary', disabled: state?.pending }))),
        h(StateCard, { pending: state?.pending, error: state?.error }), state?.notice ? h(Notice, { notice: { text: state.notice } }) : null,
        h('div', { className: 'bw-grid bw-two' }, h(Section, { title: t('目录版本与可用性', 'Catalog version & availability') }, h(StateCard, { pending: overview.pending, error: overview.error }, catalog ? h('div', { className: 'bw-card' }, h('dl', { className: 'bw-definition' }, h('dt', null, t('目录版本', 'Catalog version')), h('dd', { className: 'bw-code' }, overview.data.catalogVersion), h('dt', null, t('后端版本', 'Backend version')), h('dd', { className: 'bw-code' }, versionText(overview.data.backend.serverVersion) || t('尚未连接', 'Not connected')), h('dt', null, t('已收录', 'Catalogued')), h('dd', null, fmtNumber(catalog.total)), h('dt', null, t('目录可用', 'Catalog available')), h('dd', null, fmtNumber(catalog.available)), h('dt', null, t('分类覆盖', 'Classification coverage')), h('dd', null, `${(catalog.coverage * 100).toFixed(1)}% (${fmtNumber(catalog.classified)}/${fmtNumber(catalog.total)})`), h('dt', null, t('待分类', 'Unclassified')), h('dd', null, fmtNumber(catalog.unclassified)))) : null)),
          h(Section, { title: t('依赖与认证状态', 'Dependencies & authentication') }, h('div', { className: 'bw-card bw-section' }, h('div', null, h('h3', null, t('需要认证', 'Credentials required')), h('p', null, catalog ? `${fmtNumber(catalog.gated)} ${t('个目录工具声明需要密钥', 'catalog tools declare required API keys')}` : '—'), h('p', { className: 'bw-muted' }, t('认证状态不代表密钥已经配置；实际调用失败会原样显示。', 'This does not imply keys are configured; real execution failures remain visible.')), h('h3', null, t('可选依赖', 'Optional dependencies')), h('p', { className: 'bw-muted' }, t('未默认安装全部大型机器学习或 GPU 依赖。目录存在不等于依赖满足；逐项状态以后端诊断和真实执行为准。', 'Large ML/GPU dependencies are not all installed by default. Catalog presence does not imply dependency readiness; use backend diagnostics and real execution.')))),
        h(Section, { title: t('后端诊断说明', 'Backend diagnostic instructions') }, h('div', { className: 'bw-card' }, backend.data?.instructions ? h('pre', { className: 'bw-json', style: { maxHeight: '280px' } }, backend.data.instructions) : h(StateCard, { pending: backend.pending, error: backend.error, empty: t('后端尚未提供诊断说明。', 'No backend diagnostic instructions available.') }))),
        h('p', { className: 'bw-muted' }, t('安全提示：不要把 API Key、患者信息或未授权样本数据粘贴到命令参数、对话或导出文件。', 'Security: never paste API keys, patient data, or unauthorized sample data into command arguments, chat, or exports.')))))
    }

    const Navigation = [
      ['dashboard', ['科研工作台', 'Dashboard']], ['capabilities', ['能力生态', 'Capabilities']], ['graph', ['能力图谱', 'Graph']], ['toolbox', ['会话工具箱', 'Toolbox']], ['playground', ['工具实验台', 'Playground']], ['studio', ['研究工作室', 'Studio']], ['evidence', ['证据与活动', 'Evidence']], ['benchmark', ['Benchmark Lab', 'Benchmark Lab']], ['settings', ['后端设置', 'Settings']],
    ]
    function Workbench(props) {
      const [view, setView] = useState('dashboard')
      const [initial, setInitial] = useState({})
      const [session, setSession] = useState(props.sessionId || props.getSession?.() || 'global')
      const [revision, setRevision] = useState(0)
      const [discovery, setDiscovery] = useState(null)
      const [traces, setTraces] = useState([])
      const contentRef = useRef(null)
      const agents = useData('agents', revision)
      const overview = useData('overview', revision)
      const refresh = useCallback(() => setRevision(value => value + 1), [])
      const recordTrace = useCallback((type, detail) => setTraces(previous => [...previous.slice(-79), { id: `trace-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, time: new Date().toISOString(), type, detail }]), [])
      const operations = useSessionOperations(session, recordTrace, refresh)
      const navigate = useCallback((next, params = {}) => { setView(next); setInitial({ ...params, nonce: Date.now() }); requestAnimationFrame(() => contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })) }, [])
      useEffect(() => {
        const listener = event => { const detail = event.detail || {}; if (detail.session) setSession(detail.session); if (detail.view) navigate(detail.view, detail.params || {}) }
        window.addEventListener(navEvent, listener)
        return () => window.removeEventListener(navEvent, listener)
      }, [navigate])
      useEffect(() => { operations.setOperation(null) }, [session, view])
      useEffect(() => { if (!props.sessionId && session === 'global' && agents.data?.sessions?.length) setSession(agents.data.sessions[0]) }, [agents.data, props.sessionId, session])
      const insertDraft = text => props.insertDraft?.(session, text) || false
      const common = { session, navigate, initial, onLoad: operations.load, onUnload: operations.unload, operation: operations.operation, refresh: revision, recordTrace }
      let content
      if (view === 'dashboard') content = h(Dashboard, { ...common, discovery, setDiscovery })
      else if (view === 'capabilities') content = h(Capabilities, common)
      else if (view === 'graph') content = h(CapabilityGraph, common)
      else if (view === 'toolbox') content = h(Toolbox, { ...common, discovery, setDiscovery })
      else if (view === 'playground') content = h(Playground, common)
      else if (view === 'studio') content = h(Studio, { ...common, insertDraft })
      else if (view === 'evidence') content = h(Evidence, { ...common, traces })
      else if (view === 'benchmark') content = h(BenchmarkLab, common)
      else content = h(SettingsView, common)
      const sessions = agents.data?.sessions || []
      return h('div', { className: 'bw', 'data-bw-ready': 'true' }, style(), h('div', { className: 'bw-shell' },
        h('nav', { className: 'bw-nav', 'aria-label': t('BioWorkbench 主导航', 'BioWorkbench primary navigation') }, h('div', { className: 'bw-brand' }, h('span', { className: 'bw-brand-mark' }, h(BrandGlyph, { size: 18 })), h('div', null, h('div', { className: 'bw-brand-name' }, 'BioWorkbench'), h('div', { className: 'bw-edition' }, 'Discovery · v0.3'))), h('div', { className: 'bw-navlist', role: 'list' }, Navigation.map(([key, labels]) => h('button', { key, type: 'button', className: 'bw-navitem', 'data-bw-nav': key, 'aria-current': view === key ? 'page' : undefined, title: t(...labels), onClick: () => navigate(key) }, h(Icon, { name: key, size: 16 }), h('span', null, t(...labels))))), h('div', { className: 'bw-navfoot' }, h('p', { className: 'bw-edition' }, 'ToolUniverse'), h('p', { className: 'bw-muted bw-small' }, t('真实目录 · 真实调用 · 可追溯证据', 'Real catalog · real calls · traceable evidence')))),
        h('main', { className: 'bw-main' }, h('header', { className: 'bw-topbar' }, h('div', { className: 'bw-session' }, h('span', { className: 'bw-session-label' }, t('当前会话', 'Session')), h('select', { className: 'bw-select', value: session, onChange: event => setSession(event.target.value), 'aria-label': t('当前研究会话', 'Current research session') }, !sessions.includes(session) ? h('option', { value: session }, `${session} (${t('无活动 Agent', 'no live agent')})`) : null, sessions.map(item => h('option', { key: item, value: item }, item))), h(StatusDot, { state: sessions.includes(session) ? 'connected' : 'error', label: sessions.includes(session) ? t('Agent 在线', 'Agent live') : t('Agent 离线', 'Agent offline') })), h('div', { className: 'bw-topactions' }, h('span', { className: 'bw-session-caption' }, h(StatusDot, { state: overview.data?.backend?.state || 'unknown', label: overview.data?.backend?.state === 'connected' ? versionText(overview.data.backend.serverVersion) : t('后端未连接', 'Backend disconnected') })), !props.root ? Button(t('完整工作台', 'Full workbench'), () => props.openMain?.(session, view), { icon: 'expand' }) : null, IconButton('refresh', t('刷新当前工作台', 'Refresh workbench'), refresh))), h('div', { className: 'bw-content', ref: contentRef }, content)), h(FloatingOperation, { operation: operations.operation, onClose: () => operations.setOperation(null) })))
    }

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'sessions', 'conversation', 'layout'],
      apply(ctx) {
        const resolveSession = requested => {
          if (requested) return requested
          try {
            const snapshot = ctx.sessions.list?.getSnapshot?.()
            return snapshot?.currentId || snapshot?.selectedId || snapshot?.activeId || snapshot?.current?.id || snapshot?.selected?.id || 'global'
          } catch { return 'global' }
        }
        const insertDraft = (sessionId, text) => {
          try {
            const binding = ctx.sessions.binding(sessionId)
            return Boolean(binding && ctx.conversation.input.requestDraftInitialization(binding, { prompt: text, whenDraftExists: 'append' }) === 'applied')
          } catch { return false }
        }
        const openMain = (sessionId, view) => {
          window.dispatchEvent(new CustomEvent(navEvent, { detail: { session: sessionId, view } }))
          ctx.layout.selectPanel('bioworkbench')
        }
        const common = sessionId => ({ sessionId, getSession: resolveSession, insertDraft, openMain })
        ctx.effect(() => ctx.slots.register({ name: 'main', key: 'bioworkbench', inject: () => ({ ...common(), root: true }) }, Workbench), 'bw: main')
        ctx.effect(() => ctx.slots.inject(seat, () => ctx.slots.register({ name: seat, key: id, inject: common }, Workbench)), 'bw: sidebar')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id, kind: id, title,
          guide: [{ id: `${id}:entry`, order: 32, title, icon: BrandGlyph, description: () => t('打开九视图生物医学科研工作台', 'Open the nine-view biomedical research workbench'), action: () => openMain(resolveSession(), 'dashboard') }],
        }), 'bw: tab')
      },
    }
  },
})
