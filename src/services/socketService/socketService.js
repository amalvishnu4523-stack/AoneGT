// src/services/socketService/socketService.js

class DashboardSocket {
  constructor() {
    this.socket = null;
    this.token = null;
    this.reconnectTimer = null;
    this.reconnectDelay = 5000; // start at 5s (Render cold-start can take 30-60s)
    this.maxReconnectDelay = 60000; // cap at 60s
    this.shouldReconnect = false; // only reconnect if explicitly connected
  }

  connect(token) {
    // Prevent connecting if already CONNECTING (0) or OPEN (1)
    if (
      this.socket &&
      (this.socket.readyState === WebSocket.CONNECTING ||
        this.socket.readyState === WebSocket.OPEN)
    ) {
      return this.socket;
    }

    if (!token) {
      console.warn("⚠️ WebSocket: No token provided, skipping connection.");
      return null;
    }

    this.token = token;
    this.shouldReconnect = true;
    this._createSocket();
    return this.socket;
  }

  _createSocket() {
    // ── LOCAL (Daphne on LAN) ──────────────────────────────────
    const WS_BASE = "ws://192.168.29.63:8000";

    // ── PRODUCTION (Render.com) ────────────────────────────────
    // const WS_BASE = "wss://aonegt-api.onrender.com";

    const url = `${WS_BASE}/ws/admin/dashboard/?token=${encodeURIComponent(
      this.token
    )}`;

    console.log("🔄 WebSocket connecting...");
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log("✅ WebSocket Connected");
      this.reconnectDelay = 5000; // reset backoff on success
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("📩 Message:", data);
        window.dispatchEvent(
          new CustomEvent("dashboard-event", { detail: data })
        );
      } catch (e) {
        console.error("❌ Failed to parse WebSocket message", e);
      }
    };

    this.socket.onerror = (error) => {
      console.error("❌ WebSocket Error", error);
    };

    this.socket.onclose = (event) => {
      const reason = event.reason || (event.code === 1006 ? 'Abnormal closure — backend may be sleeping or unreachable' : 'Unknown');
      console.log(`🔌 WebSocket Closed [code=${event.code}] ${reason}`);
      if (event.code === 1006) {
        console.warn('⚠️ Code 1006: The backend may be cold-starting on Render. Will retry...');
      }
      this.socket = null;

      // Auto-reconnect with exponential backoff (skip if intentionally disconnected)
      if (this.shouldReconnect) {
        console.log(`⏳ Reconnecting in ${this.reconnectDelay / 1000}s...`);
        this.reconnectTimer = setTimeout(() => {
          this._createSocket();
        }, this.reconnectDelay);

        // Exponential backoff: double the delay up to the max
        this.reconnectDelay = Math.min(
          this.reconnectDelay * 2,
          this.maxReconnectDelay
        );
      }
    };
  }

  disconnect() {
    this.shouldReconnect = false; // stop auto-reconnect
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    console.log("🔒 WebSocket disconnected intentionally.");
  }

  send(data) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    } else {
      console.warn("⚠️ WebSocket not open, cannot send:", data);
    }
  }
}

export default new DashboardSocket();