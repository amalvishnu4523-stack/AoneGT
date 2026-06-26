// src/services/websocket/useDashboardSocket.js

import { useEffect } from "react";
import socketService from "./socketService";

export default function useDashboardSocket(onMessage) {
  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) return;

    socketService.connect(token);

    const handler = (event) => {
      onMessage(event.detail);
    };

    window.addEventListener("dashboard-event", handler);

    return () => {
      window.removeEventListener("dashboard-event", handler);
    };
  }, [onMessage]);
}