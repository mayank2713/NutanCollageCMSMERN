const pendingRequests = new Map();

export function dedupePendingRequest(key, request) {
  const existingRequest = pendingRequests.get(key);
  if (existingRequest) return existingRequest;

  const pendingRequest = Promise.resolve()
    .then(request)
    .finally(() => {
      if (pendingRequests.get(key) === pendingRequest) {
        pendingRequests.delete(key);
      }
    });

  pendingRequests.set(key, pendingRequest);
  return pendingRequest;
}
