/* ==========================================================================
   Campus Chat & Simulated Calling Controller (FR9)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('chat');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#chatMain');
  if (!student) return;

  const threadListEl = document.getElementById('chatThreadList');
  const mainPanelEl = document.getElementById('chatMainPanel');

  const queryPeerId = CMUtils.getQueryParam('with');
  const queryProductId = CMUtils.getQueryParam('product');
  const autoCall = CMUtils.getQueryParam('call') === '1';

  let activePeerId = queryPeerId && queryPeerId !== student.id ? queryPeerId : '';
  let activeProductId = queryProductId || '';

  function getPeerInfo(peerId) {
    const s = CMStorage.getStudents().find(u => u.id === peerId);
    if (s) return s;
    return { id: peerId, fullName: 'Campus Student', department: 'Verified Student', yearOfStudy: '' };
  }

  function getThreadKey(a, b) {
    return [a, b].sort().join('__');
  }

  function getConversations() {
    const allMsgs = CMStorage.getMessages();
    const myMsgs = allMsgs.filter(m => m.senderId === student.id || m.receiverId === student.id);

    const peerMap = new Map();
    myMsgs.forEach(m => {
      const peerId = m.senderId === student.id ? m.receiverId : m.senderId;
      peerMap.set(peerId, {
        peerId,
        lastMessage: m,
        productTitle: m.productTitle || ''
      });
    });

    // Ensure queried peer appears in thread list even before first message
    if (activePeerId && !peerMap.has(activePeerId)) {
      const prod = CMStorage.getProducts().find(p => p.id === activeProductId);
      peerMap.set(activePeerId, {
        peerId: activePeerId,
        lastMessage: null,
        productTitle: prod ? prod.title : ''
      });
    }

    // If still empty, offer quick contact with other registered students
    return Array.from(peerMap.values());
  }

  function renderSidebar() {
    const convos = getConversations();
    const otherStudents = CMStorage.getStudents().filter(s => s.id !== student.id && s.status === 'Active');

    if (convos.length === 0 && otherStudents.length === 0) {
      threadListEl.innerHTML = `<div style="padding:20px;font-size:0.86rem;color:var(--text-muted);">No conversations yet.</div>`;
      return;
    }

    let html = convos.map(c => {
      const peer = getPeerInfo(c.peerId);
      const isAct = c.peerId === activePeerId;
      const preview = c.lastMessage ? c.lastMessage.text : (c.productTitle ? `About: ${c.productTitle}` : 'Start chatting...');
      const initials = peer.fullName.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
      return `
        <div class="chat-thread-item ${isAct ? 'active' : ''}" data-peer="${CMUtils.escapeHTML(peer.id)}">
          <div class="avatar-circle">${CMUtils.escapeHTML(initials)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:0.9rem;">${CMUtils.escapeHTML(peer.fullName)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CMUtils.escapeHTML(preview)}</div>
          </div>
        </div>
      `;
    }).join('');

    // Quick Start with other campus students if not already in convos
    const existingIds = new Set(convos.map(c => c.peerId));
    const remaining = otherStudents.filter(s => !existingIds.has(s.id));
    if (remaining.length > 0) {
      html += `<div style="padding:10px 16px;font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Campus Directory</div>`;
      html += remaining.map(s => {
        const initials = s.fullName.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
        return `
          <div class="chat-thread-item ${s.id === activePeerId ? 'active' : ''}" data-peer="${CMUtils.escapeHTML(s.id)}">
            <div class="avatar-circle" style="background:var(--secondary);">${CMUtils.escapeHTML(initials)}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;font-size:0.88rem;">${CMUtils.escapeHTML(s.fullName)}</div>
              <div style="font-size:0.76rem;color:var(--text-muted);">${CMUtils.escapeHTML(s.department)}</div>
            </div>
          </div>
        `;
      }).join('');
    }

    threadListEl.innerHTML = html;
    threadListEl.querySelectorAll('[data-peer]').forEach(el => {
      el.addEventListener('click', () => {
        activePeerId = el.getAttribute('data-peer');
        activeProductId = '';
        renderSidebar();
        renderChatArea();
      });
    });
  }

  function renderChatArea() {
    if (!activePeerId) return;
    const peer = getPeerInfo(activePeerId);
    const prod = activeProductId ? CMStorage.getProducts().find(p => p.id === activeProductId) : null;
    const threadKey = getThreadKey(student.id, activePeerId);
    const msgs = CMStorage.getMessages().filter(m => m.threadId === threadKey);
    const initials = peer.fullName.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();

    mainPanelEl.innerHTML = `
      <div class="chat-header">
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="avatar-circle">${CMUtils.escapeHTML(initials)}</div>
          <div>
            <strong style="font-size:0.98rem;">${CMUtils.escapeHTML(peer.fullName)}</strong>
            <div class="text-muted" style="font-size:0.78rem;">
              ${CMUtils.escapeHTML(peer.department || 'Verified Student')} ${prod ? `&bull; Re: ${CMUtils.escapeHTML(prod.title)}` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="btn btn-success btn-sm" id="chatCallBtn">📞 Call (Simulated)</button>
        </div>
      </div>

      <div class="chat-messages" id="chatMessagesBox">
        ${msgs.length === 0
          ? `<div style="margin:auto;text-align:center;color:var(--text-muted);font-size:0.9rem;">
              No messages yet with ${CMUtils.escapeHTML(peer.fullName)}.<br>Send a message to coordinate campus pickup!
             </div>`
          : msgs.map(m => {
              const isSent = m.senderId === student.id;
              return `
                <div class="msg-bubble ${isSent ? 'sent' : 'received'}">
                  ${m.productTitle && !isSent ? `<div style="font-size:0.72rem;font-weight:700;opacity:0.8;margin-bottom:2px;">Re: ${CMUtils.escapeHTML(m.productTitle)}</div>` : ''}
                  <div>${CMUtils.escapeHTML(m.text)}</div>
                  <span class="msg-time">${CMUtils.formatDate(m.timestamp, true)}</span>
                </div>
              `;
            }).join('')
        }
      </div>

      <form class="chat-composer" id="chatSendForm">
        <input type="text" class="form-control" id="chatMsgInput" placeholder="Type a message (e.g., Is this still available at Library Porch?)..." required autocomplete="off">
        <button type="submit" class="btn btn-primary">Send</button>
      </form>
    `;

    const msgBox = document.getElementById('chatMessagesBox');
    msgBox.scrollTop = msgBox.scrollHeight;

    document.getElementById('chatCallBtn').addEventListener('click', () => openSimulatedCallModal(peer));

    document.getElementById('chatSendForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = document.getElementById('chatMsgInput');
      const text = input.value.trim();
      if (!text) return;

      const all = CMStorage.getMessages();
      all.push({
        id: CMUtils.generateId('msg'),
        threadId: threadKey,
        productId: prod ? prod.id : '',
        productTitle: prod ? prod.title : '',
        senderId: student.id,
        senderName: student.fullName,
        receiverId: peer.id,
        receiverName: peer.fullName,
        text,
        timestamp: new Date().toISOString()
      });
      CMStorage.saveMessages(all);

      // Notify recipient (FR10)
      CMStorage.addNotification(peer.id, {
        type: 'message',
        title: `New Message from ${student.fullName}`,
        message: text.slice(0, 80),
        link: `chat.html?with=${encodeURIComponent(student.id)}`
      });

      input.value = '';
      renderSidebar();
      renderChatArea();
    });
  }

  /**
   * FR9: Simulated Calling Overlay
   */
  function openSimulatedCallModal(peer) {
    const existing = document.getElementById('cmCallModal');
    if (existing) existing.remove();

    let seconds = 0;
    let status = 'Ringing...';
    let timerId = null;
    let connectTimeout = null;
    const initials = peer.fullName.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();

    const backdrop = document.createElement('div');
    backdrop.id = 'cmCallModal';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:400px;background:#0f172a;border-color:#334155;" role="dialog" aria-modal="true">
        <div class="call-screen">
          <span class="badge" style="background:rgba(14,165,233,0.2);color:#7dd3fc;margin-bottom:16px;">Simulated Campus Voice Call</span>
          <div class="call-avatar">${CMUtils.escapeHTML(initials)}</div>
          <h3 style="font-size:1.3rem;">${CMUtils.escapeHTML(peer.fullName)}</h3>
          <p style="color:#94a3b8;font-size:0.86rem;margin-top:4px;">${CMUtils.escapeHTML(peer.department || 'Verified Student')}</p>
          <div id="simCallStatus" style="margin:18px 0;font-family:var(--font-mono);font-size:1rem;color:#34d399;font-weight:700;">
            ${status}
          </div>
          <div style="display:flex;justify-content:center;gap:12px;margin-top:20px;">
            <button type="button" class="btn btn-secondary btn-sm" id="simMuteBtn">🎙️ Mute</button>
            <button type="button" class="btn btn-danger" id="simEndCallBtn">📵 End Call</button>
          </div>
          <p style="font-size:0.74rem;color:#64748b;margin-top:16px;">Frontend call simulation — no real audio stream is required.</p>
        </div>
      </div>
    `;

    const statusEl = backdrop.querySelector('#simCallStatus');
    const muteBtn = backdrop.querySelector('#simMuteBtn');
    let muted = false;

    muteBtn.addEventListener('click', () => {
      muted = !muted;
      muteBtn.textContent = muted ? '🔇 Unmute' : '🎙️ Mute';
    });

    connectTimeout = setTimeout(() => {
      status = 'Connected';
      timerId = setInterval(() => {
        seconds += 1;
        const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
        const ss = String(seconds % 60).padStart(2, '0');
        statusEl.textContent = `Connected • ${mm}:${ss}`;
      }, 1000);
      statusEl.textContent = 'Connected • 00:00';
    }, 1800);

    function endCall() {
      clearTimeout(connectTimeout);
      clearInterval(timerId);
      backdrop.remove();
      CMUtils.showToast(`Call with ${peer.fullName} ended.`, 'info');
    }

    backdrop.querySelector('#simEndCallBtn').addEventListener('click', endCall);
    document.body.appendChild(backdrop);
  }

  renderSidebar();
  if (activePeerId) {
    renderChatArea();
    if (autoCall) {
      openSimulatedCallModal(getPeerInfo(activePeerId));
    }
  }
})();
