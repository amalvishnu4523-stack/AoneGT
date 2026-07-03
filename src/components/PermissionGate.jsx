import React from "react";
import { useAuth } from "../context/AuthContext";
import PermissionDenied from "./PermissionDenied";

function PermissionGate({ module, action = "view", children }) {
  const { hasPermission, loading } = useAuth();

  // While auth status or user is loading, we can show a simple spinner/loading state
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#2db465] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const allowed = hasPermission(module, action);

  if (!allowed) {
    return <PermissionDenied />;
  }

  return children;
}

export default PermissionGate;
