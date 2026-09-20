export const REQUEST_STATUS_ORDER = ["NEW", "IN_PROGRESS", "WAITING", "COMPLETED"] as const;

export type RequestStatus = (typeof REQUEST_STATUS_ORDER)[number];

export function isRequestStatus(value: string): value is RequestStatus {
  return REQUEST_STATUS_ORDER.includes(value as RequestStatus);
}

export function normalizeRequestStatus(value: string): RequestStatus {
  const normalized = value.trim().toUpperCase();

  if (isRequestStatus(normalized)) {
    return normalized;
  }

  return "NEW";
}

export function getRequestStatusLabel(status: string): string {
  return normalizeRequestStatus(status).replace(/_/g, " ");
}
