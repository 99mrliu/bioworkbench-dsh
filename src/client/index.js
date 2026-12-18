// BioWorkbench Web Client — classic script loaded by DSH __ModuleLoader__ (see bioos-dsh precedent).
window.__ModuleLoader__.load({
  id: 'bioworkbench-dsh',
  factory(require) {
    const { createElement: h, useEffect, useState, useCallback } = require('react')
    const id = 'bioworkbench-dsh'
    const seat = 'sidebar.right.pane.tab'
    const zh = /^zh\b/i.test(navigator.language)
    const t = (cn, en) => zh ? cn : en
    const title = () => 'BioWorkbench'

    const css = `
      .bw{--bw-line:color-mix(in srgb,currentColor 16%,transparent);--bw-tint:color-mix(in srgb,currentColor 6%,transparent);--bw-brand:#2f8f6f;color:inherit;font:inherit}
      .bw-panel{height:100%;overflow:auto;box-sizing:border-box;padding:16px max(12px,4%);container-type:inline-size}
      .bw *{box-sizing:border-box}
      .bw h1,.bw h2,.bw h3,.bw p{margin:0}
      .bw h1{font-size:22px;font-weight:650;letter-spacing:-.03em}
      .bw h2{font-size:14px;font-weight:650;margin:14px 0 8px}
      .bw .bw-kicker{font:600 10px/1.3 ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;opacity:.66;margin-bottom:6px}
      .bw .bw-muted{font-size:11px;opacity:.72;line-height:1.5}
      .bw .bw-header{padding:6px 0 12px;border-bottom:1px solid var(--bw-line)}
      .bw button,.bw input,.bw select{font:inherit;color:inherit}
      .bw button{cursor:pointer}
      .bw button:disabled{cursor:wait;opacity:.55}
      .bw .bw-btn,.bw .bw-input,.bw select{background:var(--bw-tint);border:1px solid var(--bw-line);border-radius:8px;padding:6px 9px;font-size:12px;min-width:0}
      .bw .bw-btn{white-space:nowrap}
      .bw .bw-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 12%,transparent)}
      .bw .bw-primary{background:var(--bw-brand);color:#fff;border-color:transparent}
      .bw .bw-primary:hover:not(:disabled){background:#37a37e}
      .bw .bw-input{width:100%}
      .bw .bw-tabs{display:flex;gap:3px;margin:10px 0 12px;padding:3px;border-radius:10px;background:var(--bw-tint);flex-wrap:wrap}
      .bw .bw-tabs button{flex:1;padding:6px 4px;border:1px solid transparent;border-radius:7px;background:none;font-size:11.5px;white-space:nowrap}
      .bw .bw-tabs button[aria-pressed=true]{background:color-mix(in srgb,currentColor 10%,transparent);border-color:var(--bw-line);font-weight:650}
      .bw .bw-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:9px;margin:10px 0}
      .bw .bw-card{padding:11px;border:1px solid var(--bw-line);border-radius:11px;background:var(--bw-tint)}
      .bw .bw-card b{display:block;font-size:21px;font-weight:650;line-height:1.1}
      .bw .bw-card span{font-size:10.5px;opacity:.72}
      .bw .bw-chips{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
      .bw .bw-chip{font:600 10.5px/1.2 ui-monospace,monospace;background:var(--bw-tint);border:1px solid var(--bw-line);border-radius:6px;padding:4px 7px;cursor:pointer}
      .bw .bw-chip[aria-pressed=true]{background:var(--bw-brand);color:#fff;border-color:transparent}
      .bw .bw-list{list-style:none;padding:0;margin:0;display:grid;gap:6px}
      .bw .bw-record{padding:9px 11px;border:1px solid var(--bw-line);border-radius:9px;overflow-wrap:anywhere}
      .bw .bw-record strong{font-size:12.5px}
      .bw .bw-tag{font:600 9.5px/1.2 ui-monospace,monospace;background:var(--bw-tint);border:1px solid var(--bw-line);border-radius:5px;padding:2px 5px;margin-inline-start:5px}
      .bw .bw-tag.gated{color:#c0392b;border-color:#c0392b55}
      .bw .bw-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .bw .bw-actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
      .bw .bw-status{padding:12px;border:1px dashed var(--bw-line);border-radius:10px;font-size:12px;line-height:1.6}
      .bw .bw-result{font:11px/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:16em;overflow:auto;background:var(--bw-tint);border-radius:8px;padding:8px;margin-top:6px}
      .bw .bw-form{display:grid;gap:10px;padding:12px;border:1px solid var(--bw-line);border-radius:11px;background:var(--bw-tint);margin:10px 0}
      .bw .bw-form label{display:grid;gap:4px;font-size:12px;font-weight:600}
      .bw .bw-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:6px}
      .bw .bw-ok{background:#2f8f6f}.bw .bw-err{background:#c0392b}.bw .bw-idle{background:#999}
      .bw table{width:100%;border-collapse:collapse;font-size:11.5px}
      .bw th,.bw td{text-align:start;padding:5px 6px;border-bottom:1px solid var(--bw-line);overflow-wrap:anywhere}
      .bw .bw-toolbar{display:flex;gap:7px;align-items:center;margin:10px 0;flex-wrap:wrap}
    `
    const style = () => h('style', null, css)
    const btn = (label, onClick, opts = {}) => h('button', { type: 'button', className: 'bw-btn', onClick, ...opts }, label)
    const dot = (state) => h('span', { className: `bw-dot ${state === 'connected' ? 'bw-ok' : state === 'error' ? 'bw-err' : 'bw-idle'}` })

    async function request(endpoint, signal, options = {}) {
      const response = await fetch(`/api/bioworkbench/${endpoint}`, {
        ...options, signal, credentials: 'same-origin',
        headers: { 'x-bioworkbench': '1', ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers },
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || `HTTP ${response.status}`)
      return data
    }
    const post = (endpoint, body) => request(endpoint, undefined, { method: 'POST', body: JSON.stringify(body) })

    function useData(endpoint, revision = 0) {
      const [state, setState] = useState({})
      useEffect(() => {
        if (!endpoint) return
        const controller = new AbortController()
        request(endpoint, controller.signal).then(
          data => { if (!controller.signal.aborted) setState({ endpoint, revision, data }) },
          error => { if (!controller.signal.aborted) setState({ endpoint, revision, error }) },
        )
        return () => controller.abort()
      }, [endpoint, revision])
      return state.endpoint === endpoint && state.revision === revision ? state : { pending: Boolean(endpoint) }
    }

    const errMsg = (e) => h('p', { className: 'bw-status', role: 'alert' }, String(e?.message ?? e))
    const loading = () => h('p', { className: 'bw-status', role: 'status' }, t('加载中…', 'Loading…'))

    function Overview({ revision, bump }) {
      const { data, error, pending } = useData('overview', revision)
      const [test, setTest] = useState(null)
      if (error) return errMsg(error)
      if (pending || !data) return loading()
      const c = data.catalog
      const card = (value, label) => h('div', { className: 'bw-card' }, h('b', null, value), h('span', null, label))
      const runTest = async () => { setTest({ pending: true }); try { setTest({ data: await post('backend-test', {}) }) } catch (e) { setTest({ error: e }) } }
      return h('div', null,
        h('div', { className: 'bw-row' }, h('h2', null, t('工作台概览', 'Overview')), btn(t('刷新', 'Refresh'), bump)),
        h('div', { className: 'bw-cards' },
          card(c.total, t('工具目录', 'Catalog tools')),
          card(c.domains.length, t('科研领域', 'Domains')),
          card(`${(c.coverage * 100).toFixed(1)}%`, t('分类覆盖', 'Classified')),
          card(c.gated, t('需密钥', 'Need API key')),
          card(data.activityCount, t('调用记录', 'Executions')),
        ),
        h('p', { className: 'bw-muted' }, `${t('目录版本', 'Catalog version')}: ${data.catalogVersion}`),
        h('div', { className: 'bw-status' },
          h('div', null, dot(data.backend.state), `${t('后端', 'Backend')}: ${data.backend.state} · ${data.backend.command} ${data.backend.args.join(' ')}`),
          data.backend.lastError ? h('div', { className: 'bw-muted' }, data.backend.lastError) : null,
          h('div', { className: 'bw-actions' }, btn(t('测试连接', 'Test connection'), runTest, { className: 'bw-btn bw-primary' })),
          test?.pending ? loading() : null,
          test?.data ? h('div', { className: 'bw-muted' }, test.data.ok ? `${t('连接成功', 'Connected')}: ${(test.data.compactTools || []).join(', ')}` : `${t('连接失败', 'Failed')}: ${test.data.error}`) : null,
          test?.error ? errMsg(test.error) : null,
        ),
        h('h2', null, t('领域分布', 'Domain distribution')),
        h('div', { className: 'bw-chips' }, c.domains.map((d) => h('span', { key: d.id, className: 'bw-chip', style: { cursor: 'default' } }, `${d.id} · ${d.count}`))),
      )
    }

    function Explorer({ session, revision, bump }) {
      const [q, setQ] = useState('')
      const [domain, setDomain] = useState([])
      const [offset, setOffset] = useState(0)
      const [selected, setSelected] = useState(null)
      const [loadState, setLoadState] = useState(null)
      const domains = useData('domains', revision)
      const params = new URLSearchParams({ q, limit: '20', offset: String(offset) })
      domain.forEach(d => params.append('domain', d))
      const tools = useData(`tools?${params.toString()}`, revision + offset + q + domain.join(','))
      const detail = useData(selected ? `tool?name=${encodeURIComponent(selected)}` : null, revision)
      const toggleDomain = (d) => { setOffset(0); setDomain(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]) }
      const load = async (name) => { setLoadState({ pending: true }); try { setLoadState({ data: await post('load', { session, tools: [name] }) }); bump() } catch (e) { setLoadState({ error: e }) } }
      return h('div', null,
        h('h2', null, t('领域能力浏览', 'Domain Explorer')),
        h('input', { className: 'bw-input', placeholder: t('搜索工具…', 'Search tools…'), value: q, onChange: (e) => { setOffset(0); setQ(e.target.value) } }),
        domains.data ? h('div', { className: 'bw-chips' }, domains.data.domains.map((d) => h('button', { key: d.id, type: 'button', className: 'bw-chip', 'aria-pressed': domain.includes(d.id), onClick: () => toggleDomain(d.id) }, `${zh ? d.zh : d.en} · ${d.count}`))) : null,
        tools.error ? errMsg(tools.error) : null,
        tools.pending ? loading() : null,
        tools.data ? h('div', null,
          h('p', { className: 'bw-muted' }, `${tools.data.total} ${t('个匹配', 'matches')}`),
          h('ul', { className: 'bw-list' }, tools.data.tools.map((tool) => h('li', { key: tool.name, className: 'bw-record' },
            h('div', { className: 'bw-row' }, h('strong', null, tool.name), tool.gated ? h('span', { className: 'bw-tag gated' }, 'key') : null),
            h('p', { className: 'bw-muted' }, tool.description),
            h('div', null, tool.domains.map((d) => h('span', { key: d, className: 'bw-tag' }, d))),
            h('div', { className: 'bw-actions' },
              btn(t('详情', 'Details'), () => setSelected(selected === tool.name ? null : tool.name)),
              btn(t('加载到会话', 'Load'), () => load(tool.name), { className: 'bw-btn bw-primary' })),
          ))),
          h('div', { className: 'bw-toolbar' },
            btn(t('上一页', 'Prev'), () => setOffset(Math.max(0, offset - 20)), { disabled: offset === 0 }),
            btn(t('下一页', 'Next'), () => setOffset(offset + 20), { disabled: offset + 20 >= tools.data.total })),
        ) : null,
        loadState?.pending ? loading() : null,
        loadState?.data ? h('p', { className: 'bw-muted' }, `${t('已加载', 'Loaded')}: ${loadState.data.loaded.join(', ') || t('无', 'none')}${loadState.data.failed.length ? ' · ' + t('失败', 'failed') + ': ' + loadState.data.failed.map((f) => f.name).join(', ') : ''}`) : null,
        loadState?.error ? errMsg(loadState.error) : null,
        selected && detail.data ? h('div', { className: 'bw-form' },
          h('h3', null, detail.data.name),
          h('p', { className: 'bw-muted' }, `${t('来源', 'Source')}: ${detail.data.category} · ${detail.data.source_file}`),
          h('p', { className: 'bw-muted' }, detail.data.description),
          detail.data.required_api_keys?.length ? h('p', { className: 'bw-muted' }, `${t('需密钥', 'Requires')}: ${detail.data.required_api_keys.join(', ')}`) : null,
          h('p', { className: 'bw-muted' }, t('参数 Schema', 'Parameter schema')),
          h('pre', { className: 'bw-result' }, JSON.stringify(detail.data.schema?.parameter ?? {}, null, 2)),
        ) : null,
      )
    }

    function Toolbox({ session, revision, bump }) {
      const loaded = useData(`loaded?session=${encodeURIComponent(session)}`, revision)
      const [task, setTask] = useState('')
      const [candidates, setCandidates] = useState(null)
      const [busy, setBusy] = useState(false)
      const find = async () => { setBusy(true); try { setCandidates({ data: await request(`search?task=${encodeURIComponent(task)}&limit=10`) }) } catch (e) { setCandidates({ error: e }) } finally { setBusy(false) } }
      const loadMany = async (names) => { setBusy(true); try { await post('load', { session, tools: names }); bump() } catch (e) { setCandidates({ error: e }) } finally { setBusy(false) } }
      const unload = async (name) => { try { await post('unload', { session, tools: [name] }); bump() } catch (e) { setCandidates({ error: e }) } }
      return h('div', null,
        h('h2', null, t('当前 Agent 工具箱', 'Agent Toolbox')),
        h('p', { className: 'bw-muted' }, `${t('会话', 'Session')}: ${session}`),
        h('div', { className: 'bw-toolbar' },
          h('input', { className: 'bw-input', placeholder: t('描述科研任务…', 'Describe a research task…'), value: task, onChange: (e) => setTask(e.target.value) }),
          btn(t('发现工具', 'Discover'), find, { className: 'bw-btn bw-primary', disabled: busy || !task })),
        busy ? loading() : null,
        candidates?.error ? errMsg(candidates.error) : null,
        candidates?.data ? h('div', null,
          h('p', { className: 'bw-muted' }, `${t('路由领域', 'Routed')}: ${candidates.data.domains.join(', ') || t('无', 'none')}${candidates.data.fallback ? ' · ' + t('全局回退', 'global fallback') : ''}`),
          h('ul', { className: 'bw-list' }, candidates.data.candidates.map((c) => h('li', { key: c.name, className: 'bw-record' },
            h('div', { className: 'bw-row' }, h('strong', null, c.name), c.gated ? h('span', { className: 'bw-tag gated' }, 'key') : null),
            h('p', { className: 'bw-muted' }, c.description),
            h('div', { className: 'bw-actions' }, btn(t('加载', 'Load'), () => loadMany([c.name]), { className: 'bw-btn bw-primary', disabled: busy }))))),
          candidates.data.candidates.length ? h('div', { className: 'bw-actions' }, btn(t('全部加载', 'Load all'), () => loadMany(candidates.data.candidates.map((c) => c.name)), { disabled: busy })) : null,
        ) : null,
        h('h2', null, t('已加载工具', 'Loaded tools')),
        loaded.error ? errMsg(loaded.error) : null,
        loaded.data ? (loaded.data.tools.length ? h('ul', { className: 'bw-list' }, loaded.data.tools.map((tool) => h('li', { key: tool.registeredName, className: 'bw-record' },
          h('div', { className: 'bw-row' }, h('strong', null, tool.originalName), btn(t('移除', 'Remove'), () => unload(tool.originalName))),
          h('div', null, tool.domains.map((d) => h('span', { key: d, className: 'bw-tag' }, d))),
          h('p', { className: 'bw-muted' }, `${t('注册名', 'Registered')}: ${tool.registeredName} · ${tool.loadedAt}`)))) :
          h('p', { className: 'bw-status' }, t('尚未加载工具。用上方发现或领域浏览加载。', 'No tools loaded. Discover above or load from Domain Explorer.'))) : loading(),
      )
    }

    function Activity({ revision, bump }) {
      const { data, error, pending } = useData('activity?limit=100', revision)
      if (error) return errMsg(error)
      if (pending || !data) return loading()
      return h('div', null,
        h('div', { className: 'bw-row' }, h('h2', null, t('执行记录', 'Activity')), btn(t('刷新', 'Refresh'), bump)),
        data.entries.length ? h('table', null,
          h('thead', null, h('tr', null, ['time', 'tool', 'source', 'status', 'ms'].map(c => h('th', { key: c }, c)))),
          h('tbody', null, data.entries.map((e) => h('tr', { key: e.id },
            h('td', null, e.time.slice(11, 19)),
            h('td', null, e.originalName),
            h('td', null, e.source),
            h('td', null, e.status === 'ok' ? '✓' : '✗'),
            h('td', null, e.durationMs))))) :
          h('p', { className: 'bw-status' }, t('暂无调用记录。加载并调用工具后在此显示。', 'No executions yet. Load and call a tool to see activity.')),
        data.entries.filter((e) => e.status !== 'ok').slice(0, 5).map((e) => h('div', { key: e.id, className: 'bw-record' }, h('strong', null, e.originalName), h('pre', { className: 'bw-result' }, e.error || e.resultPreview))),
      )
    }

    function Settings({ revision, bump }) {
      const backend = useData('backend', revision)
      const settings = useData('settings', revision)
      const [command, setCommand] = useState('')
      const [args, setArgs] = useState('')
      const [msg, setMsg] = useState(null)
      useEffect(() => { if (backend.data) { setCommand(backend.data.config.command); setArgs(backend.data.config.args.join(' ')) } }, [backend.data])
      const saveBackend = async () => { setMsg({ pending: true }); try { await post('backend', { command, args: args.split(/\s+/).filter(Boolean) }); bump(); setMsg({ ok: t('已保存', 'Saved') }) } catch (e) { setMsg({ error: e }) } }
      const saveSettings = async (patch) => { try { await post('settings', patch); bump() } catch (e) { setMsg({ error: e }) } }
      if (backend.error) return errMsg(backend.error)
      return h('div', null,
        h('h2', null, t('设置', 'Settings')),
        h('div', { className: 'bw-form' },
          h('label', null, t('后端命令', 'Backend command'), h('input', { className: 'bw-input', value: command, onChange: (e) => setCommand(e.target.value) })),
          h('label', null, t('参数（空格分隔）', 'Args (space separated)'), h('input', { className: 'bw-input', value: args, onChange: (e) => setArgs(e.target.value) })),
          h('div', { className: 'bw-actions' }, btn(t('保存后端', 'Save backend'), saveBackend, { className: 'bw-btn bw-primary' }), btn(t('测试连接', 'Test'), async () => { setMsg({ pending: true }); try { setMsg({ data: await post('backend-test', {}) }) } catch (e) { setMsg({ error: e }) } })),
          msg?.pending ? loading() : null,
          msg?.ok ? h('p', { className: 'bw-muted' }, msg.ok) : null,
          msg?.data ? h('p', { className: 'bw-muted' }, msg.data.ok ? t('连接成功', 'Connected') : `${t('失败', 'Failed')}: ${msg.data.error}`) : null,
          msg?.error ? errMsg(msg.error) : null,
        ),
        settings.data ? h('div', { className: 'bw-form' },
          h('label', null, t('默认候选数量', 'Default candidate limit'), h('input', { className: 'bw-input', type: 'number', defaultValue: settings.data.candidateLimit, onBlur: (e) => saveSettings({ candidateLimit: Number(e.target.value) }) })),
          h('label', null, t('每会话加载预算', 'Per-session load budget'), h('input', { className: 'bw-input', type: 'number', defaultValue: settings.data.loadBudget, onBlur: (e) => saveSettings({ loadBudget: Number(e.target.value) }) })),
          h('label', null, h('input', { type: 'checkbox', defaultChecked: settings.data.autoConnect, onChange: (e) => saveSettings({ autoConnect: e.target.checked }) }), t('启动时自动连接', 'Auto-connect on startup')),
          h('label', null, h('input', { type: 'checkbox', defaultChecked: settings.data.logging, onChange: (e) => saveSettings({ logging: e.target.checked }) }), t('记录执行活动', 'Log activity')),
        ) : loading(),
        h('p', { className: 'bw-muted' }, t('API Key 通过 ToolUniverse 后端环境配置，不在此粘贴。', 'API keys are configured in the ToolUniverse backend environment, not pasted here.')),
      )
    }

    function Workbench(props) {
      const session = props?.sessionId ?? 'global'
      const [tab, setTab] = useState('overview')
      const [revision, setRevision] = useState(0)
      const bump = useCallback(() => setRevision((r) => r + 1), [])
      const tabs = [
        ['overview', t('概览', 'Overview')],
        ['explorer', t('领域', 'Domains')],
        ['toolbox', t('工具箱', 'Toolbox')],
        ['activity', t('活动', 'Activity')],
        ['settings', t('设置', 'Settings')],
      ]
      return h('div', { className: 'bw' }, style(),
        h('div', { className: 'bw-panel' },
          h('div', { className: 'bw-header' }, h('div', { className: 'bw-kicker' }, 'ToolUniverse · DeepSeek Harness'), h('h1', null, 'BioWorkbench'), h('p', { className: 'bw-muted' }, t('领域感知型生物医学科研工具工作台', 'Domain-aware biomedical research tool workbench'))),
          h('div', { className: 'bw-tabs', role: 'tablist' }, tabs.map(([key, label]) => h('button', { key, type: 'button', role: 'tab', 'aria-pressed': tab === key, onClick: () => setTab(key) }, label))),
          tab === 'overview' ? h(Overview, { revision, bump }) : null,
          tab === 'explorer' ? h(Explorer, { session, revision, bump }) : null,
          tab === 'toolbox' ? h(Toolbox, { session, revision, bump }) : null,
          tab === 'activity' ? h(Activity, { revision, bump }) : null,
          tab === 'settings' ? h(Settings, { revision, bump }) : null,
        ))
    }

    const Glyph = ({ size = 16 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M8 1.5 13.5 4.75v6.5L8 14.5 2.5 11.25v-6.5Z', stroke: '#2f8f6f', strokeWidth: 1, strokeLinejoin: 'round' }),
      h('circle', { cx: 8, cy: 8, r: 2, stroke: '#2f8f6f', strokeWidth: 1 }))

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'sessions', 'conversation'],
      apply(ctx) {
        ctx.effect(() => ctx.slots.inject(seat, () => ctx.slots.register({ name: seat, key: id }, Workbench)), 'bioworkbench: sidebar')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id, kind: id, title,
          guide: [{ id: `${id}:entry`, order: 32, title, icon: Glyph, description: () => t('发现并加载生物医学科研工具', 'Discover and load biomedical research tools') }],
        }), 'bioworkbench: tab')
      },
    }
  },
})