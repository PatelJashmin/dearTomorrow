import { useEffect, useState } from "react";

const loadingState = { status: "loading", data: null, error: null };

function useApiResource(load, id, refreshOnFocus = false) {
  const [state, setState] = useState(loadingState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const request = id === undefined ? load(options) : load(id, options);
    // Cancel reads when leaving the page so old requests cannot update current data.
    request
      .then(({ data, serverTime }) => {
        if (!controller.signal.aborted)
          setState({
            status: "ready",
            data,
            serverTime,
            receivedAt: performance.now(),
            error: null,
          });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ status: "error", data: null, error });
      });
    return () => controller.abort();
  }, [load, id, attempt]);

  useEffect(() => {
    if (!refreshOnFocus) return;
    function refresh() {
      setAttempt((previous) => previous + 1);
    }
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refreshOnFocus]);

  function retry() {
    setState(loadingState);
    setAttempt((previous) => previous + 1);
  }

  return { ...state, retry };
}

export { useApiResource };
