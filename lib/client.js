/**
 * Approval dialog enhancement: next to Allow and Reject, offer "explain your
 * motive / leave a note".
 *
 * It takes over the `conversation.composer` chain seat for exactly the pending
 * approval interaction, renders the shipped approval card through the
 * `conversation.approval.card` factory (so warning copy, tool detail, keyboard
 * handling and answer policy stay untouched), and adds one extra row
 * underneath. Using that row sends a steering message to the waiting agent and
 * settles the pending request as rejected, so the model has to explain instead
 * of merely being blocked.
 */
window.__ModuleLoader__.load({
  id: 'dsh-approval-explain',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement

    const inject = ['slots', 'locale']

    const CSS = [
      '.dape-wrap{display:flex;flex-direction:column;width:100%}',
      '.dape-extra{box-sizing:border-box;width:100%;padding:0 calc(var(--dsh-composer-side-clearance, 12px) + 16px)}',
      '.dape-inner{box-sizing:border-box;width:100%;max-width:var(--dsh-chat-content-width, 100%);margin:0 auto}',
      '.dape-trigger{display:flex;align-items:center;gap:6px;width:100%;box-sizing:border-box;margin:2px 0 0;padding:6px 2px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:1.4;cursor:pointer;text-align:left;border-radius:8px}',
      '.dape-trigger:hover:not(:disabled){color:var(--dsw-alias-label-primary)}',
      '.dape-trigger:disabled{opacity:.45;cursor:default}',
      '.dape-dot{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;border:1px solid currentColor;font-size:10px;line-height:1;flex:0 0 auto}',
      '.dape-panel{box-sizing:border-box;width:100%;margin-top:6px;padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xl,12px);background:var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1))}',
      '.dape-title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px}',
      '.dape-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dape-note{box-sizing:border-box;width:100%;min-height:56px;max-height:160px;resize:vertical;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:inherit;padding:6px 8px;font:inherit;font-size:12.5px;line-height:1.5}',
      '.dape-note:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}',
      '.dape-meta{display:flex;justify-content:flex-end;align-items:center;gap:8px}',
      '.dape-count{color:var(--dsw-alias-label-secondary);font-size:11px}',
      '.dape-error{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px;white-space:pre-wrap}',
      '.dape-actions{display:flex;justify-content:flex-end;gap:8px}',
      '.dape-btn{padding:5px 12px;border-radius:8px;font:inherit;font-size:12.5px;line-height:1.4;cursor:pointer;background:transparent}',
      '.dape-btn:disabled{opacity:.5;cursor:default}',
      '.dape-btn-primary{border:1px solid var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}',
      '.dape-btn-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}',
      '.dape-btn-secondary{border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}',
      '.dape-btn-secondary:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}',
      '.dape-locked{opacity:.6;pointer-events:none}',
    ].join('')

    const NOTE_LIMIT = 2000

    const COPY = {
      zh: {
        trigger: '解释动机 / 加批注',
        panelTitle: '先让它解释（本次审批会按「拒绝」处理）',
        hint: '调用不会执行。请求发出后这一轮审批就以「拒绝」结束，agent 会说明动机后停下等你。',
        placeholder: '例如：为什么必须用这条命令？会影响哪些文件？',
        submit: '拒绝并请它说明',
        cancel: '取消',
        busy: '已发送，正在结束本次审批…',
        errorPrefix: '发送失败：',
        settled: '这个请求已经失效',
        alreadySettled: '解释请求已发出，但这次审批已被其他操作结算',
        noSession: '当前会话不可用，暂时无法发送',
        fallbackTitle: '工具 {tool} 请求执行',
        message: function (tool, reason, note) {
          const lines = []
          lines.push('[审批弹窗 · 请求解释] 我没有批准这次对工具 `' + tool + '` 的调用，请先不要执行，也不要直接重试它。')
          lines.push('')
          lines.push('请先用简短的话说明：')
          lines.push('1. 你为什么要做这一步，要解决什么问题；')
          lines.push('2. 这一步具体会改动什么、影响范围多大；')
          lines.push('3. 有没有更稳妥或范围更小的替代做法。')
          if (reason !== '') {
            lines.push('')
            lines.push('审批里给出的说明：' + reason)
          }
          if (note !== '') {
            lines.push('')
            lines.push('我的批注：' + note)
          }
          lines.push('')
          lines.push('说明之后请停下来等我的决定。')
          return lines.join('\n')
        },
      },
      en: {
        trigger: 'Explain / add a note',
        panelTitle: 'Ask it to explain (this approval will end as rejected)',
        hint: 'The call will not run. Once sent, this approval ends as rejected and the agent explains, then waits for you.',
        placeholder: 'e.g. why this command is needed, and which files it touches',
        submit: 'Reject and ask for explanation',
        cancel: 'Cancel',
        busy: 'Sent, closing this approval…',
        errorPrefix: 'Send failed: ',
        settled: 'This request is no longer answerable',
        alreadySettled: 'The explanation request was sent, but this approval had already been settled elsewhere',
        noSession: 'The current Session is unavailable, so nothing can be sent',
        fallbackTitle: 'Tool {tool} requests approval',
        message: function (tool, reason, note) {
          const lines = []
          lines.push('[Approval dialog · explain request] I did not approve this call to tool `' + tool + '`. Do not run it or retry it yet.')
          lines.push('')
          lines.push('Briefly explain:')
          lines.push('1. why you need this step and what problem it solves;')
          lines.push('2. what exactly it changes and how wide the impact is;')
          lines.push('3. whether a safer or smaller alternative exists.')
          if (reason !== '') {
            lines.push('')
            lines.push('Approval note: ' + reason)
          }
          if (note !== '') {
            lines.push('')
            lines.push('My note: ' + note)
          }
          lines.push('')
          lines.push('After explaining, stop and wait for my decision.')
          return lines.join('\n')
        },
      },
    }

    function activeLocale(ctx) {
      try {
        const snapshot = ctx.locale.getLocale()
        return snapshot && typeof snapshot.active === 'string' ? snapshot.active : 'en'
      } catch (error) {
        return 'en'
      }
    }

    function copyFor(ctx) {
      const locale = activeLocale(ctx).toLowerCase()
      return locale.indexOf('zh') === 0 ? COPY.zh : COPY.en
    }

    /** Resolve the caller-owned localized reason without the shipped locale face. */
    function resolveReason(ctx, approval) {
      const displayReason = approval.displayReason
      if (displayReason !== null && typeof displayReason === 'object') {
        const active = activeLocale(ctx)
        const candidates = [active, active.split('-')[0], 'en', 'zh']
        for (const key of candidates) {
          const value = displayReason[key]
          if (typeof value === 'string' && value !== '') return value
        }
        for (const key of Object.keys(displayReason)) {
          const value = displayReason[key]
          if (typeof value === 'string' && value !== '') return value
        }
      }
      return typeof approval.reason === 'string' && approval.reason !== '' ? approval.reason : undefined
    }

    /** Only tool approvals: a chain entry must not hijack another domain's prompt. */
    function isApprovalInteraction(pending) {
      return pending !== null
        && typeof pending === 'object'
        && pending.kind === 'approval'
        && typeof pending.key === 'string'
        && typeof pending.toolName === 'string'
        && typeof pending.answer === 'function'
    }

    function titleOf(ctx, approval) {
      const resolved = resolveReason(ctx, approval)
      if (resolved !== undefined) return resolved
      const toolName = typeof approval.toolName === 'string' ? approval.toolName : '?'
      return copyFor(ctx).fallbackTitle.replace('{tool}', toolName)
    }

    function answerableOf(approval) {
      try {
        return approval.answerable === true
      } catch (cause) {
        return false
      }
    }

    /**
     * Render the shipped approval card through its own factory. Returning null
     * lets the caller fall back to plain markup (and never breaks the seat).
     */
    function shippedCard(props) {
      const approval = props.matched
      if (typeof props.renderFactorySlot !== 'function') return null
      try {
        const input = {
          requestKey: approval.key,
          title: titleOf(props.ctx, approval),
          canAnswer: () => answerableOf(approval),
          onAllow: () => approval.answer('allowed-once'),
          onReject: () => approval.answer('rejected'),
        }
        if (approval.callId !== undefined) input.callId = approval.callId
        const rendered = props.renderFactorySlot('conversation.approval.card', input)
        return rendered === undefined ? null : rendered
      } catch (cause) {
        return null
      }
    }

    /** Minimal self-drawn card used only when the shipped factory is unavailable. */
    function plainCard(props) {
      const approval = props.matched
      const copy = copyFor(props.ctx)
      const answerable = () => answerableOf(approval)
      return h('div', { className: 'dape-extra' },
        h('div', { className: 'dape-inner' },
          h('div', { className: 'dape-panel' },
            h('div', { className: 'dape-title' }, titleOf(props.ctx, approval)),
            h('div', { className: 'dape-actions' },
              h('button', {
                type: 'button',
                className: 'dape-btn dape-btn-secondary',
                disabled: !answerable(),
                onClick: () => { void approval.answer('rejected') },
              }, copy === COPY.zh ? '拒绝' : 'Reject'),
              h('button', {
                type: 'button',
                className: 'dape-btn dape-btn-primary',
                disabled: !answerable(),
                onClick: () => { void approval.answer('allowed-once') },
              }, copy === COPY.zh ? '允许一次' : 'Allow once')
            )
          )
        )
      )
    }

    function sessionsOf(ctx) {
      try {
        if (ctx.sessions !== undefined && ctx.sessions !== null) return ctx.sessions
      } catch (error) {
        /* not injected; fall through to ctx.get */
      }
      try {
        return typeof ctx.get === 'function' ? ctx.get('sessions') : undefined
      } catch (error) {
        return undefined
      }
    }

    /** Borrow the live Session face for one id without extending its lifetime. */
    function sessionFaceOf(ctx, sessionId) {
      const sessions = sessionsOf(ctx)
      if (sessions === undefined || sessions === null || sessionId === undefined || sessionId === null) return null
      try {
        if (typeof sessions.binding === 'function') {
          const binding = sessions.binding(sessionId)
          if (binding !== undefined && binding !== null && binding.session) return binding.session
        }
        if (typeof sessions.scope === 'function' && typeof sessions.sessionOf === 'function') {
          const scope = sessions.scope(sessionId)
          if (scope !== undefined && scope !== null) {
            const face = sessions.sessionOf(scope)
            if (face !== undefined && face !== null) return face
          }
        }
      } catch (error) {
        /* an ended generation has no face */
      }
      return null
    }

    /** Send one steering message and wait for the Host to accept it. */
    function sendSteer(face, text, copy) {
      let sending
      try {
        sending = face.prompt([{ type: 'text', text: text }], 'steer')
      } catch (cause) {
        return Promise.reject(cause)
      }
      const timed = new Promise((resolve, reject) => {
        setTimeout(() => {
          reject(new Error(copy === COPY.zh ? '发送超时' : 'Send timed out'))
        }, 15000)
      })
      return Promise.race([sending, timed]).then((result) => {
        if (result !== null && typeof result === 'object' && result.ok === false) {
          const failure = result.error !== null && typeof result.error === 'object' ? result.error : {}
          throw new Error(typeof failure.message === 'string' && failure.message !== ''
            ? failure.message
            : (copy === COPY.zh ? 'Host 拒绝了这次发送' : 'The Host rejected the message'))
        }
        return undefined
      })
    }

    function errorMessage(cause) {
      return cause !== null && typeof cause === 'object' && typeof cause.message === 'string'
        ? cause.message
        : String(cause)
    }

    function ApprovalExplainPanel(props) {
      const ctx = props.ctx
      const approval = props.matched
      const copy = copyFor(ctx)
      const [open, setOpen] = React.useState(false)
      const [note, setNote] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)
      const alive = React.useRef(true)
      const triggerRef = React.useRef(null)
      const noteRef = React.useRef(null)

      React.useEffect(() => {
        alive.current = true
        return () => {
          alive.current = false
        }
      }, [])

      React.useEffect(() => {
        if (open && noteRef.current !== null) {
          try {
            noteRef.current.focus()
          } catch (cause) {
            /* an unfocusable host still leaves the panel usable */
          }
        }
      }, [open])

      const sessionId = props.sessionId !== undefined ? props.sessionId : approval.sessionId
      const face = sessionFaceOf(ctx, sessionId)
      const resolvedReason = resolveReason(ctx, approval)
      const toolName = typeof approval.toolName === 'string' ? approval.toolName : '?'
      const answerable = () => answerableOf(approval)
      let card = shippedCard(props)
      if (card === null) card = plainCard(props)

      const closePanel = () => {
        setOpen(false)
        const trigger = triggerRef.current
        if (trigger !== null) {
          try {
            trigger.focus()
          } catch (cause) {
            /* focus is a nicety */
          }
        }
      }

      const submit = () => {
        if (busy) return
        if (!answerable()) {
          setError(copy.settled)
          return
        }
        if (face === null) {
          setError(copy.noSession)
          return
        }
        setBusy(true)
        setError(null)
        const text = copy.message(toolName, resolvedReason === undefined ? '' : resolvedReason, note.trim())
        sendSteer(face, text, copy)
          .then(() => {
            if (!answerable()) {
              if (alive.current) {
                setBusy(false)
                setError(copy.alreadySettled)
              }
              return undefined
            }
            return approval.answer('rejected')
          })
          .catch((cause) => {
            if (!alive.current) return
            setBusy(false)
            setError(errorMessage(cause))
          })
      }

      const trigger = open || face === null
        ? null
        : h('button', {
            type: 'button',
            ref: triggerRef,
            className: 'dape-trigger',
            disabled: !answerable(),
            onClick: () => { setOpen(true) },
          },
          h('span', { 'aria-hidden': true, className: 'dape-dot' }, '?'),
          h('span', null, copy.trigger)
        )

      const panel = open
        ? h('div', { className: 'dape-panel' },
          h('div', { className: 'dape-title' }, copy.panelTitle),
          h('div', { className: 'dape-hint' }, copy.hint),
          note.length > 0 ? h('div', { className: 'dape-meta' },
            h('div', { className: 'dape-count' }, note.length + '/' + NOTE_LIMIT)
          ) : null,
          h('textarea', {
            ref: noteRef,
            className: 'dape-note',
            rows: 2,
            maxLength: NOTE_LIMIT,
            placeholder: copy.placeholder,
            value: note,
            disabled: busy,
            onChange: (event) => { setNote(event.target.value) },
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                if (!busy) closePanel()
              }
            },
          }),
          error === null ? null : h('div', { className: 'dape-error' }, error === copy.settled || error === copy.alreadySettled || error === copy.noSession
            ? error
            : copy.errorPrefix + error),
          h('div', { className: 'dape-actions' },
            h('button', {
              type: 'button',
              className: 'dape-btn dape-btn-primary',
              disabled: busy,
              onClick: submit,
            }, busy ? copy.busy : copy.submit),
            h('button', {
              type: 'button',
              className: 'dape-btn dape-btn-secondary',
              disabled: busy,
              onClick: closePanel,
            }, copy.cancel)
          )
        )
        : null

      return h('div', { className: 'dape-wrap' },
        h('style', { key: 'dape-style' }, CSS),
        h('div', {
          className: busy ? 'dape-locked' : undefined,
          onKeyDownCapture: busy
            ? (event) => { event.preventDefault(); event.stopPropagation() }
            : undefined,
        }, card),
        h('div', { className: 'dape-extra' },
          h('div', { className: 'dape-inner' }, trigger, panel)
        )
      )
    }

    /**
     * Keep a crash inside this contribution from blanking the composer: on any
     * render failure, fall back to the untouched shipped card.
     */
    class ApprovalExplainBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        try {
          console.error('[dsh-approval-explain] approval dialog enhancement crashed', error)
        } catch (cause) {
          /* console may be unavailable */
        }
      }

      render() {
        if (this.state.failed) {
          const fallback = shippedCard(this.props.owner)
          return fallback === null ? plainCard(this.props.owner) : fallback
        }
        return this.props.children
      }
    }

    function ApprovalComposerEntry(props) {
      return h(ApprovalExplainBoundary, { owner: props },
        h(ApprovalExplainPanel, Object.assign({ key: props.matched.key }, props))
      )
    }

    function apply(ctx) {
      ctx.slots.inject('conversation.composer', () => ctx.slots.register({
        name: 'conversation.composer',
        select: (owner) => isApprovalInteraction(owner.pendingInteraction) ? owner.pendingInteraction : null,
        inject: () => ({ ctx: ctx }),
      }, ApprovalComposerEntry))
    }

    return { inject: inject, apply: apply }
  },
})
