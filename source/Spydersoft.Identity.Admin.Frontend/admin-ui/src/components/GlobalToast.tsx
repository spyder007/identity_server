import { useEffect } from "react";
import { Toast, toast } from "@heroui/react";
import { onApiError, type ApiError } from "../api/client";

const titleFor = (kind: ApiError["kind"]): string => {
  switch (kind) {
    case "forbidden":
      return "Forbidden";
    case "notfound":
      return "Not found";
    case "validation":
      return "Invalid request";
    case "server":
      return "Server error";
    default:
      return "Network error";
  }
};

export default function GlobalToast() {
  useEffect(() => {
    return onApiError((err) => {
      if (err.kind === "auth") return;
      const show = err.kind === "forbidden" || err.kind === "validation" ? toast.warning : toast.danger;
      show(titleFor(err.kind), { description: err.message });
    });
  }, []);

  return <Toast.Provider placement="top end" />;
}
